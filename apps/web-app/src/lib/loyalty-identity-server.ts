import "server-only";
import { timingSafeEqual } from "node:crypto";
import { Resend } from "resend";
import { loyaltyCommerceName } from "@/lib/loyalty-commerce-name";
import { transactionalSender } from "@/lib/transactional-sender";
import { getSupabaseAdmin } from "@/lib/supabase";
import { createLoyaltyIdentityService, type LoyaltyStore } from "@/lib/loyalty-identity-service";
import { digestLoyaltySessionToken } from "@/lib/loyalty-identity-crypto";

// Only a development test inbox; messages live in memory for at most 10 minutes.
const testInbox = new Map<string, { text: string; expires: number }>();
export function takeSimulatedMessage(id: string, key: string) {
  const expected = process.env.OKADO_LOYALTY_TEST_MAILBOX_KEY || "";
  if (!loyaltyEnabled() || !simulatedLoyaltyEmail() || Buffer.byteLength(expected) < 32 || Buffer.byteLength(key) !== Buffer.byteLength(expected) || !timingSafeEqual(Buffer.from(key), Buffer.from(expected))) return null;
  const item = testInbox.get(id);
  testInbox.delete(id);
  return item && item.expires > Date.now() ? item.text : null;
}
// Production stays closed until an operator explicitly enables both the
// feature and the Resend transport. The test mailbox is never enabled there.
export function loyaltyEnabled() {
  if (process.env.OKADO_LOYALTY_ENABLED !== "true" || Buffer.byteLength(process.env.OKADO_LOYALTY_CODE_SECRET || "") < 32) return false;
  if (process.env.OKADO_LOYALTY_EMAIL_MODE === "resend") return !!process.env.RESEND_API_KEY && (!!process.env.RESEND_FROM_EMAIL || process.env.OKADO_TRANSACTIONAL_SENDER_ENABLED === "true");
  return process.env.NODE_ENV !== "production" && process.env.OKADO_LOYALTY_SIMULATE_EMAIL === "true" && Buffer.byteLength(process.env.OKADO_LOYALTY_TEST_MAILBOX_KEY || "") >= 32;
}
export function simulatedLoyaltyEmail() {
  return process.env.NODE_ENV !== "production" && process.env.OKADO_LOYALTY_EMAIL_MODE !== "resend" && process.env.OKADO_LOYALTY_SIMULATE_EMAIL === "true";
}
export function loyaltyMarketingEnabled() {
  return process.env.OKADO_LOYALTY_MARKETING_CONSENT_ENABLED === "true";
}

export async function loyaltyMarketingPreferences(scope: string, token: string, withdraw: boolean) {
  let digest: string;
  try { digest = digestLoyaltySessionToken(token); } catch { return null; }
  const { data, error } = await getSupabaseAdmin().rpc("loyalty_marketing_preferences", {
    p_scope: scope, p_session: digest, p_withdraw: withdraw,
  });
  if (error) throw new Error("Préférences indisponibles");
  return data as "subscribed" | "not_subscribed" | "opposed" | "unavailable" | null;
}

export function loyaltyService() {
  if (!loyaltyEnabled()) throw new Error("Fidélité indisponible");
  const db = getSupabaseAdmin();
  const store: LoyaltyStore = {
    async issue(id, scope, email, digest, marketingOptIn, previousChallenge) {
      const args = { p_id: id, p_scope: scope, p_email: email, p_digest: digest };
      const { data, error } = loyaltyMarketingEnabled()
        ? await db.rpc("issue_loyalty_marketing_challenge", { ...args, p_opt_in: marketingOptIn === true, p_previous: previousChallenge ?? null })
        : await db.rpc("issue_loyalty_challenge", args);
      if (error) throw new Error("Émission indisponible");
      return data === true;
    },
    async consume(id, scope, digest, tokenDigest) {
      const { data, error } = await db.rpc(loyaltyMarketingEnabled() ? "consume_loyalty_marketing_challenge" : "consume_loyalty_challenge", { p_id: id, p_scope: scope, p_digest: digest, p_session_digest: tokenDigest });
      if (error) throw new Error("Vérification indisponible");
      return data === true;
    },
  };
  const simulated = simulatedLoyaltyEmail();
  const resend = simulated ? { emails: { async send(message: { to: string; text: string }, context: { challengeId: string }) {
    if (!message.to.endsWith(".test")) throw new Error("Adresse de test requise");
    const now = Date.now();
    for (const [id, item] of testInbox) if (item.expires <= now) testInbox.delete(id);
    testInbox.set(context.challengeId, { text: message.text, expires: now + 600_000 });
  } } } : { emails: { async send(message: { from: string; to: string; subject: string; text: string; replyTo?: string }) {
    const result = await new Resend(process.env.RESEND_API_KEY).emails.send(message);
    if (result.error) throw new Error("Envoi indisponible");
  } } };
  const resolveSender = !simulated && process.env.OKADO_TRANSACTIONAL_SENDER_ENABLED === "true" ? async (scope: string) => {
    const sender = transactionalSender({ configuredFrom: "", harmonized: true, merchantName: await loyaltyCommerceName(scope) });
    if (!sender) throw new Error("Expéditeur indisponible");
    return { from: sender.from, replyTo: sender.replyTo };
  } : undefined;
  return createLoyaltyIdentityService(store, resend, process.env.OKADO_LOYALTY_CODE_SECRET || "", simulated ? undefined : process.env.RESEND_FROM_EMAIL, resolveSender);

}
export async function loyaltyPublicScopeAllowed(scope: string, readOnly = false) {
  if (!loyaltyEnabled()) return false;
  try {
    const { data, error } = await getSupabaseAdmin().rpc("loyalty_pilot_public_scope_1066", { p_scope: scope, p_read_only: readOnly });
    return !error && data === true;
  } catch { return false; }
}
export async function readLoyaltySession(scope: string, token: string) {
  if (!loyaltyEnabled()) return null;
  let digest: string;
  try { digest = digestLoyaltySessionToken(token); } catch { return null; }
  const db = getSupabaseAdmin();
  const { data, error } = await db.from("loyalty_sessions").select("identity_id, workspace_id, scope_id, expires_at, revoked_at")
    .eq("token_digest", digest).eq("scope_id", scope).is("revoked_at", null)
    .gt("expires_at", new Date().toISOString()).maybeSingle();
  if (error || !data) return null;
  const active = await db.from("customer_scopes").select("id").eq("id", scope).eq("workspace_id", data.workspace_id).eq("status", "active").maybeSingle();
  if (active.error || !active.data || !await loyaltyPublicScopeAllowed(scope, true)) return null;
  const restricted = await db.rpc("loyalty_identity_restricted_1066", {
    p_workspace: data.workspace_id, p_scope: scope, p_identity: data.identity_id,
  });
  if (restricted.error || restricted.data !== false) return null;
  return data;
}
export async function revokeLoyaltySession(scope: string, token: string) {
  if (!loyaltyEnabled()) return;
  let digest: string;
  try { digest = digestLoyaltySessionToken(token); } catch { return; }
  const { error } = await getSupabaseAdmin().from("loyalty_sessions").update({ revoked_at: new Date().toISOString() }).eq("scope_id", scope).eq("token_digest", digest).is("revoked_at", null);
  if (error) throw new Error("Déconnexion indisponible");
}
