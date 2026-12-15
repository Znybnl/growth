import assert from "node:assert/strict";
import { test } from "node:test";
import { stripeAffiliateBase, StripeAffiliateBaseReviewError } from "./stripe-affiliate-base.ts";

test("paid invoices use the discounted tax-exclusive total", () => {
  assert.equal(stripeAffiliateBase({status:"paid",amount_paid:2400,total:2400,total_excluding_tax:2000}),2000);
  assert.equal(stripeAffiliateBase({status:"paid",amount_paid:1200,total:1200,total_excluding_tax:1000}),1000);
  assert.equal(stripeAffiliateBase({status:"paid",amount_paid:0,total:0,total_excluding_tax:0}),0);
  assert.equal(stripeAffiliateBase({status:"open",amount_paid:100,total:100,total_excluding_tax:100}),0);
});

test("missing tax base and unsettled or inconsistent totals require review", () => {
  for (const invoice of [
    {status:"paid",amount_paid:2400,total:2400,total_excluding_tax:null},
    {status:"paid",amount_paid:2400,total:2400},
    {status:"paid",amount_paid:1200,total:2400,total_excluding_tax:2000},
    {status:"paid",amount_paid:100,total:100,total_excluding_tax:200},
    {status:"paid",amount_paid:100,total:100,total_excluding_tax:NaN}
  ]) assert.throws(()=>stripeAffiliateBase(invoice),StripeAffiliateBaseReviewError);
});
