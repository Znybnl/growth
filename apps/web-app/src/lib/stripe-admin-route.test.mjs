import assert from "node:assert/strict";
import { test, beforeEach } from "node:test";
import { registerHooks } from "node:module";
const nextUrl=import.meta.resolve("next/server.js");
registerHooks({resolve(name,context,next) {
  const mocks={
    "next/server":"export {NextResponse} from "+JSON.stringify(nextUrl),
    "@/lib/auth":"export const getAuthenticatedSession=async()=>globalThis.__adminRoute.session;",
    "@/lib/admin":"export const isSaasAdminEmail=email=>email==='admin@example.test';",
    "@/lib/supabase":"export const getSupabaseAdmin=()=>{globalThis.__adminRoute.access++;throw Error('unexpected storage access')};",
    "@/lib/stripe-billing":"export const syncStripeMerchant=async()=>{globalThis.__adminRoute.access++};"
  };
  if(name in mocks)return {url:"data:text/javascript,"+encodeURIComponent(mocks[name]),shortCircuit:true};
  return next(name,context);
}});
const {POST}=await import("../app/api/admin/merchants/[merchantId]/billing-sync/route.ts");
beforeEach(()=>{globalThis.__adminRoute={session:null,access:0}});
const call=origin=>POST(new Request("https://example.test/api/admin/merchants/m/billing-sync",{
  method:"POST",headers:{origin}}),{params:Promise.resolve({merchantId:"m"})});
test("billing sync rejects foreign origins and unauthenticated or non-admin sessions before storage",async()=>{
  assert.equal((await call("https://foreign.test")).status,403);
  assert.equal((await call("https://example.test")).status,401);
  globalThis.__adminRoute.session={user:{id:"u",email:"merchant@example.test"}};
  assert.equal((await call("https://example.test")).status,403);
  assert.equal(globalThis.__adminRoute.access,0);
});
