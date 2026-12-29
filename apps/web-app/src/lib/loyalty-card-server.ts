import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase";
import { loyaltyEnabled } from "@/lib/loyalty-identity-server";
import { digestLoyaltySessionToken } from "@/lib/loyalty-identity-crypto";

// Authorization, session validation and card projection run in one database
// transaction, so suspension/revocation is serialized with the actual read.
export async function readLoyaltyCard(scope: string, token: string) {
  if (!loyaltyEnabled()) return null;
  let digest: string;
  try { digest = digestLoyaltySessionToken(token); } catch { return null; }
  const { data, error } = await getSupabaseAdmin().rpc("loyalty_pilot_card_1066", {
    p_scope: scope, p_digest: digest, p_checkout: process.env.OKADO_LOYALTY_CHECKOUT_ENABLED === "true",
  });
  if (error) throw new Error("Carte indisponible");
  return data;
}
