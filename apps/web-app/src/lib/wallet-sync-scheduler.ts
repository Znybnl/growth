import {processWalletSync, type WalletSyncStore, type WalletSyncTransport} from "@/lib/wallet-sync-worker";
import type {WalletProvider} from "./wallet-provider";

export type WalletSyncStats={pending:number;retrying:number;leased:number;oldestDueSeconds:number};
export interface WalletSchedulerStore extends WalletSyncStore {
  reconcile(limit:number):Promise<"idle"|"page"|"complete">;
  stats():Promise<WalletSyncStats>;
}
export type WalletSchedulerResult={completed:number;retry:number;stale:number;pages:number;stats:WalletSyncStats};

/** A bounded tick. The durable SQL cursor and outbox survive interruption;
 * only provider operations run here, never a loyalty business mutation. */
export async function runWalletSynchronization(store:WalletSchedulerStore,transports:Record<WalletProvider,WalletSyncTransport>,options:{now:()=>number;budgetMs:number;maxJobs:number;maxPages:number}):Promise<WalletSchedulerResult> {
  if (!Number.isInteger(options.maxJobs) || options.maxJobs<1 || options.maxJobs>100 || !Number.isInteger(options.maxPages) || options.maxPages<0 || options.maxPages>10 || !Number.isFinite(options.budgetMs) || options.budgetMs<1 || options.budgetMs>60_000) throw new Error("Wallet synchronization unavailable");
  const deadline=options.now()+options.budgetMs;
  let pages=0,completed=0,retry=0,stale=0,attempted=0;
  async function drain():Promise<boolean> {
    while (attempted<options.maxJobs && options.now()<deadline) {
      const state=await processWalletSync(store,transports);
      if (state==="idle") return true;
      attempted++;
      if (state==="completed") completed++;
      else if (state==="retry") retry++;
      else stale++;
    }
    return false;
  }
  // Give existing mutations priority. Only enqueue another reconciliation page
  // after currently claimable work is drained, avoiding a growing backlog.
  let idle=await drain();
  while (idle && pages<options.maxPages && options.now()<deadline) {
    const state=await store.reconcile(100);
    if (state!=="page") break;
    pages++;
    idle=await drain();
  }
  return {completed,retry,stale,pages,stats:await store.stats()};
}
