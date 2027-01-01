import { setTimeout as wait } from "node:timers/promises";
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { StripeAssociationError, syncStripeMerchant } from "@/lib/stripe-billing";
import { retryStripeEvents } from "@/lib/stripe-events";
import { assertStripeEnvironment } from "@/lib/stripe-environment";

export const maxDuration = 300;

const lotSize = 20;
const retrySlots = 4;
const maxRetryDelayMs = 5_000;
// Leave time for the last provider read and its guarded database write.
const retryBudgetMs = (maxDuration - 60) * 1_000;
const merchantFields = "id,stripe_subscription_id,stripe_sync_version,stripe_synced_at,stripe_reconcile_attempted_at";

type Merchant = {
  id: string;
  stripe_subscription_id: string;
  stripe_sync_version: number;
  stripe_synced_at: string | null;
  stripe_reconcile_attempted_at: string | null;
};
type Retry = { merchant: Merchant; markedAt: string | null; readyAt: number };
type Phase = "environment" | "webhook_retry" | "selection" | "mark" | "sync" | "readback" | "retry_budget";

function classifyFailure(error: unknown): { code: string; delayMs?: number } {
  if (error instanceof StripeAssociationError) return { code: "association_mismatch" };
  if (error instanceof Error && error.message === "sync_conflict") return { code: "revision_conflict" };
  const isStorageFailure = error instanceof Error && error.message === "storage_unavailable";
  const cause = isStorageFailure ? error.cause : error;
  const detail = cause && typeof cause === "object" ? cause as {
    type?: string;
    code?: string;
    message?: string;
    statusCode?: number;
    headers?: Record<string, string | undefined>;
  } : null;
  const status = detail?.statusCode ?? 0;
  if (status === 401 || status === 403 || detail?.type === "StripeAuthenticationError" || detail?.type === "StripePermissionError") {
    return { code: "provider_access" };
  }
  const databaseTransient = ["40001", "40P01", "55P03", "57014", "PGRST000", "PGRST001", "PGRST002", "PGRST003"]
    .includes(detail?.code ?? "") || /^TypeError:\s*fetch failed\b/.test(detail?.message ?? "");
  const providerTransient = status === 429 || (status >= 500 && status <= 599) ||
    detail?.type === "StripeConnectionError" || detail?.type === "StripeRateLimitError";
  if (!databaseTransient && !providerTransient) {
    if (isStorageFailure) return { code: "storage_error" };
    return { code: status >= 400 ? "provider_rejected" : "unexpected" };
  }
  const code = databaseTransient ? "storage_transient" : "provider_transient";
  if (detail?.headers?.["stripe-should-retry"] === "false") return { code };
  const hint = detail?.headers?.["retry-after"];
  if (hint !== undefined) {
    const delay = /^\d+$/.test(hint) ? Number(hint) * 1_000 : Date.parse(hint) - Date.now();
    if (!Number.isNaN(delay)) return { code, delayMs: Math.max(0, delay) };
  }
  return { code, delayMs: 250 + Math.random() * 250 };
}

function logFailure(phase: Phase, code: string, attempt: number, retryScheduled = false) {
  console.warn(JSON.stringify({ event: "stripe_reconcile_failure", phase, code, attempt, retryScheduled }));
}

function sameAttempt(left: string | null, right: string | null) {
  return left === right || (left !== null && right !== null && Date.parse(left) === Date.parse(right));
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== "Bearer " + secret)
    return NextResponse.json({error:"Non autorisé."},{status:401});

  const retryDeadline = Date.now() + retryBudgetMs;
  let stage: Phase = "environment";
  try {
    assertStripeEnvironment();
    stage = "webhook_retry";
    const retries = await retryStripeEvents(20);
    const db = getSupabaseAdmin();
    stage = "selection";
    const dayStart = new Date();
    dayStart.setUTCHours(0, 0, 0, 0);
    const { data, error } = await db.from("merchants").select(merchantFields)
      .not("stripe_subscription_id", "is", null)
      .or("stripe_reconcile_attempted_at.is.null,stripe_reconcile_attempted_at.lt." + dayStart.toISOString())
      .order("stripe_reconcile_attempted_at", { ascending: true, nullsFirst: true }).order("id").limit(lotSize);
    if (error) throw new Error("storage_unavailable", { cause: error });

    const merchants = (data ?? []) as Merchant[];
    const pending: Retry[] = [];
    let synchronized = 0, failed = 0;

    async function reconcile(merchant: Merchant, allowRetry: boolean, retry?: Retry) {
      let phase: Phase = retry ? "readback" : "mark";
      let markedAt = retry?.markedAt ?? null;
      try {
        if (retry) {
          const { data: current, error: readError } = await db.from("merchants").select(merchantFields)
            .eq("id", merchant.id).maybeSingle();
          if (readError) throw new Error("storage_unavailable", { cause: readError });
          if (!current || current.stripe_subscription_id !== merchant.stripe_subscription_id) throw new StripeAssociationError();
          if (current.stripe_sync_version !== merchant.stripe_sync_version && current.stripe_synced_at &&
            Date.parse(current.stripe_synced_at) >= Date.parse(markedAt ?? dayStart.toISOString())) {
            synchronized++;
            return;
          }
          if (current.stripe_sync_version !== merchant.stripe_sync_version ||
            !sameAttempt(current.stripe_reconcile_attempted_at, markedAt ?? merchant.stripe_reconcile_attempted_at)) {
            throw new Error("sync_conflict");
          }
        }

        if (markedAt === null) {
          phase = "mark";
          const at = new Date().toISOString();
          const claim = db.from("merchants").update({ stripe_reconcile_attempted_at: at })
            .eq("id", merchant.id)
            .eq("stripe_subscription_id", merchant.stripe_subscription_id)
            .eq("stripe_sync_version", merchant.stripe_sync_version);
          const { data: claimed, error: markError } = await (merchant.stripe_reconcile_attempted_at === null
            ? claim.is("stripe_reconcile_attempted_at", null)
            : claim.eq("stripe_reconcile_attempted_at", merchant.stripe_reconcile_attempted_at))
            .select("id").maybeSingle();
          if (markError) throw new Error("storage_unavailable", { cause: markError });
          if (!claimed) return; // A concurrent run or billing update took this snapshot.
          markedAt = at;
        }

        phase = "sync";
        await syncStripeMerchant(merchant.id, { subscriptionId: merchant.stripe_subscription_id, version: merchant.stripe_sync_version });
        synchronized++;
      } catch (failure) {
        const { code, delayMs } = classifyFailure(failure);
        const readyAt = Date.now() + (delayMs ?? Infinity);
        const schedule = allowRetry && pending.length < retrySlots && delayMs !== undefined &&
          delayMs <= maxRetryDelayMs && readyAt < retryDeadline;
        if (schedule) pending.push({ merchant, markedAt, readyAt });
        else failed++;
        logFailure(phase, code, retry ? 2 : 1, schedule);
      }
    }

    const firstPass = lotSize - retrySlots;
    for (const merchant of merchants.slice(0, firstPass)) await reconcile(merchant, true);
    for (const merchant of merchants.slice(firstPass, lotSize - pending.length)) await reconcile(merchant, false);
    for (const retry of pending) {
      const delay = retry.readyAt - Date.now();
      if (delay > 0) await wait(delay);
      if (Date.now() >= retryDeadline) {
        failed++;
        logFailure("retry_budget", "deadline", 2);
        continue;
      }
      await reconcile(retry.merchant, false, retry);
    }

    return NextResponse.json({ok:failed === 0 && retries.failed === 0,retries,synchronized,failed},
      {status:failed || retries.failed ? 503 : 200,headers:{"Cache-Control":"no-store"}});
  } catch (failure) {
    logFailure(stage, stage === "environment" ? "environment_unavailable" : classifyFailure(failure).code, 1);
    return NextResponse.json({error:"Réconciliation indisponible."},{status:503});
  }
}
