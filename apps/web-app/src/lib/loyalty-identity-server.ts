import "server-only";
import { timingSafeEqual } from "node:crypto";
import { getSupabaseAdmin } from "@/lib/supabase";
import { createLoyaltyIdentityService, type LoyaltyStore } from "@/lib/loyalty-identity-service";
import { digestLoyaltySessionToken } from "@/lib/loyalty-identity-crypto";

// Only a development test inbox; messages live in memory for at most 10 minutes.
const testInbox = new Map<string, { text: string; expires: number }>();
export function takeSimulatedMessage(id: string, key: string) {
  const expected = process.env.OKADO_LOYALTY_TEST_MAILBOX_KEY || "";
  if (!loyaltyEnabled() || Buffer.byteLength(expected) < 32 || Buffer.byteLength(key) !== Buffer.byteLength(expected) || !timingSafeEqual(Buffer.from(key), Buffer.from(expected))) return null;
  const item = testInbox.get(id);
  testInbox.delete(id);
  return item && item.expires > Date.now() ? item.text : null;
}
// A real mail transport is deliberately unavailable in this iteration. The
// simulated transport accepts only synthetic addresses, without logging codes.
export function loyaltyEnabled() {
  return process.env.NODE_ENV !== "production" && process.env.OKADO_LOYALTY_ENABLED === "true" && process.env.OKADO_LOYALTY_SIMULATE_EMAIL === "true" && Buffer.byteLength(process.env.OKADO_LOYALTY_TEST_MAILBOX_KEY || "") >= 32 && Buffer.byteLength(process.env.OKADO_LOYALTY_CODE_SECRET || "") >= 32;
}
export function loyaltyService() {
  if (!loyaltyEnabled()) throw new Error("Fidélité indisponible");
  const db = getSupabaseAdmin();
  const store: LoyaltyStore = {
    async issue(id, scope, email, digest) {
      const { data, error } = await db.rpc("issue_loyalty_challenge", { p_id: id, p_scope: scope, p_email: email, p_digest: digest });
      if (error) throw new Error("Émission indisponible");
      return data === true;
    },
    async consume(id, scope, digest, tokenDigest) {
      const { data, error } = await db.rpc("consume_loyalty_challenge", { p_id: id, p_scope: scope, p_digest: digest, p_session_digest: tokenDigest });
      if (error) throw new Error("Vérification indisponible");
      return data === true;
    },
  };
  const resend = { emails: { async send(message: { to: string; text: string }, context: { challengeId: string }) {
    if (!message.to.endsWith(".test")) throw new Error("Adresse de test requise");
    // A separate test-only key is needed to retrieve the simulated message.
    if (Buffer.byteLength(process.env.OKADO_LOYALTY_TEST_MAILBOX_KEY || "") < 32) throw new Error("Boîte de test non configurée");
    const now = Date.now();
    for (const [id, item] of testInbox) if (item.expires <= now) testInbox.delete(id);
    testInbox.set(context.challengeId, { text: message.text, expires: now + 600_000 });
  } } };
  return createLoyaltyIdentityService(store, resend, process.env.OKADO_LOYALTY_CODE_SECRET || "");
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
  return active.error || !active.data ? null : data;
}
export async function revokeLoyaltySession(scope: string, token: string) {
  if (!loyaltyEnabled()) return;
  let digest: string;
  try { digest = digestLoyaltySessionToken(token); } catch { return; }
  const { error } = await getSupabaseAdmin().from("loyalty_sessions").update({ revoked_at: new Date().toISOString() }).eq("scope_id", scope).eq("token_digest", digest).is("revoked_at", null);
  if (error) throw new Error("Déconnexion indisponible");
}
