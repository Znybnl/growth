import assert from "node:assert/strict";
import { test, beforeEach } from "node:test";
import { registerHooks } from "node:module";
const nextUrl=import.meta.resolve("next/server.js");
registerHooks({resolve(name,ctx,next) {
  const mocks={
    "next/server":"export {NextResponse} from "+JSON.stringify(nextUrl),
    "@/lib/supabase":"export const getSupabaseAdmin=()=>globalThis.__reconcile.db;",
    "@/lib/stripe-billing":"export const syncStripeMerchant=async(id)=>{const s=globalThis.__reconcile;s.synced.push(id);if(s.fail===id)throw Error('private');};",
    "@/lib/stripe-events":"export const retryStripeEvents=async(limit)=>{globalThis.__reconcile.limit=limit;return {processed:2,failed:0};};"
  };
  if(name in mocks)return {url:"data:text/javascript,"+encodeURIComponent(mocks[name]),shortCircuit:true};
  return next(name,ctx);
}});
const {GET}=await import("../app/api/internal/stripe-billing/route.ts");
let s;
beforeEach(()=>{
  process.env.CRON_SECRET="fixture";
  process.env.STRIPE_SECRET_KEY="sk_test_fixture";
  process.env.NEXT_PUBLIC_SUPABASE_URL="http://127.0.0.1:54321";
  s=globalThis.__reconcile={synced:[],marked:[],limit:0,fail:null};
  s.db={from(){
    let update=false;
    const q={select(){return q;},not(){return q;},order(){return q;},limit(n){
      assert.equal(n,20);return Promise.resolve({data:[{id:"a"},{id:"b"}],error:null});
    },update(){update=true;return q;},eq(k,id){assert.ok(update);s.marked.push(id);return Promise.resolve({error:null});}};
    return q;
  }};
});
const request=(authorized)=>new Request("https://example.test/api/internal/stripe-billing",
  {headers:authorized?{authorization:"Bearer fixture"}:{}});
test("cron rejects unauthenticated calls before accessing storage",async()=>{
  assert.equal((await GET(request(false))).status,401);assert.equal(s.limit,0);
});
test("cron bounds retries and reconciliation, records attempts and reports failures",async()=>{
  s.fail="a";const response=await GET(request(true));
  assert.equal(response.status,503);assert.equal(s.limit,20);
  assert.deepEqual(s.marked,["a","b"]);assert.deepEqual(s.synced,["a","b"]);
  assert.deepEqual(await response.json(),{ok:false,retries:{processed:2,failed:0},synchronized:1,failed:1});
});
