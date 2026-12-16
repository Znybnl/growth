import { NextResponse } from "next/server";

import { getAuthenticatedSession } from "@/lib/auth";
import { assertTrustedMutationRequest, getRequestSecurityErrorStatus } from "@/lib/request-security";
import { logSupportEvent } from "@/lib/support-log";
import { getStripeClient } from "@/lib/stripe";
import { getStripeBillingTarget } from "@/lib/merchant-user-billing";
import { stripeLiveMode } from "@/lib/stripe-billing";

export async function POST(request: Request) {
  try {
    assertTrustedMutationRequest(request);
    const session = await getAuthenticatedSession();

    if (!session) {
      return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
    }

    const target = await getStripeBillingTarget(session.merchant.id);
    if (!target.stripe_customer_id) {
      return NextResponse.json(
        { error: "Aucun client Stripe n'est encore rattaché à ce compte." },
        { status: 400 },
      );
    }

    const stripe = getStripeClient();
    const customer = await stripe.customers.retrieve(target.stripe_customer_id);
    if (customer.deleted || customer.livemode !== stripeLiveMode() ||
      (customer.metadata?.merchantId && customer.metadata.merchantId !== target.id)) {
      return NextResponse.json({error:"Association Stripe invalide."},{status:400});
    }
    const origin = new URL(request.url).origin;
    const portalSession = await stripe.billingPortal.sessions.create({
      customer: target.stripe_customer_id,
      return_url: `${origin}/account`,
    });

    logSupportEvent("info", "stripe-portal-created", {
      merchantId: session.merchant.id,
      stripeCustomerId: target.stripe_customer_id,
    });

    return NextResponse.json({ url: portalSession.url });
  } catch (error) {
    return NextResponse.json(
      { error: "Ouverture du portail impossible." },
      { status: getRequestSecurityErrorStatus(error) === 403 ? 403 : 500 },
    );
  }
}
