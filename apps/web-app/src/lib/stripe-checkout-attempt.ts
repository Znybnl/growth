import { randomUUID } from "node:crypto";
import type Stripe from "stripe";
import { getSupabaseAdmin } from "@/lib/supabase";

type CheckoutAttempt = {
  attempt_id: string;
  expires_at: string;
  checkout_params: Stripe.Checkout.SessionCreateParams;
};

export async function reserveStripeCheckoutAttempt(
  workspaceId: string,
  params: Stripe.Checkout.SessionCreateParams,
) {
  const { data, error } = await getSupabaseAdmin()
    .rpc("reserve_stripe_checkout_attempt", {
      p_workspace_id: workspaceId,
      p_attempt_id: randomUUID(),
      p_checkout_params: params,
    })
    .single<CheckoutAttempt>();
  if (error || !data) throw new Error("Impossible de réserver le paiement.");
  return data;
}
