import "server-only";
import { isContactsPilot, isContactsRollout } from "@/lib/contacts-pilot-server";
import { createContactsRecoveryRpc, runContactsPilotWork } from "@/lib/contacts-recovery-rpc";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

/** Resolve the current establishment from the persisted campaign after collection. */
export async function wakeContactsProjectionForCampaign(campaignId: string): Promise<void> {
  if (process.env.OKADO_CONTACTS_PROJECTION_WAKE_ENABLED !== "true" || !isSupabaseConfigured()) return;
  try {
    const { data, error } = await getSupabaseAdmin().from("campaigns")
      .select("merchant_id").eq("id", campaignId).maybeSingle();
    if (!error && data?.merchant_id) await wakeContactsProjection(data.merchant_id);
  } catch { /* A later wake retries the durable queue. */ }
}

/** Bounded, best-effort wake: the durable queue remains authoritative. */
export async function wakeContactsProjection(locationId:string):Promise<void> {
  if (process.env.OKADO_CONTACTS_PROJECTION_WAKE_ENABLED !== "true" || typeof locationId!=="string" ||
    locationId.length===0 || locationId.length>200 || /[\u0000-\u001f\u007f]/u.test(locationId)) return;
  try {
    if (isContactsRollout(locationId)) return;
    if (isContactsPilot(locationId)) {
      if (process.env.OKADO_CONTACTS_PILOT_HISTORY_ENABLED === "true" &&
        locationId === process.env.OKADO_CONTACTS_PILOT_LOCATION_ID) {
        if (process.env.OKADO_CONTACTS_HOME_R10_CHECKPOINT_ENABLED === "true" &&
            !process.env.OKADO_CRM_RECOVERY_READER) {
          const db = getSupabaseAdmin();
          for (let batch = 0; batch < 3; batch++) {
            const { data, error } = await db.rpc("advance_contacts_home_for_pilot_r10", { p_location: locationId });
            if ((data === "current" && !error) || error?.code === "55P03") return;
            if (data !== "pending" || error) break;
            if (batch === 2) return;
          }
        }
        await runContactsPilotWork(locationId, false);
      }
      return;
    }
    const rpc = await createContactsRecoveryRpc();
    await rpc("contacts_projection_tick_1091",{p_location:locationId,p_seed_limit:100,p_work_limit:20});
  } catch { /* A later wake can retry the durable queue without logging personal data. */ }
}

/** Use the already-authorized maintenance invocation, with a bounded budget. */
export async function recoverContactsProjection():Promise<void> {
  if (process.env.OKADO_CONTACTS_PROJECTION_WAKE_ENABLED !== "true") return;
  try {
    const locationId = process.env.OKADO_CONTACTS_PILOT_LOCATION_ID;
    if (isContactsRollout(locationId)) return;
    if (isContactsPilot(locationId)) {
      if (locationId && process.env.OKADO_CONTACTS_PILOT_HISTORY_ENABLED === "true") {
        if (process.env.OKADO_CONTACTS_HOME_R10_CHECKPOINT_ENABLED === "true" &&
            !process.env.OKADO_CRM_RECOVERY_READER) {
          const db = getSupabaseAdmin();
          const advanced = await db.rpc("advance_contacts_home_for_pilot_r10", { p_location: locationId });
          if (advanced.data === "current" && !advanced.error) {
            const certified = await db.rpc("refresh_contacts_home_for_pilot_r10", { p_location: locationId });
            if (certified.data === true && !certified.error) return;
          }
        }
        const work=await runContactsPilotWork(locationId, true);
        if (process.env.OKADO_CONTACTS_HOME_R10_CHECKPOINT_ENABLED === "true" &&
            !work?.error && work?.data?.status === "progress") {
          await getSupabaseAdmin().rpc("refresh_contacts_home_for_pilot_r10", {p_location:locationId});
        }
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
