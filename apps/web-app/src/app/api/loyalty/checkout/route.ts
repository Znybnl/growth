import { readLoyaltyJson } from "@/lib/loyalty-request";
import { after, NextResponse, type NextRequest } from "next/server";
import { loyaltyEnabled } from "@/lib/loyalty-identity-server";
import { digestLoyaltySessionToken } from "@/lib/loyalty-identity-crypto";
import { resolveLoyaltyContext } from "@/lib/loyalty-scope-server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { createAppRouterSupabaseServerClient } from "@/lib/supabase-server";
import { createHash, randomBytes } from "node:crypto";
import { runQueuedWalletSynchronization } from "@/lib/wallet-sync-scheduler-server";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const json = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
function wakeWalletAfterResponse() {
  if (process.env.OKADO_LOYALTY_WALLET_SYNC_ENABLED !== "true") return;
  // Scheduling or provider failures must never change a committed checkout.
  try { after(async () => { try { await runQueuedWalletSynchronization(); } catch { /* The durable queue will be retried. */ } }); } catch { /* Daily recovery remains available. */ }
}

export async function POST(request: NextRequest) {
  // Refuse before session, authorization, or loyalty storage access.
  if (process.env.OKADO_LOYALTY_CHECKOUT_ENABLED !== "true" || !loyaltyEnabled()) return json({ error: "Indisponible" }, 404);
  if (request.headers.get("origin") !== request.nextUrl.origin) return json({ error: "Origine refusée" }, 403);
  if (Number(request.headers.get("content-length") || 0) > 2048) return json({ error: "Requête invalide" }, 400);
  const input: unknown = await readLoyaltyJson(request);
  if (!input || typeof input !== "object" || Array.isArray(input)) return json({ error: "Requête invalide" }, 400);
  const body = input as Record<string, unknown>;
  if (Object.keys(body).some(k => !["operation", "token", "actionId", "rewardId"].includes(k))) return json({ error: "Requête invalide" }, 400);
  const { operation, token, actionId, rewardId } = body;
  const isApple = typeof token === "string" && /^oka1\.[A-Za-z0-9_-]{43}$/.test(token);
  const isWalletContext = typeof token === "string" && /^okc1\.[A-Za-z0-9_-]{43}$/.test(token);
  if ((operation !== "scan" && operation !== "stamp" && operation !== "redeem") ||
      typeof token !== "string" || (!/^[A-Za-z0-9_-]{43}$/.test(token) && !isApple && !isWalletContext) ||
      (isApple && operation !== "scan") ||
      (operation === "scan" && (actionId != null || rewardId != null)) ||
      (operation !== "scan" && (typeof actionId !== "string" || !uuid.test(actionId))) ||
      (operation === "stamp" && rewardId != null) ||
      (operation === "redeem" && (typeof rewardId !== "string" || !uuid.test(rewardId)))) return json({ error: "Requête invalide" }, 400);
  if ((isApple || isWalletContext) && process.env.OKADO_LOYALTY_APPLE_WALLET_ENABLED !== "true") return json({ error: "Indisponible" }, 404);
  try {
    const capability = operation === "scan" ? "loyalty_card_read" : operation === "stamp" ? "loyalty_stamp" : "loyalty_reward_validate";
    const context = await resolveLoyaltyContext(capability);
    if (!context) return json({ error: "Accès refusé" }, 403);
    const auth = await (await createAppRouterSupabaseServerClient()).auth.getUser();
    if (auth.error || !auth.data.user?.id) return json({ error: "Session expirée" }, 401);
    if (isApple || isWalletContext) {
      const db = getSupabaseAdmin();
      let contextToken = token;
      if (isApple) {
        contextToken = `okc1.${randomBytes(32).toString("base64url")}`;
        const cardDigest = createHash("sha256").update(token.slice(5)).digest("hex");
        const contextDigest = createHash("sha256").update(`wallet-context\0${contextToken.slice(5)}`).digest("hex");
        const begin = await db.rpc("wallet_checkout_scan_1076", { p_auth: auth.data.user.id, p_workspace: context.workspaceId,
          p_location: context.locationId, p_scope: context.scopeId, p_card_digest: cardDigest, p_context_digest: contextDigest, p_seconds: 300 });
        if (begin.error) return json({ error: "Service momentanément indisponible" }, 503);
        if (!begin.data) return json({ error: "Carte ou opération indisponible" }, 403);
      }
      const digest = createHash("sha256").update(`wallet-context\0${contextToken.slice(5)}`).digest("hex");
      const wallet = await db.rpc("wallet_checkout_apply_1076", { p_auth: auth.data.user.id, p_workspace: context.workspaceId,
        p_location: context.locationId, p_context_digest: digest, p_operation: operation,
        p_action: operation === "scan" ? null : actionId, p_reward: operation === "redeem" ? rewardId : null });
      if (wallet.error || wallet.data?.error === "unavailable") return json({ error: "Service momentanément indisponible" }, 503);
      if (wallet.data?.error === "rate_limited") return json({ error: "Trop de tentatives. Réessayez dans une minute." }, 429);
      if (!wallet.data?.projection) return json({ error: "Carte ou opération indisponible" }, 403);
      if (operation !== "scan") wakeWalletAfterResponse();
      return json({ program: wallet.data.projection, rewards: wallet.data.rewards, result: wallet.data.result, ...(isApple ? { contextToken } : {}) });
    }
    const { data, error } = await getSupabaseAdmin().rpc("loyalty_checkout_api_1062", {
      p_auth: auth.data.user.id, p_workspace: context.workspaceId, p_location: context.locationId,
      p_digest: digestLoyaltySessionToken(token), p_operation: operation,
      p_action: operation === "scan" ? null : actionId, p_reward: operation === "redeem" ? rewardId : null,
    });
    if (error) return json({ error: "Service momentanément indisponible" }, 503);
    if (data?.error === "rate_limited") return json({ error: "Trop de tentatives. Réessayez dans une minute." }, 429);
    if (!data) return json({ error: "Carte ou opération indisponible" }, 403);
    if (data.error) return json({ error: "Service momentanément indisponible" }, 503);
    if (operation !== "scan") wakeWalletAfterResponse();
    return json(data);
  } catch {
    return json({ error: "Service momentanément indisponible" }, 503);
  }
}
