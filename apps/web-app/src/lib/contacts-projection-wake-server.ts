import "server-only";
import { createContactsRecoveryRpc, runContactsPilotWork } from "@/lib/contacts-recovery-rpc";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { readCrmSourceRecoveryLease } from "@/lib/crm-source-recovery-reader.mjs";

export function contactsProjectionWakeEnabled(): boolean {
  return process.env.OKADO_CRM_UI_ENABLED === "rollout"
    ? process.env.OKADO_CONTACTS_ROLLOUT_WORKER_ENABLED === "true"
    : process.env.OKADO_CONTACTS_PROJECTION_WAKE_ENABLED === "true";
}

/** Resolve the current establishment from the persisted campaign after collection. */
export async function wakeContactsProjectionForCampaign(campaignId: string): Promise<void> {
  if (!contactsProjectionWakeEnabled() || !isSupabaseConfigured()) return;
  try {
    const { data, error } = await getSupabaseAdmin().from("campaigns")
      .select("merchant_id").eq("id", campaignId).maybeSingle();
    if (!error && data?.merchant_id) await wakeContactsProjection(data.merchant_id);
  } catch { /* A later wake retries the durable queue. */ }
}

/** Bounded, best-effort wake: the durable queue remains authoritative. */
export async function wakeContactsProjection(locationId:string):Promise<void> {
  if (!contactsProjectionWakeEnabled() || typeof locationId!=="string" ||
    locationId.length===0 || locationId.length>200 || /[\u0000-\u001f\u007f]/u.test(locationId)) return;
  try {
    if (process.env.OKADO_CRM_UI_ENABLED === "pilot") {
      if (process.env.OKADO_CONTACTS_PILOT_HISTORY_ENABLED === "true" &&
        locationId === process.env.OKADO_CONTACTS_PILOT_LOCATION_ID) {
        await runContactsPilotWork(locationId, false);
      }
      return;
    }
    if (process.env.OKADO_CRM_UI_ENABLED === "rollout") {
      const proof = await readCrmSourceRecoveryLease();
      if (!proof || Date.parse(proof.expiresAt) <= Date.now()) return;
      const db = getSupabaseAdmin();
      const deadline = Date.now() + 4_000;
      for (let batch = 0; batch < 12 && Date.now() < deadline; batch++) {
        const { data, error } = await db.rpc("contacts_rollout_wake_1182", { p_location: locationId, p_proof: proof });
        if (error || data !== "pending") break;
      }
      return;
    }
    const rpc = await createContactsRecoveryRpc();
    await rpc("contacts_projection_tick_1091",{p_location:locationId,p_seed_limit:100,p_work_limit:20});
  } catch { /* A later wake can retry the durable queue without logging personal data. */ }
}

/** Use the already-authorized maintenance invocation, with a bounded budget. */
export async function recoverContactsProjection():Promise<void> {
  if (!contactsProjectionWakeEnabled()) return;
  try {
    if (process.env.OKADO_CRM_UI_ENABLED === "pilot") {
      const locationId = process.env.OKADO_CONTACTS_PILOT_LOCATION_ID;
      if (locationId && process.env.OKADO_CONTACTS_PILOT_HISTORY_ENABLED === "true") {
        await runContactsPilotWork(locationId, true);
      }
      return;
    }
    if (process.env.OKADO_CRM_UI_ENABLED === "rollout") {
      const proof = await readCrmSourceRecoveryLease();
      if (!proof || Date.parse(proof.expiresAt) <= Date.now()) return;
      const db = getSupabaseAdmin();
      await db.rpc("contacts_rollout_discover_1182", { p_limit: 100 });
      const deadline = Date.now() + 10_000;
      for (let batch = 0; batch < 8 && Date.now() < deadline; batch++) {
        const { data, error } = await db.rpc("contacts_rollout_claim_1182", { p_limit: 8 });
        if (error || !Array.isArray(data) || data.length === 0) break;
        await Promise.allSettled(data.map(job => db.rpc("contacts_rollout_apply_1182", {
          p_workspace: job.workspace_id, p_location: job.location_id, p_lease: job.lease_id,
          p_proof: proof, p_limit: 100,
        })));
      }
      return;
    }
    const rpc = await createContactsRecoveryRpc();
    for (let i=0;i<10;i++) {
      const {data,error}=await rpc("contacts_projection_recover_1091",{p_seed_limit:100,p_work_limit:50});
      if (error || data?.status!=="progress" || (data.seeded===0 && data.processed===0)) break;
    }
  } catch { /* The durable checkpoint and queue are retried on a later invocation. */ }
}
