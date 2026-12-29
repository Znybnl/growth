import { GET as dispatchNotifications } from "@/app/api/internal/gain-notifications/route";
import { runScheduledWalletSynchronization } from "@/lib/wallet-sync-scheduler-server";
import { optionalGoogleWalletSyncTransport } from "@/lib/google-wallet-sync-server";
import { logSupportEvent } from "@/lib/support-log";

export const maxDuration = 300;
export const runtime = "nodejs";

// Dedicated recovery pass: never calls maintenance or its purge operations.
// The SQL local cutoff excludes the upcoming French morning digest.
export async function GET(request: Request) {
  const response=await dispatchNotifications(request);
  const secret=process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization")!==`Bearer ${secret}` || process.env.OKADO_LOYALTY_WALLET_SYNC_ENABLED!=="true") return response;
  try {
    const result=await runScheduledWalletSynchronization(optionalGoogleWalletSyncTransport());
    if (result) logSupportEvent(result.retry || result.stale ? "warn" : "info","wallet_synchronization",{completed:result.completed,retry:result.retry,stale:result.stale,pages:result.pages,pending:result.stats.pending,retrying:result.stats.retrying,leased:result.stats.leased,oldestDueSeconds:result.stats.oldestDueSeconds});
  } catch { logSupportEvent("error","wallet_synchronization_failed"); }
  return response;
}
