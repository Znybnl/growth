import type Stripe from "stripe";
import { StripeAffiliateBaseReviewError } from "@/lib/stripe-affiliate-base";
import { assertStripeEnvironment } from "@/lib/stripe-environment";
import { emitBrevoSubscriptionMilestone } from "@/lib/brevo";
import { captureProductEvent } from "@/lib/product-analytics";
import { randomUUID } from "node:crypto";
import { getSupabaseAdmin } from "@/lib/supabase";
import { getStripeClient } from "@/lib/stripe";
import { invoiceSubscriptionId, stripeId, stripeLiveMode, StripeAssociationError, syncStripeSubscription } from "@/lib/stripe-billing";
import { createAffiliateCommissionFromPaidInvoice, markAffiliateReferralCanceled, voidAffiliateCommissionByInvoice } from "@/lib/affiliate-repository";

const subscriptionEvents = new Set(["customer.subscription.created","customer.subscription.updated",
  "customer.subscription.deleted","customer.subscription.trial_will_end","customer.subscription.paused","customer.subscription.resumed"]);
const invoiceEvents = new Set(["invoice.paid","invoice.payment_failed","invoice.payment_action_required","invoice.finalization_failed"]);

function references(event: Stripe.Event) {
  const obj = event.data.object;
  const data = obj as unknown as { id?: unknown; customer?: unknown; subscription?: unknown };
  return { object_id: stripeId(data.id) ?? null, customer_id: stripeId(data.customer) ?? null,
    subscription_id: subscriptionEvents.has(event.type) ? stripeId(data.id) ?? null :
      invoiceEvents.has(event.type) ? invoiceSubscriptionId(obj) ?? null : stripeId(data.subscription) ?? null };
}

async function invoiceIdsForPayment(payment: string): Promise<string[]> {
  const ids = new Set<string>();
  for await (const item of getStripeClient().invoicePayments.list({payment:{type:"payment_intent",payment_intent:payment},limit:100})) {
    const id = stripeId(item.invoice);
    if (id) ids.add(id);
  }
  return [...ids];
}

async function invoiceIdsForCharge(charge: Stripe.Charge): Promise<string[]> {
  const legacy = stripeId((charge as unknown as {invoice?:unknown}).invoice);
  if (legacy) return [legacy];
  const payment = stripeId(charge.payment_intent);
  return payment ? invoiceIdsForPayment(payment) : [];
}

async function applyEvent(event: Stripe.Event): Promise<string> {
  const obj = event.data.object;
  if (subscriptionEvents.has(event.type)) {
    const sub = obj as Stripe.Subscription;
    const result = await syncStripeSubscription(sub.id);
    if (event.type === "customer.subscription.deleted" && result.subscription.status === "canceled")
      await markAffiliateReferralCanceled(result.merchantId);
    return result.merchantId;
  }
  if (event.type === "checkout.session.completed") {
    const session = obj as Stripe.Checkout.Session;
    if (session.mode !== "subscription") return "";
    const id = stripeId(session.subscription);
    const merchant = session.metadata?.merchantId ?? session.client_reference_id;
    if (!id || !merchant || !stripeId(session.customer) || (session.client_reference_id && session.client_reference_id !== merchant)) throw new StripeAssociationError();
    const result = await syncStripeSubscription(id, merchant, stripeId(session.customer));
    if (stripeId(session.customer) !== stripeId(result.subscription.customer)) throw new StripeAssociationError();
    return result.merchantId;
  }
  if (invoiceEvents.has(event.type)) {
    const invoice = obj as Stripe.Invoice;
    const id = invoiceSubscriptionId(invoice);
    if (!id) return "";
    if (!stripeId(invoice.customer)) throw new StripeAssociationError();
    const result = await syncStripeSubscription(id, undefined, stripeId(invoice.customer));
    if (stripeId(invoice.customer) !== stripeId(result.subscription.customer)) throw new StripeAssociationError();
    if (event.type === "invoice.paid")
      await createAffiliateCommissionFromPaidInvoice(invoice, result.merchantId);
    return result.merchantId;
  }
  if (event.type === "credit_note.created") {
    const note = obj as Stripe.CreditNote;
    const id = stripeId(note.invoice);
    if (!id) return "";
    await voidAffiliateCommissionByInvoice(id, "credit_note_created");
    return "affiliate";
  }
  if (event.type === "charge.refunded") {
    const ids = await invoiceIdsForCharge(obj as Stripe.Charge);
    for (const id of ids) await voidAffiliateCommissionByInvoice(id, "charge_refunded");
    return ids.length ? "affiliate" : "";
  }
  if (event.type === "refund.created") {
    const refund = obj as Stripe.Refund;
    const chargeId = stripeId(refund.charge);
    if (chargeId) {
      const charge = await getStripeClient().charges.retrieve(chargeId);
      const ids = await invoiceIdsForCharge(charge);
      for (const id of ids) await voidAffiliateCommissionByInvoice(id, "refund_created");
      return ids.length ? "affiliate" : "";
    }
    const payment = stripeId(refund.payment_intent);
    const ids = payment ? await invoiceIdsForPayment(payment) : [];
    for (const id of ids) await voidAffiliateCommissionByInvoice(id, "refund_created");
    return ids.length ? "affiliate" : "";
  }
  return "";
}

export async function processStripeEvent(event: Stripe.Event) {
  assertStripeEnvironment();
  if (event.livemode !== stripeLiveMode()) throw new StripeAssociationError();
  const db = getSupabaseAdmin();
  const refs = references(event);
  const { error: insertError } = await db.from("stripe_billing_events").upsert({
    id: event.id, event_type: event.type, livemode: event.livemode, api_version: event.api_version,
    emitted_at: new Date(event.created * 1000).toISOString(), ...refs,
  }, { onConflict: "id", ignoreDuplicates: true });
  if (insertError) throw new Error("storage_unavailable");
  const token = randomUUID();
  const { data: claimed, error: claimError } = await db.rpc("claim_stripe_billing_event", { p_id: event.id, p_token: token });
  if (claimError) throw new Error("storage_unavailable");
  if (!claimed) {
    const { data, error } = await db.from("stripe_billing_events").select("status").eq("id", event.id).single();
    if (error || !data || !["processed","ignored","review"].includes(data.status)) throw new Error("event_busy");
    return data.status;
  }
  let status = "processed", result: string | null = null, errorCode: string | null = null;
  try {
    const merchant = await applyEvent(event);
    status = merchant ? "processed" : "ignored";
    result = merchant === "affiliate" ? "affiliate_updated" : merchant ? "subscription_synchronized" : "not_applicable";
    const { data, error } = await db.from("stripe_billing_events").update({
      status, result, error_code:null, merchant_id: merchant && merchant !== "affiliate" ? merchant : null,
      processed_at: new Date().toISOString(), lease_token: null, lease_until: null, retry_at: null,
    }).eq("id", event.id).eq("lease_token", token).select("id").maybeSingle();
    if (error || !data) throw new Error("storage_unavailable");
    if (merchant && merchant !== "affiliate") {
      try {
        await captureProductEvent("billing_webhook_received",merchant,{merchantId:merchant,stripeEventType:event.type});
        if (["checkout.session.completed","invoice.paid","customer.subscription.updated"].includes(event.type) &&
          (event.type !== "invoice.paid" || (event.data.object as Stripe.Invoice).amount_paid > 0)) {
          const {data:current} = await db.from("merchants").select("stripe_subscription_status").eq("id",merchant).maybeSingle();
          if (current?.stripe_subscription_status === "active")
            await captureProductEvent("subscription_active",merchant,{merchantId:merchant,stripeEventType:event.type});
        }
        if (["checkout.session.completed","customer.subscription.updated","customer.subscription.deleted"].includes(event.type))
          await emitBrevoSubscriptionMilestone({merchantId:merchant,dedupeKey:"stripe_subscription:"+event.id,stripeEventType:event.type});
      } catch { /* Optional notifications cannot invalidate the billing result. */ }
    }
    return status;
  } catch (error) {
    errorCode = error instanceof StripeAffiliateBaseReviewError ? error.reason :
      error instanceof StripeAssociationError ? "association_mismatch" : "processing_failed";
    status = error instanceof StripeAssociationError || error instanceof StripeAffiliateBaseReviewError ? "review" : "retry";
    const { data } = await db.from("stripe_billing_events").update({
      status, error_code: errorCode, lease_token: null, lease_until: null,
      retry_at: status === "retry" ? new Date(Date.now() + 300000).toISOString() : null,
      processed_at: status === "review" ? new Date().toISOString() : null,
    }).eq("id", event.id).eq("lease_token", token).select("id").maybeSingle();
    if (!data || status === "retry") throw new Error("processing_failed");
    return status;
  }
}

export async function retryStripeEvents(limit = 20) {
  const db = getSupabaseAdmin();
  const now = new Date().toISOString();
  const { data, error } = await db.from("stripe_billing_events").select("id,attempts")
    .or("status.in.(received,pending,retry,error),and(status.eq.processing,lease_until.lt." + now + ")")
    .or("retry_at.is.null,retry_at.lte." + now).order("received_at").limit(Math.min(50, Math.max(1, limit)));
  if (error) throw new Error("storage_unavailable");
  let processed = 0, failed = 0;
  for (const row of data ?? []) {
    if (row.attempts >= 11) {
      await db.from("stripe_billing_events").update({status:"review",error_code:"retry_limit"}).eq("id",row.id).eq("attempts",row.attempts);
      continue;
    }
    try { await processStripeEvent(await getStripeClient().events.retrieve(row.id)); processed++; }
    catch { failed++; }
  }
  return { processed, failed };
}
