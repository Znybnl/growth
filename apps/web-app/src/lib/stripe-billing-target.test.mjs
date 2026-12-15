import assert from "node:assert/strict";
import { test, beforeEach } from "node:test";
import { registerHooks } from "node:module";
registerHooks({resolve(name,ctx,next) {
  if(name==="@/lib/supabase") return {url:"data:text/javascript,"+encodeURIComponent("export const getSupabaseAdmin=()=>globalThis.__targets.db;"),shortCircuit:true};
  return next(name,ctx);
}});
const {getStripeBillingTarget}=await import("./merchant-user-billing.ts");
let s;
beforeEach(()=>{
  s=globalThis.__targets={merchants:{site:{id:"site",workspace_id:"w",billing_user_id:"u"},
    root:{id:"root",workspace_id:"w",billing_user_id:"u",stripe_customer_id:"cus"}},users:{u:{merchant_id:"root"}}};
  s.db={from(table){let id;const q={select(){return q;},eq(k,v){id=v;return q;},
    async maybeSingle(){return {data:table==="merchants"?s.merchants[id]:s.users[id],error:null};}};return q;}};
});
test("establishment resolves to its billing holder in the same workspace",async()=>{
  assert.equal((await getStripeBillingTarget("site")).id,"root");
});
test("cross-workspace and mismatched holders are rejected",async()=>{
  s.merchants.root.workspace_id="other";await assert.rejects(getStripeBillingTarget("site"));
  s.merchants.root.workspace_id="w";s.merchants.root.billing_user_id="other";await assert.rejects(getStripeBillingTarget("site"));
});
