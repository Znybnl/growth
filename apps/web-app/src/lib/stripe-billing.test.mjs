import assert from "node:assert/strict";
import { test } from "node:test";
import { invoiceSubscriptionId, stripeId, stripeLiveMode } from "./stripe-billing.ts";
import { getMerchantBillingSummary, daysUntilTrialEnd } from "./billing.ts";
import { stripeCheckoutTaxOptions } from "./stripe-checkout.ts";
import { stripeMonitorFilters } from "./stripe-monitoring.ts";

test("invoice references support current, expanded and historical forms",()=>{
  assert.equal(invoiceSubscriptionId({parent:{subscription_details:{subscription:{id:"sub_new"}}}}),"sub_new");
  assert.equal(invoiceSubscriptionId({subscription:"sub_old"}),"sub_old");
  assert.equal(invoiceSubscriptionId({subscription:{id:"sub_expanded"}}),"sub_expanded");
  assert.equal(invoiceSubscriptionId({parent:null}),undefined);
  assert.equal(stripeId(null),undefined);
});
test("trial display and access preserve independent trials and never infer a payment method",()=>{
  const now=new Date("2026-12-15T12:00:00Z");
  const trialEndDate="2026-12-16T12:01:00Z";
  const summary=getMerchantBillingSummary({trialEndDate,stripeSubscriptionStatus:"trialing",
    stripeCustomerId:"cus_test",stripeSubscriptionId:"sub_test"},now);
  assert.equal(summary.isSubscribed,false);
  assert.equal(summary.isTrialActive,true);
  assert.equal(summary.isBillingLocked,false);
  assert.equal(summary.hasPaymentMethodOnFile,undefined);
  assert.equal(summary.daysLeftInTrial,2);
  assert.equal(daysUntilTrialEnd("invalid",now),0);
  assert.equal(getMerchantBillingSummary({stripeSubscriptionStatus:"active"},now).isBillingLocked,false);
  assert.equal(getMerchantBillingSummary({stripeSubscriptionStatus:"canceled"},now).isBillingLocked,true);
  assert.equal(getMerchantBillingSummary({trialEndDate,stripeSubscriptionStatus:"canceled"},now).isBillingLocked,false);
});
test("tax collection is opt-in and does not require a tax ID",()=>{
  assert.deepEqual(stripeCheckoutTaxOptions(false),{});
  const options=stripeCheckoutTaxOptions(true);
  assert.equal(options.automatic_tax.enabled,true);
  assert.equal(options.billing_address_collection,"required");
  assert.equal(options.tax_id_collection.required,"never");
  assert.equal(options.name_collection.business.optional,true);
  assert.deepEqual(options.customer_update,{address:"auto",name:"auto"});
});
test("mode rejects unknown keys and monitoring validates dates",()=>{
  const saved=process.env.STRIPE_SECRET_KEY;
  try {
    process.env.STRIPE_SECRET_KEY="sk_test_fixture"; assert.equal(stripeLiveMode(),false);
    process.env.STRIPE_SECRET_KEY="sk_live_fixture"; assert.equal(stripeLiveMode(),true);
    process.env.STRIPE_SECRET_KEY="unknown"; assert.throws(stripeLiveMode);
  } finally { if(saved===undefined)delete process.env.STRIPE_SECRET_KEY;else process.env.STRIPE_SECRET_KEY=saved; }
  assert.ok(stripeMonitorFilters({sbFrom:"2026-02-30"}).error);
  assert.ok(stripeMonitorFilters({sbFrom:"2026-12-20",sbTo:"2026-12-19"}).error);
  assert.equal(stripeMonitorFilters({sbProvider:"brevo",sbPage:"2"}).page,2);
});
