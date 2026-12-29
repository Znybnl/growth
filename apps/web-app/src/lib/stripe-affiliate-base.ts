import type Stripe from "stripe";
import { getStripeClient, getStripeMonthlyPriceId } from "@/lib/stripe";
import { invoiceSubscriptionId, stripeId, stripeLiveMode } from "@/lib/stripe-billing";

export const affiliateReviewReasons = [
  "affiliate_invoice_inconsistent", "affiliate_payment_ambiguous", "affiliate_lines_ambiguous",
  "affiliate_proration", "affiliate_price_configuration",
] as const;
export type AffiliateReviewReason = typeof affiliateReviewReasons[number];
export class StripeAffiliateBaseReviewError extends Error {
  readonly reason: AffiliateReviewReason;
  constructor(reason: AffiliateReviewReason) { super(reason); this.reason = reason; }
}
const review = (reason: AffiliateReviewReason): never => { throw new StripeAffiliateBaseReviewError(reason); };
const integer = (n: unknown): n is number => typeof n === "number" && Number.isSafeInteger(n) && n >= 0;

export function eligibleAffiliatePrices(monthly: string, extra?: string, multicurrency?: string): Set<string> {
  let additional: unknown = [];
  try { if (extra) additional = JSON.parse(extra); } catch { return review("affiliate_price_configuration"); }
  if (!Array.isArray(additional)) return review("affiliate_price_configuration");
  const prices = multicurrency ? [monthly, multicurrency, ...additional] : [monthly, ...additional];
  if (!prices.every(id => typeof id === "string" && /^price_[a-zA-Z0-9]+$/.test(id)))
    return review("affiliate_price_configuration");
  return new Set(prices);
}

// All amounts are Stripe minor units. Reconcile every line before accepting any eligible amount.
export function affiliateLinesBase(invoice: Stripe.Invoice, lines: Stripe.InvoiceLineItem[], prices: Map<string, Stripe.Price>): number {
  if (!integer(invoice.total_excluding_tax) || !/^[a-z]{3}$/.test(invoice.currency)) return review("affiliate_invoice_inconsistent");
  const subscription = invoiceSubscriptionId(invoice);
  if (!subscription) return review("affiliate_invoice_inconsistent");
  let all = 0, eligible = 0;
  const seen = new Set<string>();
  for (const line of lines) {
    if (!line.id || seen.has(line.id) || line.currency !== invoice.currency || line.livemode !== invoice.livemode ||
        (line.invoice && line.invoice !== invoice.id) || !integer(line.subtotal)) return review("affiliate_lines_ambiguous");
    seen.add(line.id);
    const parent = line.parent;
    if (!parent || !["subscription_item_details", "invoice_item_details"].includes(parent.type)) return review("affiliate_lines_ambiguous");
    const details = parent.type === "subscription_item_details" ? parent.subscription_item_details : parent.invoice_item_details;
    if (!details) return review("affiliate_lines_ambiguous");
    if (details.proration || details.proration_details?.credited_items) return review("affiliate_proration");
    const discounts = line.discount_amounts ?? [];
    const credits = line.pretax_credit_amounts ?? [];
    if (credits.some(c => c.type !== "discount")) return review("affiliate_lines_ambiguous");
    if (discounts.some(d => !integer(d.amount)) || credits.some(c => !integer(c.amount))) return review("affiliate_lines_ambiguous");
    const discount = discounts.reduce((n, d) => n + d.amount, 0);
    const creditDiscount = credits.reduce((n, c) => n + c.amount, 0);
    if (creditDiscount && discount !== creditDiscount) return review("affiliate_lines_ambiguous");
    const taxes = line.taxes ?? [];
    if (taxes.some(t => !integer(t.amount) || !["inclusive", "exclusive"].includes(t.tax_behavior))) return review("affiliate_lines_ambiguous");
    const inclusive = taxes.filter(t => t.tax_behavior === "inclusive").reduce((n, t) => n + t.amount, 0);
    const net = line.subtotal - discount - inclusive;
    if (!integer(net)) return review("affiliate_lines_ambiguous");
    all += net;
    if (!Number.isSafeInteger(all)) return review("affiliate_lines_ambiguous");
    if (parent.type !== "subscription_item_details") continue;
    if (stripeId(parent.subscription_item_details?.subscription) !== subscription ||
        (line.subscription && stripeId(line.subscription) !== subscription)) return review("affiliate_lines_ambiguous");
    const priceId = stripeId(line.pricing?.price_details?.price);
    const productId = stripeId(line.pricing?.price_details?.product);
    if (!priceId || !productId) return review("affiliate_lines_ambiguous");
    const price = prices.get(priceId);
    if (!price) continue;
    if (price.livemode !== invoice.livemode || !price.recurring || stripeId(price.product) !== productId)
      return review("affiliate_price_configuration");
    eligible += net;
  }
  if (!lines.length || all !== invoice.total_excluding_tax || !Number.isSafeInteger(eligible)) return review("affiliate_lines_ambiguous");
  return eligible;
}

export function assertAffiliatePayment(invoice: Stripe.Invoice, payments: Stripe.InvoicePayment[]) {
  const legacy = invoice as Stripe.Invoice & { paid_out_of_band?: boolean };
  if (invoice.status !== "paid" || !integer(invoice.total) || invoice.total <= 0 ||
      invoice.amount_paid !== invoice.total || invoice.amount_due !== invoice.total || invoice.amount_remaining !== 0 ||
      invoice.starting_balance !== 0 || (invoice.ending_balance ?? 0) !== 0 ||
      (invoice.amount_paid_off_stripe ?? 0) !== 0 || legacy.paid_out_of_band ||
      (invoice.pre_payment_credit_notes_amount ?? 0) !== 0 || (invoice.post_payment_credit_notes_amount ?? 0) !== 0)
    return review("affiliate_payment_ambiguous");
  if (payments.length !== 1) return review("affiliate_payment_ambiguous");
  const p = payments[0], intent = p.payment.payment_intent;
  if (p.status !== "paid" || p.livemode !== invoice.livemode || p.currency !== invoice.currency ||
      stripeId(p.invoice) !== invoice.id || p.amount_paid !== invoice.total || p.payment.type !== "payment_intent" ||
      !intent || typeof intent !== "object" || intent.status !== "succeeded" ||
      intent.livemode !== invoice.livemode || intent.currency !== invoice.currency ||
      intent.amount_received !== invoice.total || !stripeId(invoice.customer) ||
      stripeId(intent.customer) !== stripeId(invoice.customer)) return review("affiliate_payment_ambiguous");
}

export async function stripeAffiliateBase(eventInvoice: Stripe.Invoice): Promise<number> {
  if (eventInvoice.status !== "paid" || (eventInvoice.amount_paid === 0 && eventInvoice.total === 0)) return 0;
  const stripe = getStripeClient();
  const invoice = await stripe.invoices.retrieve(eventInvoice.id);
  if (invoice.livemode !== stripeLiveMode() || stripeId(invoice.customer) !== stripeId(eventInvoice.customer) ||
      invoiceSubscriptionId(invoice) !== invoiceSubscriptionId(eventInvoice) || invoice.currency !== eventInvoice.currency ||
      !integer(invoice.status_transitions?.paid_at) || !invoice.status_transitions?.paid_at ||
      invoice.status_transitions.paid_at !== eventInvoice.status_transitions?.paid_at)
    return review("affiliate_invoice_inconsistent");
  const payments: Stripe.InvoicePayment[] = [];
  for await (const payment of stripe.invoicePayments.list({invoice:invoice.id,limit:100,expand:["data.payment.payment_intent"]}))
    if (payment.status !== "canceled") payments.push(payment);
  assertAffiliatePayment(invoice, payments);
  const lines: Stripe.InvoiceLineItem[] = [];
  for await (const line of stripe.invoices.listLineItems(invoice.id, {limit:100})) lines.push(line);
  const allowed = eligibleAffiliatePrices(
    getStripeMonthlyPriceId(),
    process.env.STRIPE_AFFILIATE_ELIGIBLE_PRICES,
    process.env.STRIPE_PRICE_ID_MONTHLY_MULTICURRENCY,
  );
  const prices = new Map<string, Stripe.Price>();
  for (const line of lines) {
    const id = stripeId(line.pricing?.price_details?.price);
    if (id && allowed.has(id) && !prices.has(id)) prices.set(id, await stripe.prices.retrieve(id));
  }
  return affiliateLinesBase(invoice, lines, prices);
}
