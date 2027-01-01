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

export type ContactsRecoveryRpcName = keyof typeof operations;

export async function runContactsPilotWork(locationId: string, maintenance: boolean) {
  const proof = await readCrmSourceRecoveryLease();
  if (proof ? Date.parse(proof.expiresAt) <= Date.now() : process.env.OKADO_CRM_RECOVERY_READER) return null;
  return getSupabaseAdmin().rpc("contacts_projection_pilot_work_1091", {
    p_location: locationId, p_maintenance: maintenance, p_proof: proof,
  });
}

export async function readContactsPilotHistory(operation: "loyalty_projection" | "detail", scope: string, args: Record<string, unknown>) {
  try {
    const proof = await readCrmSourceRecoveryLease();
    if (proof ? Date.parse(proof.expiresAt) <= Date.now() : process.env.OKADO_CRM_RECOVERY_READER) return null;
    const { data, error } = await getSupabaseAdmin().rpc("contacts_history_pilot_1091", {
      p_operation: operation, p_scope: scope, p_args: args, p_proof: proof,
    });
    if (!error && data?.authorized === true && data.historicalIncomplete === false &&
      (operation === "detail" || data.ready === true) && (!proof || Date.parse(proof.expiresAt) > Date.now())) return data;
  } catch { /* An unavailable historical reader leaves the independent pilot reader available. */ }
  return null;
}

export async function createContactsRecoveryRpc() {
  const proof = await readCrmSourceRecoveryLease();
  return async (name: ContactsRecoveryRpcName, args: Record<string, unknown>) => {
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
