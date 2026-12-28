import assert from "node:assert/strict";
import { test } from "node:test";
import { registerHooks } from "node:module";

registerHooks({resolve(name, context, next) {
  if (name === "@/lib/stripe") return {url:"data:text/javascript," + encodeURIComponent(
    "export const getStripeClient=()=>globalThis.__affiliateStripe; export const getStripeMonthlyPriceId=()=> 'price_ok';"
  ),shortCircuit:true};
  return next(name,context);
}});
const {affiliateLinesBase, assertAffiliatePayment, eligibleAffiliatePrices, stripeAffiliateBase,
  StripeAffiliateBaseReviewError} = await import("./stripe-affiliate-base.ts");
const {affiliateAmounts,formatAffiliateAmounts,formatAffiliateMoney}=await import("./affiliate-money.ts");
const invoice = (net=2000,total=2400) => ({id:"in",status:"paid",livemode:false,currency:"eur",
  customer:"cus",parent:{subscription_details:{subscription:"sub"}},total_excluding_tax:net,
  total,amount_paid:total,amount_due:total,amount_remaining:0,starting_balance:0,ending_balance:0,
  status_transitions:{paid_at:1800000000}});
const line = (id="il",subtotal=2000,price="price_ok",extra={}) => ({id,invoice:"in",livemode:false,currency:"eur",
  subtotal,discount_amounts:[],pretax_credit_amounts:[],taxes:[],
  parent:{type:"subscription_item_details",subscription_item_details:{subscription:"sub",proration:false}},
  pricing:{price_details:{price,product:"prod_ok"}},...extra});
const price = {id:"price_ok",livemode:false,product:"prod_ok",recurring:{interval:"month"}};
const payment = () => ({status:"paid",livemode:false,currency:"eur",invoice:"in",amount_paid:2400,
  payment:{type:"payment_intent",payment_intent:{status:"succeeded",livemode:false,currency:"eur",
    amount_received:2400,customer:"cus"}}});
const prices = new Map([["price_ok",price]]);
const rejects = fn => assert.throws(fn,StripeAffiliateBaseReviewError);

test("eligible subscription lines only, after discounts and inclusive taxes",()=>{
  assert.equal(affiliateLinesBase(invoice(),[line()],prices),2000);
  const discount = {discount_amounts:[{amount:1000}],pretax_credit_amounts:[{type:"discount",amount:1000}]};
  assert.equal(affiliateLinesBase(invoice(1000,1200),[line("il",2000,"price_ok",discount)],prices),1000);
  const extra = line("extra",500,"price_other",{parent:{type:"invoice_item_details",invoice_item_details:{proration:false}}});
  assert.equal(affiliateLinesBase(invoice(2500,3000),[line(),extra],prices),2000);
  assert.equal(affiliateLinesBase(invoice(2000,2400),[line("il",2400,"price_ok",{
    taxes:[{amount:400,tax_behavior:"inclusive"}]})],prices),2000);
  assert.equal(affiliateLinesBase(invoice(0,0),[line("il",0)],prices),0);
  assert.equal(affiliateLinesBase(invoice(2000,2400),[line(),line("other",0,"price_other")],prices),2000);
});
test("ambiguous lines, prorations, tax totals, currencies and products are held",()=>{
  for (const lines of [
    [line(),line()], [line("il",2000,"price_ok",{currency:"cad"})],
    [line("il",2000,"price_ok",{subtotal:null})],
    [line("il",2000,"price_ok",{pretax_credit_amounts:[{type:"credit_balance_transaction",amount:1}]})],
    [line("il",2000,"price_ok",{parent:{type:"subscription_item_details",subscription_item_details:{subscription:"sub",proration:true}}})],
    [line("il",2000,"price_ok",{pricing:{price_details:{price:"price_ok",product:"prod_other"}}})],
    [line("il",1900)], [line("il",2000,"price_ok",{taxes:[{amount:100,tax_behavior:"unknown"}]})],
  ]) rejects(()=>affiliateLinesBase(invoice(),lines,prices));
  assert.deepEqual([...eligibleAffiliatePrices("price_ok",'["price_future"]')],["price_ok","price_future"]);
  assert.deepEqual(
    [...eligibleAffiliatePrices("price_ok", '["price_future","price_multi"]', "price_multi")],
    ["price_ok", "price_multi", "price_future"],
  );
  rejects(()=>eligibleAffiliatePrices("price_ok",'{"bad":true}'));
});
test("only a fully settled, matching Stripe payment is accepted",()=>{
  assert.doesNotThrow(()=>assertAffiliatePayment(invoice(),[payment()]));
  for (const change of [{amount_paid:1200},{starting_balance:-100},{amount_paid_off_stripe:2400},
    {paid_out_of_band:true},{pre_payment_credit_notes_amount:100},{amount_remaining:1}])
    rejects(()=>assertAffiliatePayment({...invoice(),...change},[payment()]));
  rejects(()=>assertAffiliatePayment(invoice(),[]));
  rejects(()=>assertAffiliatePayment(invoice(),[payment(),payment()]));
  for (const change of [{currency:"cad"},{livemode:true},{invoice:"other"},{amount_paid:1200},
    {payment:{type:"payment_record"}},{payment:{type:"payment_intent",payment_intent:{status:"processing"}}}])
    rejects(()=>assertAffiliatePayment(invoice(),[{...payment(),...change}]));
});
test("fetches every page and validates the current invoice and price",async()=>{
  const many=Array.from({length:105},(_,i)=>line("il"+i,i===104?2000:0));
  let fetched=0;
  globalThis.__affiliateStripe={invoices:{retrieve:async()=>invoice(),
    async *listLineItems(){for(const item of many){fetched++;yield item;}}},
    invoicePayments:{async *list(){yield payment();}},prices:{retrieve:async()=>price}};
  const old=process.env.STRIPE_SECRET_KEY;process.env.STRIPE_SECRET_KEY="sk_test_fixture";
  try {assert.equal(await stripeAffiliateBase(invoice()),2000);assert.equal(fetched,105);
    globalThis.__affiliateStripe.invoices.retrieve=async()=>({...invoice(),customer:"other"});
    await assert.rejects(()=>stripeAffiliateBase(invoice()),StripeAffiliateBaseReviewError);
    assert.equal(await stripeAffiliateBase({...invoice(0,0)}),0);
  } finally {if(old===undefined)delete process.env.STRIPE_SECRET_KEY;else process.env.STRIPE_SECRET_KEY=old;delete globalThis.__affiliateStripe;}
});
test("commissions remain separated by currency",()=>{
  const amounts=affiliateAmounts([{currency:"eur",status:"pending",commission_amount_cents:800},
    {currency:"cad",status:"paid",commission_amount_cents:1200},{currency:"cad",status:"void",commission_amount_cents:100}]);
  assert.deepEqual(amounts.map(a=>[a.currency,a.total]),[["cad",1200],["eur",800]]);
  assert.match(formatAffiliateAmounts(amounts,"paid",0),/12,00/);
  assert.match(formatAffiliateMoney(2000,"eur"),/20,00/);
});
