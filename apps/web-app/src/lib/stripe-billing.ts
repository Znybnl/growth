import { getStripeClient } from "@/lib/stripe";
import { getSupabaseAdmin } from "@/lib/supabase";

export function stripeId(value: unknown): string | undefined {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "id" in value && typeof value.id === "string") return value.id;
  return undefined;
}

export function invoiceSubscriptionId(value: unknown): string | undefined {
  if (!value || typeof value !== "object") return undefined;
  const invoice = value as { subscription?: unknown; parent?: { subscription_details?: { subscription?: unknown } | null } | null };
  return stripeId(invoice.parent?.subscription_details?.subscription) ?? stripeId(invoice.subscription);
}

export class StripeAssociationError extends Error {
  constructor() { super("Association Stripe introuvable ou incohérente."); }
}

export function stripeLiveMode() {
  const key = process.env.STRIPE_SECRET_KEY ?? "";
  if (/^(sk|rk)_live_/.test(key)) return true;
  if (/^(sk|rk)_test_/.test(key)) return false;
  throw new Error("Mode Stripe non configuré.");
}

const iso = (n: number | null | undefined) => typeof n === "number" ? new Date(n * 1000).toISOString() : null;

// Read the revision before fetching Stripe. A competing writer forces a fresh read of Stripe.
export async function syncStripeSubscription(
  subscriptionId: string,
  expectedMerchantId?: string,
  expectedCustomerId?: string,
  expectedMerchantVersion?: number,
) {
  const db = getSupabaseAdmin();
  const stripe = getStripeClient();
  for (let attempt = 0; attempt < 4; attempt++) {
    const initial = await stripe.subscriptions.retrieve(subscriptionId);
    if (initial.livemode !== stripeLiveMode()) throw new StripeAssociationError();
    const customerId = stripeId(initial.customer);
    if (!customerId || (expectedCustomerId && customerId !== expectedCustomerId)) throw new StripeAssociationError();
    const { data: merchant, error } = await db.from("merchants")
      .select("id,billing_user_id,stripe_customer_id,stripe_subscription_id,stripe_subscription_status,stripe_sync_version")
      .eq("stripe_customer_id", customerId).maybeSingle();
    if (error) throw new Error("storage_unavailable", { cause: error });
    if (!merchant || (expectedMerchantId && merchant.id !== expectedMerchantId) ||
      (initial.metadata?.merchantId && initial.metadata.merchantId !== merchant.id) ||
      (merchant.stripe_subscription_id && merchant.stripe_subscription_id !== subscriptionId &&
        (!["canceled", "incomplete_expired"].includes(merchant.stripe_subscription_status ?? "") || ["canceled", "incomplete_expired"].includes(initial.status)))) throw new StripeAssociationError();
    if (!merchant.billing_user_id) throw new StripeAssociationError();
    const version = Number(merchant.stripe_sync_version);
    if (expectedMerchantVersion !== undefined && version !== expectedMerchantVersion) throw new Error("sync_conflict");
    const {data: billing, error: billingError} = await db.from("merchant_user_billing")
      .select("user_id,trial_start_date,trial_end_date,stripe_sync_version").eq("user_id",merchant.billing_user_id).maybeSingle();
    if (billingError) throw new Error("storage_unavailable", { cause: billingError });
    if (!billing) throw new StripeAssociationError();
    const sub = await stripe.subscriptions.retrieve(subscriptionId, { expand: ["latest_invoice", "customer"] });
    if (stripeId(sub.customer) !== customerId || sub.livemode !== stripeLiveMode() ||
      (sub.metadata?.merchantId && sub.metadata.merchantId !== merchant.id)) throw new StripeAssociationError();
    const customer = typeof sub.customer === "object" && !sub.customer.deleted ? sub.customer : null;
    const invoice = sub.latest_invoice && typeof sub.latest_invoice === "object" ? sub.latest_invoice : null;
    let paymentStatus: string | null = null;
    if (invoice?.status === "paid" && invoice.amount_paid === 0) paymentStatus = "no_payment_due";
    else if (invoice) {
      const payments = await stripe.invoicePayments.list({invoice:invoice.id,limit:10,expand:["data.payment.payment_intent"]});
      const intent = payments.data.find(p => p.payment.type === "payment_intent")?.payment.payment_intent;
      paymentStatus = intent && typeof intent === "object" ? intent.status : null;
    }
    // Stripe may mark an invoice paid using credit or out-of-band settlement.
    // Keep the latest nonzero paid invoice date separate from payment status.
    let lastPaidAt: number | null = null;
    if (invoice) {
      const paid = await stripe.invoices.list({subscription:sub.id,status:"paid",limit:100});
      const dates = paid.data.filter(i => i.amount_paid > 0 && typeof i.status_transitions?.paid_at === "number")
        .map(i => i.status_transitions.paid_at as number);
      lastPaidAt = dates.length ? Math.max(...dates) : null;
    }
    const items = sub.items.data;
    const starts = items.map(i => i.current_period_start).filter(Number.isFinite);
    const ends = items.map(i => i.current_period_end).filter(Number.isFinite);
    const paymentMethod = Boolean(sub.default_payment_method || sub.default_source ||
      customer?.invoice_settings?.default_payment_method || customer?.default_source);
    const independentTrial = !sub.trial_end && billing.trial_end_date && Date.parse(billing.trial_end_date) > Date.now();
    const fields = {
      stripe_subscription_id: sub.id, stripe_subscription_status: sub.status,
      subscription_cancel_at_period_end: sub.cancel_at_period_end || Boolean(sub.cancel_at),
      stripe_cancel_at: iso(sub.cancel_at), subscription_current_period_start: starts.length ? iso(Math.min(...starts)) : null,
      stripe_collection_paused: Boolean(sub.pause_collection) || sub.status === "paused",
      stripe_payment_method_present: customer ? paymentMethod : null,
      stripe_latest_invoice_id: invoice?.id ?? null, stripe_latest_invoice_status: invoice?.status ?? null,
      stripe_latest_payment_status: paymentStatus, stripe_latest_invoice_currency: invoice?.currency ?? null,
      stripe_latest_invoice_excluding_tax: invoice?.total_excluding_tax ?? null,
      stripe_latest_invoice_tax: invoice?.total_taxes?.reduce((sum, tax) => sum + tax.amount, 0) ?? null,
      stripe_latest_invoice_total: invoice?.total ?? null, stripe_latest_invoice_paid: invoice?.amount_paid ?? null,
      stripe_last_paid_invoice_at: iso(lastPaidAt),
    };
    const {data: updated,error: writeError} = await db.rpc("sync_stripe_merchant_billing",{
      p_merchant:merchant.id,p_customer:customerId,p_user:merchant.billing_user_id,
      p_merchant_version:version,p_user_version:Number(billing.stripe_sync_version),
      p_start:iso(sub.trial_start) ?? (independentTrial ? billing.trial_start_date : null),
      p_end:iso(sub.trial_end) ?? (independentTrial ? billing.trial_end_date : null),
      p_period:ends.length ? iso(Math.min(...ends)) : null,p_fields:fields,
    });
    if (writeError) throw new Error("storage_unavailable", { cause: writeError });
    if (updated) return { merchantId: String(merchant.id), subscription: sub };
  }
  throw new Error("sync_conflict");
}

export async function syncStripeMerchant(merchantId: string, expected?: { subscriptionId: string; version: number }) {
  const { data, error } = await getSupabaseAdmin().from("merchants")
    .select("id,stripe_customer_id,stripe_subscription_id").eq("id", merchantId).maybeSingle();
  if (error) throw new Error("storage_unavailable", { cause: error });
  if (!data?.stripe_customer_id || !data.stripe_subscription_id) throw new StripeAssociationError();
  if (expected && data.stripe_subscription_id !== expected.subscriptionId) throw new StripeAssociationError();
  return syncStripeSubscription(data.stripe_subscription_id, merchantId, undefined, expected?.version);
}
