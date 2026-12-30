import "server-only";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { readCrmSourceRecoveryLease } from "@/lib/crm-source-recovery-reader.mjs";

/** Recheck the same proof at publication of a legacy list or export. */
export async function readLegacyContactData<T>(locationId: string, read: () => Promise<T>): Promise<T | null> {
  const configured = Boolean(process.env.OKADO_CRM_RECOVERY_READER);
  if (!isSupabaseConfigured()) return configured ? null : read();
  const proof = await readCrmSourceRecoveryLease();
  if (configured && !proof) return null;

  const result = await read();
  try {
    const { data, error } = await getSupabaseAdmin().rpc("crm_legacy_history_available_1098", {
      p_location: locationId, p_configured: configured, p_proof: proof,
    });
    if (error) return !configured && ["PGRST202", "42883"].includes(error.code) ? result : null;
    return data === true && (!proof || Date.parse(proof.expiresAt) > Date.now()) ? result : null;
  } catch {
    return null;
  }
}
