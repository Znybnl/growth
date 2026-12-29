import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { WalletSyncClaim, WalletSyncStore } from "@/lib/wallet-sync-worker";

/** Internal worker only. Authentication, scheduling and provider adapters are
 * supplied by the caller; never expose this store to an unauthenticated route. */
export function walletSyncStore(): WalletSyncStore {
  const db = getSupabaseAdmin();
  return {
    async claim() {
      const { data, error } = await db.rpc("wallet_sync_claim_1076", { p_lease_seconds: 120 });
      if (error) throw new Error("Wallet synchronization unavailable");
      return data as WalletSyncClaim | null;
    },
    async finish(claim, success, retrySeconds) {
      const { data, error } = await db.rpc("wallet_sync_finish_1076", {
        p_card: claim.cardId, p_lease: claim.leaseId, p_version: claim.version,
        p_success: success, p_retry_seconds: retrySeconds,
      });
      if (error) throw new Error("Wallet synchronization unavailable");
      return data === true;
    },
  };
}
