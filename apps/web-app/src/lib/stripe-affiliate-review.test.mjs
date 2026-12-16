import assert from "node:assert/strict";
import {test, beforeEach} from "node:test";
import {registerHooks} from "node:module";
import {assertStripeEnvironment} from "./stripe-environment.ts";
const nextUrl=import.meta.resolve("next/server.js");
registerHooks({resolve(name,ctx,next) {
  const mocks={
    "next/server":"export {NextResponse} from "+JSON.stringify(nextUrl),
    "@/lib/auth":"export const getAuthenticatedSession=async()=>globalThis.__review.session;",
    "@/lib/admin":"export const isSaasAdminEmail=e=>e==='admin@example.test';",
    "@/lib/stripe":"export const getStripeClient=()=>({events:{retrieve:async()=>globalThis.__review.event}});",
    "@/lib/stripe-billing":"export const stripeLiveMode=()=>false;",
    "@/lib/stripe-events":"export const processStripeEvent=async()=>{globalThis.__review.processed++;};",
    "@/lib/supabase":"export const getSupabaseAdmin=()=>({rpc:async()=>{globalThis.__review.queued++;return {data:globalThis.__review.allowed};}});",
  };
  if(name in mocks)return {url:"data:text/javascript,"+encodeURIComponent(mocks[name]),shortCircuit:true};
  return next(name,ctx);
}});
const {POST}=await import("../app/api/admin/stripe-billing/review/[eventId]/route.ts");
beforeEach(()=>{globalThis.__review={session:null,event:{id:"evt_ok",type:"invoice.paid",livemode:false},queued:0,processed:0,allowed:true};});
const call=(origin="https://example.test",id="evt_ok")=>POST(new Request("https://example.test/api/admin/stripe-billing/review/"+id,{
  method:"POST",headers:{origin}}),{params:Promise.resolve({eventId:id})});
test("Stripe test cannot use a remote database or deployed environment",()=>{
  const testEnv={STRIPE_SECRET_KEY:"sk_test_fixture",NEXT_PUBLIC_SUPABASE_URL:"http://127.0.0.1:54321"};
  assert.doesNotThrow(()=>assertStripeEnvironment(testEnv));
  assert.throws(()=>assertStripeEnvironment({...testEnv,NEXT_PUBLIC_SUPABASE_URL:"https://remote.supabase.co"}));
  assert.throws(()=>assertStripeEnvironment({...testEnv,VERCEL_ENV:"preview"}));
  assert.throws(()=>assertStripeEnvironment({...testEnv,VERCEL_ENV:"production"}));
  assert.throws(()=>assertStripeEnvironment({STRIPE_SECRET_KEY:"sk_live_fixture"}));
  assert.doesNotThrow(()=>assertStripeEnvironment({STRIPE_SECRET_KEY:"sk_live_fixture",VERCEL_ENV:"production"}));
});
test("review requires trusted origin, admin, matching mode and eligible queue entry",async()=>{
  assert.equal((await call("https://foreign.test")).status,403);
  assert.equal((await call()).status,401);
  globalThis.__review.session={user:{id:"u",email:"merchant@example.test"}};
  assert.equal((await call()).status,403);assert.equal(globalThis.__review.queued,0);
  globalThis.__review.session.user.email="admin@example.test";
  assert.equal((await call(undefined,"bad")).status,400);
  globalThis.__review.event.livemode=true;
  assert.equal((await call()).status,409);assert.equal(globalThis.__review.queued,0);
  globalThis.__review.event.livemode=false;globalThis.__review.allowed=false;
  assert.equal((await call()).status,409);assert.equal(globalThis.__review.processed,0);
  globalThis.__review.allowed=true;
  assert.equal((await call()).status,202);assert.equal(globalThis.__review.processed,1);
});
