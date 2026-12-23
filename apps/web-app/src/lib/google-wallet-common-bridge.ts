// Temporary structural match for WalletProviderAdapter from P1-15A.2. Replace
// with its imported types once the common branch is merged. No storage here.
type SharedSnapshot = { version: string; card: { commerce: string; stamps: number; threshold: number; reward: string; conditions: string; availableRewards: number } };
type Projection = { loyaltyPoints: { label: string; balance: { string: string } }; textModulesData: Array<{ id: string; header: string; body: string }> };
type UpdateResult = { ok: true } | { ok: false; retryable: boolean; status: number };

export function googleProjectionFromShared(snapshot: SharedSnapshot): Projection {
  const c = snapshot.card;
  if (!snapshot.version || !c.commerce.trim() || !Number.isSafeInteger(c.stamps) || c.stamps < 0 || !Number.isSafeInteger(c.threshold) || c.threshold < 1 || c.stamps >= c.threshold || !Number.isSafeInteger(c.availableRewards) || c.availableRewards < 0 || typeof c.reward !== "string" || typeof c.conditions !== "string") throw new Error("Invalid Wallet projection");
  return { loyaltyPoints: { label: "Tampons", balance: { string: `${c.stamps} / ${c.threshold}` } }, textModulesData: [
    { id: "commerce", header: "Commerce", body: c.commerce },
    { id: "reward", header: "Récompense", body: c.reward },
    { id: "conditions", header: "Conditions", body: c.conditions },
    { id: "available", header: "Récompenses disponibles", body: String(c.availableRewards) },
  ] };
}

export class GoogleWalletSyncError extends Error {
  readonly retryable: boolean;
  constructor(retryable: boolean) { super("Google Wallet synchronization unavailable"); this.retryable = retryable; }
}

/** The shared worker supplies fresh P1-08 snapshots and owns all retries.
 * resolve must securely resolve an active Google association, not trust input. */
export function createGoogleWalletProvider(deps: {
  resolve: (cardReference: string) => Promise<{ objectId: string; active: boolean; provider: "google" | "apple" } | null>;
  updateObject: (objectId: string, projection: Projection) => Promise<UpdateResult>;
}): { readonly provider: "google"; synchronize(cardReference: string, snapshot: SharedSnapshot): Promise<void> } {
  return {
    provider: "google",
    async synchronize(cardReference, snapshot) {
      const projection = googleProjectionFromShared(snapshot);
      let association;
      try { association = await deps.resolve(cardReference); } catch { throw new GoogleWalletSyncError(true); }
      if (!association || !association.active || association.provider !== "google") throw new GoogleWalletSyncError(false);
      let result: UpdateResult;
      try { result = await deps.updateObject(association.objectId, projection); } catch { throw new GoogleWalletSyncError(true); }
      if (!result.ok) throw new GoogleWalletSyncError(result.retryable);
    },
  };
}
