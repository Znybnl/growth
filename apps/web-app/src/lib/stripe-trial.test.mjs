import assert from "node:assert/strict";
import { test, beforeEach } from "node:test";
import { registerHooks } from "node:module";
registerHooks({resolve(name,ctx,next){
  const mocks={
    "@/lib/supabase":"export const getSupabaseAdmin=()=>globalThis.__trial.db;",
    "@/lib/stripe":"export const getStripeClient=()=>globalThis.__trial.stripe;",
    "@/lib/stripe-billing":"export const stripeLiveMode=()=>false; export const syncStripeSubscription=async()=>{globalThis.__trial.syncs++};"
  };
  if(name in mocks)return {url:"data:text/javascript,"+encodeURIComponent(mocks[name]),shortCircuit:true};
  return next(name,ctx);
}});
const {extendMerchantTrial}=await import("./admin-repository.ts");
let s;
beforeEach(()=>{
  process.env.STRIPE_SECRET_KEY="sk_test_fixture";
  process.env.NEXT_PUBLIC_SUPABASE_URL="http://127.0.0.1:54321";
  const end=new Date(Date.now()+86400000*10).toISOString();
  s=globalThis.__trial={merchant:{id:"m",billing_user_id:"u",stripe_subscription_status:"trialing",
    stripe_subscription_id:"sub",stripe_customer_id:"cus",stripe_sync_version:0,subscription_cancel_at_period_end:false},
    billing:{user_id:"u",trial_end_date:end,stripe_sync_version:0},ops:new Map(),updates:0,syncs:0};
  s.sub={id:"sub",livemode:false,customer:"cus",metadata:{merchantId:"m"},status:"trialing",cancel_at_period_end:false,trial_end:Math.floor(Date.parse(end)/1000)};
  s.stripe={subscriptions:{retrieve:async()=>({...s.sub}),update:async(id,params,options)=>{
    assert.match(options.idempotencyKey,/^okado-trial-/);assert.equal(params.proration_behavior,"none");
    s.updates++;s.sub.trial_end=params.trial_end;return {...s.sub};
  }}};
  s.db={from(table){
    let action="select",value,filters=[];
    const q={select(){return q;},eq(k,v){filters.push([k,v]);return q;},is(k,v){filters.push([k,v]);return q;},
      update(v){action="update";value=v;return q;},insert(v){action="insert";value=v;return q;},
      maybeSingle(){return Promise.resolve(finish());},then(a,b){return Promise.resolve(finish()).then(a,b);}};
    function finish(){
      const rows=table==="merchants"?[s.merchant]:table==="merchant_user_billing"?[s.billing]:[...s.ops.values()];
      const found=rows.find(r=>filters.every(([k,v])=>r[k]===v));
      if(action==="insert"){
        if(s.ops.has(value.id)||[...s.ops.values()].some(r=>r.billing_user_id===value.billing_user_id&&r.status==="pending"))
          return {error:{message:"duplicate"}};
        s.ops.set(value.id,{...value});return {error:null};
      }
      if(action==="update"&&found)Object.assign(found,value);
      return {data:found?{...found}:null,error:null};
    }
    return q;
  }};
});
test("concurrent extensions do not extend twice and replay uses the same operation",async()=>{
  const results=await Promise.allSettled([
    extendMerchantTrial("m",3,"admin","00000000-0000-4000-8000-000000000001"),
    extendMerchantTrial("m",3,"admin","00000000-0000-4000-8000-000000000002"),
  ]);
  assert.equal(results.filter(r=>r.status==="fulfilled").length,1);assert.equal(s.updates,1);
  const completed=[...s.ops.values()].find(o=>o.status==="completed");
  const replay=await extendMerchantTrial("m",3,"admin",completed.id);
  assert.equal(replay.trialEndDate,completed.new_end);assert.equal(s.updates,1);
  await assert.rejects(extendMerchantTrial("m",4,"admin",completed.id));
});
test("mismatched Stripe association does not modify the subscription",async()=>{
  s.sub.customer="other";
  await assert.rejects(extendMerchantTrial("m",2,"admin","00000000-0000-4000-8000-000000000003"));
  assert.equal(s.updates,0);
});

test("independent trial extension increments the synchronization revision",async()=>{
  s.merchant.stripe_subscription_id=null;s.merchant.stripe_subscription_status=null;
  const before=s.billing.trial_end_date;
  const result=await extendMerchantTrial("m",2,"admin","00000000-0000-4000-8000-000000000004");
  assert.notEqual(result.trialEndDate,before);assert.equal(s.billing.stripe_sync_version,1);
  assert.equal(s.updates,0);
});

test("a mismatched Stripe mode cannot extend a trial",async()=>{
  s.sub.livemode=true;
  await assert.rejects(extendMerchantTrial("m",2,"admin","00000000-0000-4000-8000-000000000005"));
  assert.equal(s.updates,0);
});
