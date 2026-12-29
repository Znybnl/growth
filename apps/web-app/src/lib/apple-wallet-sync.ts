import type { WalletSyncTransport } from "./wallet-sync-worker";

/** A recipient identifier is opaque and private; it is never a presentation QR. */
export type ApplePushRecipient = { registrationId: string; pushToken: string; tokenRevision: { cardId: string; keyVersion: string; ciphertext: string } };

/** The store publishes a monotonically increasing, committed change tag before
 * returning recipients. A repeated or stale version must not decrease the tag.
 * Removing an invalid recipient is conditional on its unchanged token revision. */
export interface AppleSyncStore {
  publish(cardId: string, version: string, revoked: boolean): Promise<ApplePushRecipient[]>;
  removeInvalid(registrationId: string, tokenRevision: ApplePushRecipient["tokenRevision"]): Promise<void>;
}

export type ApplePushResult = "accepted" | "invalid-token" | "retry";
export interface ApplePushTransport {
  send(pushToken: string): Promise<ApplePushResult>;
}

/** APNs carries no business data. Apple fetches the latest signed pass after a
 * push. Failures are retried by the existing queue, not by replaying a stamp. */
export function appleWalletSyncTransport(store: AppleSyncStore, push: ApplePushTransport): WalletSyncTransport {
  async function notify(cardId: string, version: string, revoked: boolean) {
    const recipients = await store.publish(cardId, version, revoked);
    let failed = false;
    for (const recipient of recipients) {
      try {
        const result = await push.send(recipient.pushToken);
        if (result === "invalid-token") await store.removeInvalid(recipient.registrationId, recipient.tokenRevision);
        else if (result !== "accepted") failed = true;
      } catch { failed = true; }
    }
    if (failed) throw new Error("Apple Wallet notification unavailable");
  }
  return {
    synchronize: async (cardId, version) => notify(cardId, version, false),
    deactivate: async (cardId, version) => notify(cardId, version, true),
  };
}
