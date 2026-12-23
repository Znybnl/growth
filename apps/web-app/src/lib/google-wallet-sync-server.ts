import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase";
import { isOwnedMerchantImageUrl } from "@/lib/merchant-image-storage";
import { googleWalletCheckoutConfiguration } from "@/lib/google-wallet-checkout-server";
import { googleWalletAuth } from "@/lib/google-wallet-auth-server";
import { createGoogleWalletClient } from "@/lib/google-wallet-adapter";
import { googleWalletSyncTransport } from "@/lib/google-wallet-sync";
import type { WalletSyncTransport } from "@/lib/wallet-sync-worker";

/** Internal entry point for the future shared scheduler; no route or timer. */
export function googleWalletSyncServerTransport():WalletSyncTransport {
 if(process.env.OKADO_LOYALTY_GOOGLE_WALLET_ENABLED!=="true") throw new Error("Wallet synchronization unavailable");
 const issuer=process.env.GOOGLE_WALLET_ISSUER_ID || "", db=getSupabaseAdmin();
 return googleWalletSyncTransport({issuer,client:createGoogleWalletClient(googleWalletAuth()),keyring:()=>googleWalletCheckoutConfiguration().keyring,policy:()=>googleWalletCheckoutConfiguration().policy,ownedLogo:isOwnedMerchantImageUrl,
  async read(cardId,version) { const {data,error}=await db.rpc("google_wallet_sync_state_1077",{p_card:cardId,p_version:version}); if(error) throw new Error("Wallet synchronization unavailable"); return data; }});
}
/** Only enabled providers are claimed; resolve Google configuration lazily so
 * Apple processing remains independent of Google credentials. */
export function optionalGoogleWalletSyncTransport():WalletSyncTransport|undefined {
 if(process.env.OKADO_LOYALTY_GOOGLE_WALLET_ENABLED!=="true") return undefined;
 return {
  synchronize:(card,version,projection)=>googleWalletSyncServerTransport().synchronize(card,version,projection),
  deactivate:(card,version)=>googleWalletSyncServerTransport().deactivate(card,version),
 };
}
