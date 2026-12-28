import Stripe from "stripe";
import { assertStripeEnvironment } from "@/lib/stripe-environment";

export function getStripeClient() {
  assertStripeEnvironment();
  const secretKey = process.env.STRIPE_SECRET_KEY;

  if (!secretKey) {
    throw new Error("STRIPE_SECRET_KEY manquant.");
  }

  return new Stripe(secretKey, {
    apiVersion: "2026-06-24.dahlia",
  });
}

export function getStripeMonthlyPriceId() {
  const priceId = process.env.STRIPE_PRICE_ID_MONTHLY;

  if (!priceId) {
    throw new Error("STRIPE_PRICE_ID_MONTHLY manquant.");
  }

  return priceId;
}

export function isStripeMulticurrencyEnabled() {
  return process.env.STRIPE_MULTICURRENCY_ENABLED === "true";
}

export function getStripeMulticurrencyPriceId() {
  const priceId = process.env.STRIPE_PRICE_ID_MONTHLY_MULTICURRENCY;
  if (!priceId || !/^price_[a-zA-Z0-9]+$/.test(priceId)) {
    throw new Error("Tarif Stripe multidevise manquant ou invalide.");
  }
  return priceId;
}

export function getStripeWebhookSecret() {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!secret) {
    throw new Error("STRIPE_WEBHOOK_SECRET manquant.");
  }

  return secret;
}
