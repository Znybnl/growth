import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase";
import { readCrmSourceRecoveryLease } from "@/lib/crm-source-recovery-reader.mjs";

const operations = {
  contacts_history_list_1091: "history",
  contacts_history_detail_b2: "detail",
  contacts_projection_b1_list_1091: "projection",
  contacts_projection_b2_list_1091: "loyalty_projection",
  contacts_projection_tick_1091: "tick",
  contacts_projection_recover_1091: "recover",
} as const;

export async function createContactsRecoveryRpc() {
  const proof = await readCrmSourceRecoveryLease();
  return async (name: keyof typeof operations, args: Record<string, unknown>) => {
    const supabase = getSupabaseAdmin();
    if (proof && Date.parse(proof.expiresAt) > Date.now()) {
      try {
        const protectedResult = await supabase.rpc("contacts_with_recovery_1098", {
          p_operation: operations[name], p_args: args, p_proof: proof,
        });
        if (!protectedResult.error && protectedResult.data !== null && Date.parse(proof.expiresAt) > Date.now()) {
          return protectedResult;
        }
      } catch { /* The unproven request can still read independent segments. */ }
    }
    return supabase.rpc(name, args);
  };
}
