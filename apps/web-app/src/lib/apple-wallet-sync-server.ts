import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase";
import { decryptApplePushToken } from "@/lib/apple-wallet-device";
import { appleWalletSyncTransport, type ApplePushTransport, type AppleSyncStore } from "@/lib/apple-wallet-sync";
import { configuredAppleApnsTransport } from "@/lib/apple-wallet-apns-server";

/** Server-only bridge. Never emit target material, provider responses or
 * device identifiers to logs. Revocation does not create a replacement card. */
export function appleWalletSyncStore(): AppleSyncStore {
  const db=getSupabaseAdmin();
  return {
    async publish(cardId,version) {
      const {data,error}=await db.rpc("apple_wallet_push_targets_1076",{p_card:cardId,p_version:version});
      if (error || !Array.isArray(data)) throw new Error("Apple Wallet synchronization unavailable");
      return data.map((item:{deviceDigest:string;keyVersion:string;ciphertext:string})=>({
        registrationId:item.deviceDigest,
        pushToken:decryptApplePushToken(cardId,item.deviceDigest,{keyVersion:item.keyVersion,ciphertext:item.ciphertext},process.env),
        tokenRevision:{cardId,keyVersion:item.keyVersion,ciphertext:item.ciphertext},
      }));
    },
    async removeInvalid(device,revision) {
      const {error}=await db.rpc("apple_wallet_push_remove_1076",{p_card:revision.cardId,p_device:device,p_version:revision.keyVersion,p_ciphertext:revision.ciphertext});
      if (error) throw new Error("Apple Wallet synchronization unavailable");
    },
  };
}
export function appleWalletProvider(push:ApplePushTransport = configuredAppleApnsTransport()) { return appleWalletSyncTransport(appleWalletSyncStore(),push); }
