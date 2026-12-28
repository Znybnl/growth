import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { billingOffers, isBillingMarket } from "@okado/billing-offers";

import { getAuthenticatedSession } from "@/lib/auth";
import { getMerchantBillingSummary } from "@/lib/billing";
import { getStripeBillingTarget } from "@/lib/merchant-user-billing";
import { setMerchantStripeCustomerIdInSupabase } from "@/lib/merchant-account-repository";
import { captureProductEvent, merchantDistinctId } from "@/lib/product-analytics";
import { assertTrustedMutationRequest, getRequestSecurityErrorStatus } from "@/lib/request-security";
import { logSupportEvent } from "@/lib/support-log";
import { assertMulticurrencyCheckoutPrice, stripeCheckoutTaxOptions } from "@/lib/stripe-checkout";
import { reserveStripeCheckoutAttempt } from "@/lib/stripe-checkout-attempt";
import { getStripeClient, getStripeMonthlyPriceId, getStripeMulticurrencyPriceId, isStripeMulticurrencyEnabled } from "@/lib/stripe";
import { stripeLiveMode } from "@/lib/stripe-billing";

function toUnixTimestamp(value?: string) {
  if (!value) {
    return undefined;
  }

  const timestamp = Math.floor(new Date(value).getTime() / 1000);
  return Number.isFinite(timestamp) ? timestamp : undefined;
}

export async function POST(request: Request) {
  let step = "authentication";
  try {
    assertTrustedMutationRequest(request);
    const session = await getAuthenticatedSession();

    if (!session) {
      return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
    }

    const multicurrency = isStripeMulticurrencyEnabled();
    const suppliedMarket = (await request.json().catch(() => null))?.market;
    if ((multicurrency && !isBillingMarket(suppliedMarket)) ||
        (!multicurrency && suppliedMarket !== undefined && suppliedMarket !== "FR")) {
      return NextResponse.json({ error: "Choisissez un pays de facturation disponible." }, { status: 400 });
    }
    const market = isBillingMarket(suppliedMarket) ? suppliedMarket : "FR";
    const currency = billingOffers[market].currency;
    const automaticTax = process.env.STRIPE_CHECKOUT_TAX_ENABLED === "true";
    if (multicurrency && !automaticTax) throw new Error("Stripe Tax doit être activé.");

    step = "billing_target";
    const target = await getStripeBillingTarget(session.merchant.id);
    const billing = getMerchantBillingSummary({...session.merchant, stripeSubscriptionId:target.stripe_subscription_id ?? undefined, stripeSubscriptionStatus:target.stripe_subscription_status ?? undefined});

    if (billing.isSubscribed || (target.stripe_subscription_id && !["canceled", "incomplete_expired"].includes(target.stripe_subscription_status ?? ""))) {
      return NextResponse.json(
        { error: "Un abonnement actif existe déjà pour ce compte." },
        { status: 400 },
      );
    }

    step = "price";
    const stripe = getStripeClient();
    const origin = new URL(request.url).origin;
    const legacyPrice = await stripe.prices.retrieve(getStripeMonthlyPriceId());
    const price = multicurrency
      ? await stripe.prices.retrieve(getStripeMulticurrencyPriceId(), { expand: ["currency_options"] })
      : legacyPrice;
    if (multicurrency) assertMulticurrencyCheckoutPrice(price, legacyPrice);
    if (!price.active || price.livemode !== stripeLiveMode()) {
      throw new Error("Tarif Stripe indisponible.");
    }
    const productId = typeof price.product === "string" ? price.product : price.product.id;
    step = "customer";
    let customerId = target.stripe_customer_id as string | null;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: session.user.email,
        name: target.company_name,
        metadata: {
          merchantId: target.id,
          merchantUserId: session.user.id,
        },
      }, {idempotencyKey:"okado-customer-"+target.id});
      customerId = customer.id;
      await setMerchantStripeCustomerIdInSupabase(target.id, customer.id);
    }

    step = "existing_checkout";
    for await (const subscription of stripe.subscriptions.list({ customer: customerId, status: "all", limit: 100 })) {
      if (!["canceled", "incomplete_expired"].includes(subscription.status) &&
          subscription.items.data.some(({ price: item }) => (typeof item.product === "string" ? item.product : item.product.id) === productId)) {
        return NextResponse.json({ error: "Un abonnement existe déjà. Vous pouvez le gérer dans le portail de facturation." }, { status: 409 });
      }
    }
    for await (const open of stripe.checkout.sessions.list({ customer: customerId, status: "open", limit: 20 })) {
      if (open.mode !== "subscription" || open.client_reference_id !== target.id) continue;
      if (open.metadata?.okadoPriceId === price.id && open.metadata?.billingMarket === market && open.url) {
        return NextResponse.json({ url: open.url });
      }
      return NextResponse.json({ error: "Un paiement est déjà ouvert. Terminez-le ou attendez son expiration avant de changer d’offre." }, { status: 409 });
    }

    const trialEnd = billing.isTrialActive ? toUnixTimestamp(billing.trialEndDate) : undefined;
    const params: Stripe.Checkout.SessionCreateParams = {
      mode: "subscription",
      customer: customerId,
      currency,
      adaptive_pricing: { enabled: false },
      client_reference_id: target.id,
      success_url: `${origin}/account?billing=success`,
      cancel_url: `${origin}/account?billing=cancel`,
      line_items: [
        {
          price: price.id,
          quantity: 1,
        },
      ],
      metadata: {
        merchantId: target.id,
        merchantUserId: session.user.id,
        billingMarket: market,
        okadoPriceId: price.id,
      },
      subscription_data: {
        metadata: {
          merchantId: target.id,
        },
        ...(trialEnd && trialEnd > Math.floor(Date.now() / 1000)
          ? { trial_end: trialEnd }
          : {}),
      },
      ...stripeCheckoutTaxOptions(automaticTax),
      allow_promotion_codes: false,
    };
    step = "reservation";
    const attempt = await reserveStripeCheckoutAttempt(target.workspace_id, params);
    if (attempt.checkout_params.currency !== currency ||
        attempt.checkout_params.customer !== customerId ||
        attempt.checkout_params.line_items?.[0]?.price !== price.id) {
      return NextResponse.json({ error: "Un paiement est déjà ouvert. Attendez son expiration avant de changer d’offre." }, { status: 409 });
    }
    const expiresAt = toUnixTimestamp(attempt.expires_at);
    if (!expiresAt || expiresAt <= Math.floor(Date.now() / 1000)) {
      return NextResponse.json({ error: "Le paiement précédent expire. Réessayez dans une minute." }, { status: 409 });
    }
    step = "stripe_checkout";
    const checkoutSession = await stripe.checkout.sessions.create({
      ...attempt.checkout_params,
      expires_at: expiresAt,
    }, { idempotencyKey: `okado-checkout-${attempt.attempt_id}` });

    logSupportEvent("info", "stripe_checkout_created", {
      merchantId: target.id,
      merchantUserId: session.user.id,
      stripeCustomerId: customerId,
      stripeCheckoutSessionId: checkoutSession.id,
      hasTrial: Boolean(trialEnd),
    });
    await captureProductEvent(
      "stripe_checkout_started",
      merchantDistinctId(session.user.merchantId, session.user.id),
      {
        merchantId: target.id,
        merchantUserId: session.user.id,
        stripeCustomerId: customerId,
        stripeCheckoutSessionId: checkoutSession.id,
        hasTrial: Boolean(trialEnd),
      },
    );

    return NextResponse.json({ url: checkoutSession.url });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "idempotency_key_in_use") {
      return NextResponse.json({ error: "Le paiement est en cours de préparation. Réessayez dans quelques secondes." }, { status: 409 });
    }
    if (getRequestSecurityErrorStatus(error) === 403) {
      return NextResponse.json({ error: "Création du paiement impossible." }, { status: 403 });
    }
    logSupportEvent("error", "stripe_checkout_failed", { step });
    return NextResponse.json({ error: "Création du paiement impossible." }, { status: 500 });
  }
}
