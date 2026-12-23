import { readLoyaltyJson } from "@/lib/loyalty-request";
import { after, NextResponse, type NextRequest } from "next/server";
import { loyaltyEnabled } from "@/lib/loyalty-identity-server";
import { digestLoyaltySessionToken } from "@/lib/loyalty-identity-crypto";
import { resolveLoyaltyContext } from "@/lib/loyalty-scope-server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { createAppRouterSupabaseServerClient } from "@/lib/supabase-server";
import { createHash, randomBytes } from "node:crypto";
import { beginGoogleCheckoutForSession } from "@/lib/google-wallet-checkout-server";
import { runQueuedWalletSynchronization } from "@/lib/wallet-sync-scheduler-server";
import { optionalGoogleWalletSyncTransport } from "@/lib/google-wallet-sync-server";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const json = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
function wakeWalletAfterResponse() {
  if (process.env.OKADO_LOYALTY_WALLET_SYNC_ENABLED !== "true") return;
  // Scheduling or provider failures must never change a committed checkout.
  try { after(async () => { try { await runQueuedWalletSynchronization(optionalGoogleWalletSyncTransport()); } catch { /* The durable queue will be retried. */ } }); } catch { /* Daily recovery remains available. */ }
}

export async function POST(request: NextRequest) {
  // Refuse before session, authorization, or loyalty storage access.
  if (process.env.OKADO_LOYALTY_CHECKOUT_ENABLED !== "true" || !loyaltyEnabled()) return json({ error: "Indisponible" }, 404);
  if (request.headers.get("origin") !== request.nextUrl.origin) return json({ error: "Origine refusée" }, 403);
  if (Number(request.headers.get("content-length") || 0) > 2048) return json({ error: "Requête invalide" }, 400);
  const input: unknown = await readLoyaltyJson(request);
  if (!input || typeof input !== "object" || Array.isArray(input)) return json({ error: "Requête invalide" }, 400);
  const body = input as Record<string, unknown>;
  if (Object.keys(body).some(k => !["operation", "token", "actionId", "rewardId", "scanAttemptId"].includes(k))) return json({ error: "Requête invalide" }, 400);
  const { operation, token, actionId, rewardId, scanAttemptId } = body;
  const isApple = typeof token === "string" && /^oka1\.[A-Za-z0-9_-]{43}$/.test(token);
  const isGoogle = typeof token === "string" && /^okg1\.[A-Za-z0-9_-]{43}\.[0-9]{1,12}\.[0-9]{8}$/.test(token);
  const isWalletContext = typeof token === "string" && /^okc1\.[A-Za-z0-9_-]{43}$/.test(token);
  if ((operation !== "scan" && operation !== "stamp" && operation !== "redeem") ||
      typeof token !== "string" || (!/^[A-Za-z0-9_-]{43}$/.test(token) && !isApple && !isGoogle && !isWalletContext) ||
      (isApple && operation !== "scan") ||
      (isGoogle && (operation !== "scan" || typeof scanAttemptId !== "string" || !uuid.test(scanAttemptId))) ||
      (!isGoogle && scanAttemptId != null) ||
      (operation === "scan" && (actionId != null || rewardId != null)) ||
      (operation !== "scan" && (typeof actionId !== "string" || !uuid.test(actionId))) ||
      (operation === "stamp" && rewardId != null) ||
      (operation === "redeem" && (typeof rewardId !== "string" || !uuid.test(rewardId)))) return json({ error: "Requête invalide" }, 400);
  const appleEnabled = process.env.OKADO_LOYALTY_APPLE_WALLET_ENABLED === "true";
  const googleEnabled = process.env.OKADO_LOYALTY_GOOGLE_WALLET_ENABLED === "true";
  if ((isApple && !appleEnabled) || (isGoogle && !googleEnabled) || (isWalletContext && !appleEnabled && !googleEnabled)) return json({ error: "Indisponible" }, 404);
  try {
    const capability = operation === "scan" ? "loyalty_card_read" : operation === "stamp" ? "loyalty_stamp" : "loyalty_reward_validate";
    const context = await resolveLoyaltyContext(capability);
    if (!context) return json({ error: "Accès refusé" }, 403);
    const auth = await (await createAppRouterSupabaseServerClient()).auth.getUser();
    if (auth.error || !auth.data.user?.id) return json({ error: "Session expirée" }, 401);
    if (isApple || isGoogle || isWalletContext) {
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
      if (isGoogle) {
        const begin = await beginGoogleCheckoutForSession({code:token,attemptId:scanAttemptId as string,auth:auth.data.user.id,workspace:context.workspaceId,site:context.locationId,scope:context.scopeId});
        if (begin.status === "limited") return json({error:"Trop de tentatives. Réessayez dans une minute."},429);
        if (begin.status === "unavailable") return json({error:"Service momentanément indisponible"},503);
        if (begin.status !== "ok") return json({error:"Carte ou opération indisponible"},403);
        contextToken=begin.contextToken;
      }
      const digest = createHash("sha256").update(`wallet-context\0${contextToken.slice(5)}`).digest("hex");
      if (isWalletContext && appleEnabled !== googleEnabled) {
        const provider=await db.rpc("wallet_checkout_provider_1077",{p_auth:auth.data.user.id,p_workspace:context.workspaceId,p_site:context.locationId,p_context:digest});
        if(provider.error) return json({error:"Service momentanément indisponible"},503);
        if((provider.data!=="apple" && provider.data!=="google")) return json({error:"Carte ou opération indisponible"},403);
        if((provider.data==="apple" && !appleEnabled) || (provider.data==="google" && !googleEnabled)) return json({error:"Indisponible"},404);
      }
      const wallet = await db.rpc("wallet_checkout_apply_1076", { p_auth: auth.data.user.id, p_workspace: context.workspaceId,
        p_location: context.locationId, p_context_digest: digest, p_operation: operation,
        p_action: operation === "scan" ? null : actionId, p_reward: operation === "redeem" ? rewardId : null });
      if (wallet.error || wallet.data?.error === "unavailable") return json({ error: "Service momentanément indisponible" }, 503);
      if (wallet.data?.error === "rate_limited") return json({ error: "Trop de tentatives. Réessayez dans une minute." }, 429);
      if (!wallet.data?.projection) return json({ error: "Carte ou opération indisponible" }, 403);
      if (operation !== "scan") wakeWalletAfterResponse();
      return json({ program: wallet.data.projection, rewards: wallet.data.rewards, result: wallet.data.result, ...((isApple || isGoogle) ? { contextToken } : {}) });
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
