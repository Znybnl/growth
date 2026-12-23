import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase";
import { isOwnedMerchantImageUrl } from "@/lib/merchant-image-storage";
import { googleWalletCheckoutConfiguration } from "@/lib/google-wallet-checkout-server";
import { googleWalletAuth } from "@/lib/google-wallet-auth-server";
import { createGoogleWalletClient } from "@/lib/google-wallet-adapter";
import { googleWalletSyncTransport } from "@/lib/google-wallet-sync";
import { walletSyncStore } from "@/lib/wallet-sync-server";
import { processWalletSync, type WalletSyncTransport } from "@/lib/wallet-sync-worker";

/** Internal entry point for the future shared scheduler; no route or timer. */
export function googleWalletSyncServerTransport():WalletSyncTransport {
 if(process.env.OKADO_LOYALTY_GOOGLE_WALLET_ENABLED!=="true") throw new Error("Wallet synchronization unavailable");
 const issuer=process.env.GOOGLE_WALLET_ISSUER_ID || "", db=getSupabaseAdmin();
 return googleWalletSyncTransport({issuer,client:createGoogleWalletClient(googleWalletAuth()),keyring:()=>googleWalletCheckoutConfiguration().keyring,policy:()=>googleWalletCheckoutConfiguration().policy,ownedLogo:isOwnedMerchantImageUrl,
  async read(cardId,version) { const {data,error}=await db.rpc("google_wallet_sync_state_1077",{p_card:cardId,p_version:version}); if(error) throw new Error("Wallet synchronization unavailable"); return data; }});
}
/** Caller supplies the Apple transport; provider isolation remains in the common worker. */
export async function processWalletSyncWithGoogle(apple:WalletSyncTransport) {
 const google:WalletSyncTransport={
  synchronize:(card,version,projection)=>googleWalletSyncServerTransport().synchronize(card,version,projection),
  deactivate:(card,version)=>googleWalletSyncServerTransport().deactivate(card,version),
 };
 return processWalletSync(walletSyncStore(),{apple,google});
}
/** Requeue one page through the common reconciliation mechanism, for both providers. */
export async function enqueueWalletReconciliationPage(after:string|null,limit:number):Promise<string|null> {
 if(process.env.OKADO_LOYALTY_GOOGLE_WALLET_ENABLED!=="true" || !Number.isInteger(limit) || limit<1 || limit>200 || (after!==null && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(after))) throw new Error("Wallet synchronization unavailable");
 const {data,error}=await getSupabaseAdmin().rpc("wallet_sync_reconcile_1076",{p_after:after,p_limit:limit});
 if(error || (data!==null && (typeof data!=="string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(data)))) throw new Error("Wallet synchronization unavailable");
 return data;
}
