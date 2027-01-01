import { randomUUID } from "node:crypto";
import { createLoyaltyCode, createLoyaltySessionToken, digestLoyaltyCode, digestLoyaltySessionToken } from "@/lib/loyalty-identity-crypto";

export type LoyaltyStore = {
  issue(id: string, scope: string, email: string, digest: string, marketingOptIn?: boolean, previousChallenge?: string): Promise<boolean>;
  consume(id: string, scope: string, digest: string, tokenDigest: string): Promise<boolean>;
};
export type SimulatedResend = { emails: { send(message: { from: string; to: string; subject: string; text: string; replyTo?: string }, context: { challengeId: string }): Promise<unknown> } };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const isLoyaltyScope = (value: string) => uuid.test(value);

export function createLoyaltyIdentityService(store: LoyaltyStore, resend: SimulatedResend, secret: string, from = "Okado <noreply@example.test>", resolveSender?: (scope: string) => Promise<{ from: string; replyTo?: string }>) {
  if (Buffer.byteLength(secret, "utf8") < 32) throw new Error("Configuration Fidélité invalide");
  return {
    async requestCode(scope: string, rawEmail: string, marketingOptIn = false, previousChallenge?: string) {
      const email = rawEmail.trim().toLowerCase();
      if (!isLoyaltyScope(scope) || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Données invalides");
      const id = randomUUID();
      const code = createLoyaltyCode();
      const issued = await store.issue(id, scope, email, digestLoyaltyCode(secret, id, code), marketingOptIn,
        previousChallenge && uuid.test(previousChallenge) ? previousChallenge : undefined);
      if (issued) await resend.emails.send({ ...(resolveSender ? await resolveSender(scope) : { from }), to: email, subject: "Votre code de connexion Okado", text: `Votre code de connexion est ${code}. Il expire dans 10 minutes.` }, { challengeId: id });
      // Same response for an unavailable scope or a rate-limited request.
      return { challengeId: id };
    },
    async verify(scope: string, id: string, code: string) {
      if (!isLoyaltyScope(scope) || !uuid.test(id) || !/^\d{6}$/.test(code)) return null;
      const token = createLoyaltySessionToken();
      const ok = await store.consume(id, scope, digestLoyaltyCode(secret, id, code), digestLoyaltySessionToken(token));
      return ok ? token : null;
    },
  };
}

