import type { WalletPassProjection } from "./wallet-pass-projection";
import type { WalletProvider } from "./wallet-provider";

export type WalletSyncClaim = { cardId: string; leaseId: string; version: string; provider: WalletProvider; revoked: boolean; projection: WalletPassProjection | null };
export interface WalletSyncStore {
  claim(): Promise<WalletSyncClaim | null>;
  finish(claim: WalletSyncClaim, success: boolean, retrySeconds: number): Promise<boolean>;
}
export interface WalletSyncTransport {
  synchronize(cardId: string, version: string, projection: WalletPassProjection): Promise<void>;
  deactivate(cardId: string, version: string): Promise<void>;
}

/** Processes one claim. Provider adapters must not mutate the loyalty ledger.
 * A lease only fences acknowledgement, not an already dispatched HTTP call;
 * provider integration must reconcile late or reordered remote effects. */
export async function processWalletSync(store: WalletSyncStore, transports: Record<WalletProvider, WalletSyncTransport>): Promise<"idle" | "completed" | "retry" | "stale"> {
  const claim = await store.claim();
  if (!claim) return "idle";
  let success = false;
  try {
    if (claim.revoked) await transports[claim.provider].deactivate(claim.cardId, claim.version);
    else {
      if (!claim.projection) throw new Error("Missing Wallet projection");
      await transports[claim.provider].synchronize(claim.cardId, claim.version, claim.projection);
    }
    success = true;
  } catch { /* Retry only the projection, never the business mutation. */ }
  const completed = await store.finish(claim, success, 60);
  return completed ? success ? "completed" : "retry" : "stale";
}
