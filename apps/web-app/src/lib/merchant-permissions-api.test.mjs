import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";

const require = createRequire(import.meta.url);
function load(path, dependencies = {}) {
  const mod = { exports: {} };
  const source = ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(source, { module: mod, exports: mod.exports, Request, Response, URL, console, process, Error,
    require: name => dependencies[name] ?? (name.startsWith("@/") ? {} : require(name)) });
  return mod.exports;
}
const access = load("./merchant-access.ts");
test("#1019 caisse et duplication refusent un rôle absent et relisent le rôle courant", async () => {
  let role, calls=[];
  const state = { user:{id:"user",merchantId:"a",get role(){return role}}, merchant:{id:"a"} };
  const dependencies = {
    "@/lib/auth": { requireAuthenticatedSession: async()=>state },
    "@/lib/merchant-access": access,
    "@/lib/crm-legacy-history-server": { readLegacyContactData:async (_id,read)=>read() },
    "@/lib/request-security": { assertTrustedMutationRequest:()=>{}, getRequestSecurityErrorStatus:()=>400 },
    "@/lib/store": {
      findMerchantLeadByRedemptionCode:async(id)=>{calls.push(["lookup",id]);return {status:"valid"}},
      redeemMerchantLeadPrizeFromCashier:async(input)=>{calls.push(["redeem",input.merchantId]);return {status:"available"}},
      duplicateCampaignToLocations:async(_id,_user,merchant)=>{calls.push(["duplicate",merchant.id]);return ["copy"]},
    },
    "@/lib/cashier": { normalizeCashierCode:s=>s, isCashierCodeCandidate:()=>true, cashierStatusMessage:()=>"" },
    "@/lib/support-log": { logSupportEvent:()=>{} },
    "@/lib/product-analytics": { captureProductEvent:async()=>{}, merchantDistinctId:()=>"" },
  };
  const lookup=load("../app/api/merchant/cashier/lookup/route.ts",dependencies);
  const redeem=load("../app/api/merchant/cashier/redeem/route.ts",dependencies);
  const duplicate=load("../app/api/campaigns/[id]/duplicate-sites/route.ts",dependencies);
  const req = body => new Request("https://example.test/api",{method:"POST",body:JSON.stringify(body)});
  const invoke = async () => [
    (await lookup.POST(req({code:"123456"}))).status,
    (await redeem.POST(req({leadId:"lead",idempotencyKey:"key"}))).status,
    (await duplicate.POST(req({locationIds:["b"]}),{params:Promise.resolve({id:"game"})})).status,
  ];
  assert.deepEqual(await invoke(),[403,403,403]);
  assert.equal(calls.length,0);
  role="cashier"; assert.deepEqual(await invoke(),[200,200,403]);
  assert.deepEqual(calls,[["lookup","a"],["redeem","a"]]);
  calls=[]; role="manager"; assert.deepEqual(await invoke(),[200,200,201]);
  calls=[]; role="analyst"; assert.deepEqual(await invoke(),[403,403,403]);
  assert.equal(calls.length,0);
});

test("#1019 sélection : un site forgé ne reçoit pas de cookie", async () => {
  const route=load("../app/api/merchant/location/route.ts",{
    "@/lib/auth": { requireAuthenticatedSession:async()=>({switchableLocations:[{merchant:{id:"allowed"}}]}) },
    "@/lib/request-security": { assertTrustedMutationRequest:()=>{},getRequestSecurityErrorStatus:()=>400 },
  });
  const request = id => new Request("https://example.test/api",{method:"POST",body:JSON.stringify({locationId:id})});
  const denied=await route.POST(request("foreign"));
  assert.equal(denied.status,403);
  assert.equal(denied.headers.get("set-cookie"),null);
  assert.equal((await route.POST(request("allowed"))).status,200);
});

test("#1019 archivage : un site non associé est refusé avant mutation", async () => {
  let writes=0;
  const route=load("../app/api/merchant/locations/[id]/route.ts",{
    "@/lib/auth": { requireAuthenticatedSession:async()=>({user:{id:"u"},workspace:{id:"w"},locations:[{merchant:{id:"allowed"}}]}) },
    "@/lib/request-security": { assertTrustedMutationRequest:()=>{},getRequestSecurityErrorStatus:()=>400 },
    "@/lib/store": { archiveMerchantLocation:async()=>{writes++;return {id:"allowed"}} },
  });
  const request = () => new Request("https://example.test/api",{method:"DELETE"});
  assert.equal((await route.DELETE(request(),{params:Promise.resolve({id:"foreign"})})).status,403);
  assert.equal(writes,0);
  assert.equal((await route.DELETE(request(),{params:Promise.resolve({id:"allowed"})})).status,200);
  assert.equal(writes,1);
});
