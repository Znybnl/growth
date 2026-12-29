import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase";

/** Bounded, best-effort wake: the durable queue remains authoritative. */
export async function wakeContactsProjection(locationId:string):Promise<void> {
  if (process.env.OKADO_CONTACTS_PROJECTION_WAKE_ENABLED !== "true" || typeof locationId!=="string" ||
    locationId.length===0 || locationId.length>200 || /[\u0000-\u001f\u007f]/u.test(locationId)) return;
  try {
    await getSupabaseAdmin().rpc("contacts_projection_tick_1091",{p_location:locationId,p_seed_limit:100,p_work_limit:20});
  } catch { /* A later wake can retry the durable queue without logging personal data. */ }
}
