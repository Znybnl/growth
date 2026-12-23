import type { WalletPassProjection } from "./wallet-pass-projection";

/** Provider-specific credentials and presentation formats remain outside this
 * interface. Neither provider may mutate the loyalty ledger. */
export type WalletProvider = "apple" | "google";
export type WalletCardState = "active" | "revoked";

export type WalletProjectionSnapshot = {
  version: string;
  card: WalletPassProjection;
};

/** An adapter may notify a provider that a new snapshot is available. The
 * durable worker owns retries and must reread the registry before each attempt. */
export interface WalletProviderAdapter {
  readonly provider: WalletProvider;
  synchronize(cardReference: string, snapshot: WalletProjectionSnapshot): Promise<void>;
}
