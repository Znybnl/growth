import "server-only";
import {getSupabaseAdmin} from "@/lib/supabase";
import {walletSyncStore} from "@/lib/wallet-sync-server";
import {appleWalletProvider} from "@/lib/apple-wallet-sync-server";
import {runWalletSynchronization, type WalletSchedulerStore, type WalletSyncStats} from "@/lib/wallet-sync-scheduler";
import type {WalletSyncClaim,WalletSyncTransport} from "@/lib/wallet-sync-worker";
import type {WalletProvider} from "@/lib/wallet-provider";

const unavailable:WalletSyncTransport={async synchronize(){throw new Error("Wallet synchronization unavailable");},async deactivate(){throw new Error("Wallet synchronization unavailable");}};

/** P1-16 supplies googleWalletSyncServerTransport() through this explicit
 * interface after integration. Until then Google jobs retry, never acknowledge. */
export async function runScheduledWalletSynchronization(google?:WalletSyncTransport,mode:"scheduled"|"after"="scheduled") {
  if (process.env.OKADO_LOYALTY_WALLET_SYNC_ENABLED!=="true") return null;
  const db=getSupabaseAdmin(),base=walletSyncStore();
  const providers:WalletProvider[]=[];
  if (process.env.OKADO_LOYALTY_APPLE_APNS_ENABLED==="true" && process.env.OKADO_LOYALTY_APPLE_WALLET_UPDATES_ENABLED==="true") providers.push("apple");
  if (google) providers.push("google");
  let nextProvider=0;
  const store:WalletSchedulerStore={...base,
    async claim(){
      for (let i=0;i<providers.length;i++) {
        const provider=providers[nextProvider]; nextProvider=(nextProvider+1)%providers.length;
        const {data,error}=await db.rpc("wallet_sync_claim_provider_1076",{p_lease_seconds:120,p_provider:provider});
        if (error) throw new Error("Wallet synchronization unavailable");
        if (data) return data as WalletSyncClaim;
      }
      return null;
    },
    async reconcile(limit){const {data,error}=await db.rpc("wallet_reconcile_tick_1076",{p_limit:limit});if(error || !["idle","page","complete"].includes(data)) throw new Error("Wallet synchronization unavailable");return data as "idle"|"page"|"complete";},
    async stats(){const {data,error}=await db.rpc("wallet_sync_stats_1076");if(error || !data || ["pending","retrying","leased","oldestDueSeconds"].some(key=>!Number.isSafeInteger(data[key]) || data[key]<0)) throw new Error("Wallet synchronization unavailable");return data as WalletSyncStats;},
  };
  // Resolve configuration only when a claim belongs to that provider: an
  // unavailable Apple configuration cannot prevent a Google claim or vice versa.
  const apple:WalletSyncTransport={synchronize:(card,version,projection)=>appleWalletProvider().synchronize(card,version,projection),deactivate:(card,version)=>appleWalletProvider().deactivate(card,version)};
  return runWalletSynchronization(store,{apple,google:google ?? unavailable},mode==="after"
    ? {now:Date.now,budgetMs:5_000,maxJobs:3,maxPages:0}
    : {now:Date.now,budgetMs:15_000,maxJobs:20,maxPages:2});
}

/** Best-effort wake-up after a confirmed mutation. The outbox remains the
 * durable fallback if the runtime terminates or the provider is unavailable. */
export function runQueuedWalletSynchronization(google?:WalletSyncTransport) {
  return runScheduledWalletSynchronization(google,"after");
}
