import assert from "node:assert/strict";
import { test, beforeEach, after } from "node:test";
import { registerHooks } from "node:module";
import Stripe from "stripe";

const client=new Stripe("sk_test_fixture");
const nextUrl=import.meta.resolve("next/server.js");
registerHooks({resolve(name,context,next) {
  const mocks={
    "next/server":"export {NextResponse} from "+JSON.stringify(nextUrl),
    "@/lib/stripe":"export const getStripeClient=()=>globalThis.__stripeFixture.client; export const getStripeWebhookSecret=()=> 'whsec_fixture'; export const getStripeMonthlyPriceId=()=> 'price_fixture';",
    "@/lib/supabase":"export const getSupabaseAdmin=()=>globalThis.__stripeFixture.db;",
    "@/lib/brevo":"export const emitBrevoSubscriptionMilestone=async v=>{globalThis.__stripeFixture.brevo.push(v.dedupeKey)};",
    "@/lib/product-analytics":"export const captureProductEvent=async name=>{globalThis.__stripeFixture.analytics.push(name)};",
    "@/lib/affiliate-repository":"export const createAffiliateCommissionFromPaidInvoice=async invoice=>{if(invoice.amount_paid===0 && invoice.total===0)return;if(globalThis.__stripeFixture.baseReviewError)throw globalThis.__stripeFixture.baseReviewError;globalThis.__stripeFixture.commissions++}; export const markAffiliateReferralCanceled=async()=>{}; export const voidAffiliateCommissionByInvoice=async()=>{};",
  };
  if(name in mocks)return {url:"data:text/javascript,"+encodeURIComponent(mocks[name]),shortCircuit:true};
  return next(name,context);
}});
const {POST}=await import("../app/api/webhooks/stripe/route.ts");
const {syncStripeMerchant}=await import("./stripe-billing.ts");
const {StripeAffiliateBaseReviewError}=await import("./stripe-affiliate-base.ts");
const original=process.env.STRIPE_SECRET_KEY;
after(()=>{if(original===undefined)delete process.env.STRIPE_SECRET_KEY;else process.env.STRIPE_SECRET_KEY=original;delete globalThis.__stripeFixture;});
let s;
beforeEach(()=>{
  process.env.STRIPE_SECRET_KEY="sk_test_fixture";
  process.env.NEXT_PUBLIC_SUPABASE_URL="http://127.0.0.1:54321";
  s=globalThis.__stripeFixture={client,events:new Map(),merchant:{id:"m",stripe_customer_id:"cus",stripe_subscription_id:"sub",
    billing_user_id:"u",stripe_subscription_status:"trialing",stripe_sync_version:0},status:"trialing",commissions:0,writes:0,fail:false,analytics:[],brevo:[]};
  s.billing={user_id:"u",trial_start_date:null,trial_end_date:null,stripe_sync_version:0};
  client.invoices.list=async()=>({data:s.paidInvoices??[]});
  client.subscriptions.retrieve=async()=>({id:"sub",livemode:false,customer:{id:"cus",invoice_settings:{default_payment_method:null}},
    metadata:{merchantId:"m"},status:s.status,cancel_at_period_end:s.cancelAtPeriodEnd??false,cancel_at:s.cancelAt??null,trial_start:1700000000,trial_end:1900000000,
    items:{data:[{current_period_start:1700000000,current_period_end:1900000000}]},
    latest_invoice:{id:"in",status:"paid",currency:"eur",total_excluding_tax:0,total_taxes:[],total:0,amount_paid:0}});
  s.db={
    async rpc(name,args) {
      if(s.fail)return {error:{message:"private failure"}};
      if(name==="sync_stripe_merchant_billing"){
        if(s.failWriteOnce){s.failWriteOnce=false;return {error:{message:"temporary"}};}
        if(s.conflictOnce){s.conflictOnce=false;s.merchant.stripe_sync_version++;return {data:false};}
        if(args.p_merchant_version!==s.merchant.stripe_sync_version||args.p_user_version!==s.billing.stripe_sync_version)return {data:false};
        Object.assign(s.merchant,args.p_fields,{stripe_sync_version:args.p_merchant_version+1});
        Object.assign(s.billing,{trial_start_date:args.p_start,trial_end_date:args.p_end,stripe_sync_version:args.p_user_version+1});
        s.writes++;return {data:true};
      }
      if(name!=="claim_stripe_billing_event")throw Error(name);
      const e=s.events.get(args.p_id);
      if(!e || !["received","retry"].includes(e.status))return {data:false,error:null};
      e.status="processing"; e.token=args.p_token; e.attempts++; return {data:true,error:null};
    },
    from(table) {
      let action="select",values,filters=[];
      const q={
        upsert(v){action="upsert";values=v;return Promise.resolve().then(()=>{
          if(s.fail)return {error:{message:"private failure"}};
          if(!s.events.has(v.id))s.events.set(v.id,{...v,status:"received",attempts:0});
          return {error:null};
        });},
        update(v){action="update";values=v;return q;},
        select(){return q;},eq(k,v){filters.push([k,v]);return q;},
        async maybeSingle(){return finish();},async single(){return finish();}
      };
      function finish(){
        if(s.fail)return {error:{message:"private failure"}};
        if(table==="merchant_user_billing")return {data:{...s.billing}};
        if(table==="merchants"){
          if(filters.some(([k,v])=>k==="stripe_customer_id"&&v!==s.merchant.stripe_customer_id))return {data:null};
          if(action==="update"){
            if(s.failWriteOnce){s.failWriteOnce=false;return {error:{message:"temporary"}};}
            if(s.conflictOnce){s.conflictOnce=false;s.merchant.stripe_sync_version++;return {data:null};}
            if(filters.some(([k,v])=>s.merchant[k]!==v))return {data:null};
            Object.assign(s.merchant,values);s.writes++;return {data:{id:"m"}};
          }
          return {data:{...s.merchant}};
        }
        const id=filters.find(([k])=>k==="id")?.[1], e=s.events.get(id);
        if(!e || filters.some(([k,v])=>k==="lease_token"&&e.token!==v))return {data:null};
        if(action==="update")Object.assign(e,values);
        return {data:{...e}};
      }
      return q;
    }
  };
});
function event(id,type,obj){return {id,object:"event",type,created:1800000000,livemode:false,api_version:"2026-06-24.dahlia",data:{object:obj}};}
function request(e,valid=true){
  const payload=JSON.stringify(e);
  const sig=client.webhooks.generateTestHeaderString({payload,secret:valid?"whsec_fixture":"whsec_wrong"});
  return new Request("https://example.test/api/webhooks/stripe",{method:"POST",headers:{"stripe-signature":sig},body:payload});
}
test("signature, storage failure, zero invoice and duplicates",async()=>{
  const e=event("evt_1","invoice.paid",{id:"in",customer:"cus",parent:{subscription_details:{subscription:"sub"}},amount_paid:0,total:0});
  assert.equal((await POST(request(e,false))).status,400);
  s.fail=true; const failed=await POST(request(e)); assert.equal(failed.status,503); assert.doesNotMatch(await failed.text(),/private/);
  s.fail=false;
  assert.equal((await POST(request(e))).status,200);
  assert.equal((await POST(request(e))).status,200);
  assert.equal(s.writes,1);assert.equal(s.commissions,0);assert.equal(s.merchant.stripe_subscription_status,"trialing");
});
test("out of order events fetch current state and reject mismatched associations",async()=>{
  s.status="active";
  const old=event("evt_old","customer.subscription.updated",{id:"sub",customer:"cus",status:"trialing"});
  assert.equal((await POST(request(old))).status,200);assert.equal(s.merchant.stripe_subscription_status,"active");
  const bad=event("evt_bad","invoice.paid",{id:"in",customer:"other",subscription:"sub",amount_paid:100});
  assert.equal((await POST(request(bad))).status,200);
  assert.equal(s.events.get("evt_bad").status,"review");assert.equal(s.writes,1);assert.equal(s.commissions,0);
});
test("paid, failed, action required and paused events synchronize current status",async()=>{
  for(const [i,type] of ["invoice.paid","invoice.payment_failed","invoice.payment_action_required","invoice.finalization_failed",
    "customer.subscription.paused","customer.subscription.resumed"].entries()){
    s.status=i===0?"active":i===4?"paused":"past_due";
    const obj=type.startsWith("invoice.")?{id:"in_"+i,customer:"cus",subscription:"sub",amount_paid:100}:{id:"sub",customer:"cus"};
    assert.equal((await POST(request(event("evt_"+i,type,obj)))).status,200);
    assert.equal(s.merchant.stripe_subscription_status,s.status);
  }
  assert.equal(s.commissions,1);
});
test("wrong mode and unknown events do not change billing",async()=>{
  const e=event("evt_mode","customer.subscription.updated",{id:"sub"});e.livemode=true;
  assert.equal((await POST(request(e))).status,400);
  assert.equal((await POST(request(event("evt_unknown","customer.updated",{id:"cus"})))).status,200);
  assert.equal(s.events.get("evt_unknown").status,"ignored");assert.equal(s.writes,0);
});

test("temporary storage failure can be retried and simultaneous delivery has one business write",async()=>{
  const e=event("evt_retry","customer.subscription.updated",{id:"sub",customer:"cus"});
  s.failWriteOnce=true;
  assert.equal((await POST(request(e))).status,503);
  assert.equal(s.events.get("evt_retry").status,"retry");
  assert.equal((await POST(request(e))).status,200);
  assert.equal(s.writes,1);
  const next=event("evt_parallel","customer.subscription.updated",{id:"sub",customer:"cus"});
  const responses=await Promise.all([POST(request(next)),POST(request(next))]);
  assert.ok(responses.every(r=>[200,503].includes(r.status)));
  assert.equal(s.writes,2);
});
test("revision conflict reloads Stripe and administrative sync only reads Stripe",async()=>{
  s.conflictOnce=true;s.status="active";
  const result=await syncStripeMerchant("m");
  assert.equal(result.subscription.status,"active");
  assert.equal(s.merchant.stripe_sync_version,2);
  assert.equal(s.writes,1);
});

test("guarded reconciliation does not write again after another sync wins",async()=>{
  s.conflictOnce=true;
  await assert.rejects(syncStripeMerchant("m",{subscriptionId:"sub",version:0}), /sync_conflict/);
  assert.equal(s.merchant.stripe_sync_version,1);
  assert.equal(s.billing.stripe_sync_version,0);
  assert.equal(s.writes,0);
});

test("scheduled cancellation, cancellation and resumption preserve current Stripe state",async()=>{
  for (const [i,status] of ["trialing","active","past_due","active","canceled"].entries()) {
    s.status=status; s.cancelAtPeriodEnd=i===3; s.cancelAt=i===3?1900000000:null;
    const type=i===4?"customer.subscription.deleted":"customer.subscription.updated";
    assert.equal((await POST(request(event("evt_lifecycle_"+i,type,{id:"sub",customer:"cus"})))).status,200);
    assert.equal(s.merchant.stripe_subscription_status,status);
    assert.equal(s.merchant.subscription_cancel_at_period_end,i===3);
    assert.equal(Boolean(s.merchant.stripe_cancel_at),i===3);
  }
});

test("last paid invoice date excludes zero invoices and remains separate from latest invoice",async()=>{
  s.paidInvoices=[{amount_paid:0,status_transitions:{paid_at:1900000000}},
    {amount_paid:2000,status_transitions:{paid_at:1800000000}},
    {amount_paid:1000,status_transitions:{paid_at:1810000000}}];
  await syncStripeMerchant("m");
  assert.equal(s.merchant.stripe_last_paid_invoice_at,new Date(1810000000*1000).toISOString());
  assert.equal(s.merchant.stripe_latest_invoice_paid,0);
});

test("an uncertain affiliate tax base remains visible for review without a commission",async()=>{
  s.baseReviewError=new StripeAffiliateBaseReviewError("affiliate_payment_ambiguous");
  const e=event("evt_tax_review","invoice.paid",{id:"in",customer:"cus",subscription:"sub",amount_paid:2400});
  assert.equal((await POST(request(e))).status,200);
  assert.equal(s.events.get(e.id).status,"review");
  assert.equal(s.events.get(e.id).error_code,"affiliate_payment_ambiguous");
  assert.equal((await POST(request(e))).status,200);
  assert.equal(s.commissions,0);
});

test("replayed event does not repeat analytics or notification attempts",async()=>{
  s.status="active";
  const e=event("evt_effects","customer.subscription.updated",{id:"sub",customer:"cus"});
  assert.equal((await POST(request(e))).status,200);
  assert.equal((await POST(request(e))).status,200);
  assert.deepEqual(s.analytics,["billing_webhook_received","subscription_active"]);
  assert.deepEqual(s.brevo,["stripe_subscription:evt_effects"]);
});
