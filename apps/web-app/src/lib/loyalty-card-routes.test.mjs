import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";
const require = createRequire(import.meta.url);
const { NextRequest } = require("next/server");
const scope = "00000000-0000-4000-8000-000000000001";

test("card route refuses disabled, invalid and unauthenticated requests before returning any card", async () => {
  let enabled = false, calls = 0, walletError=false;
  const dependencies = {
    "@/lib/loyalty-identity-server": { loyaltyEnabled: () => enabled },
    "@/lib/loyalty-identity-service": { isLoyaltyScope: value => value === scope },
    "@/lib/loyalty-card-server": { readLoyaltyCard: async (s, token) => { calls++; return s === scope && token === "valid" ? { reconnect: false, programs: [] } : null; } },
    "@/lib/google-wallet-customer-service": { googleWalletOptions: async () => [], googleWalletBadge: () => null },
    "@/lib/apple-wallet-service": { appleWalletOptions: async () => {if(walletError) throw Error('unavailable');return [];}, appleWalletBadge: () => null },
  };
  const mod = { exports: {} };
  const source = ts.transpileModule(readFileSync(new URL("../app/api/loyalty/card/route.ts", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  vm.runInNewContext(source, { module: mod, exports: mod.exports, process: { env: { NODE_ENV: "test" } }, require: name => dependencies[name] ?? require(name) });
  const get = (s, cookie = "") => mod.exports.GET(new NextRequest(`http://localhost/api/loyalty/card?scope=${s}`, { headers: { cookie } }));
  assert.equal((await get(scope, "okado-loyalty=valid")).status, 404); assert.equal(calls, 0);
  enabled = true;
  assert.equal((await get("bad")).status, 401); assert.equal(calls, 0);
  assert.equal((await get(scope)).status, 401);
  const response = await get(scope, "okado-loyalty=valid");
  assert.equal(response.status, 200); assert.match(response.headers.get("cache-control"), /no-store/);
  walletError=true; const fallback=await get(scope,"okado-loyalty=valid"); assert.equal(fallback.status,200); assert.deepEqual((await fallback.json()).appleWalletPrograms,[]);
});

test("les lectures Wallet sont indépendantes et isolent une erreur fournisseur", async () => {
  let release, googleCalled=false;
  const blocker=new Promise(resolve => { release=resolve; });
  const dependencies = {
    '@/lib/loyalty-identity-server': { loyaltyEnabled: () => true },
    '@/lib/loyalty-identity-service': { isLoyaltyScope: value => value === scope },
    '@/lib/loyalty-card-server': { readLoyaltyCard: async () => ({ reconnect:false, programs:[] }) },
    '@/lib/apple-wallet-service': { appleWalletOptions: async (s,t) => { assert.equal(s,scope); assert.equal(t,'valid'); await blocker; throw Error('unavailable'); }, appleWalletBadge: () => null },
    '@/lib/google-wallet-customer-service': { googleWalletOptions: async (s,t) => { assert.equal(s,scope); assert.equal(t,'valid'); googleCalled=true; return [{programId:'program',name:'Test'}]; }, googleWalletBadge: () => 'badge' },
  };
  const mod={exports:{}};
  const source=ts.transpileModule(readFileSync(new URL('../app/api/loyalty/card/route.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
  vm.runInNewContext(source,{module:mod,exports:mod.exports,process:{env:{NODE_ENV:'test'}},require:name=>dependencies[name]??require(name)});
  const pending=mod.exports.GET(new NextRequest(`http://localhost/api/loyalty/card?scope=${scope}`,{headers:{cookie:'okado-loyalty=valid'}}));
  await new Promise(resolve=>setTimeout(resolve,20));
  const concurrent=googleCalled; release();
  const response=await pending, body=await response.json();
  assert.equal(concurrent,true);assert.equal(response.status,200);assert.deepEqual(body.appleWalletPrograms,[]);assert.equal(body.googleWalletPrograms[0].id,'program');
});

test("loyalty page refuses access when the flag is disabled", async () => {
  let scopeChecks = 0;
  const dependencies = {
    "next/navigation": { notFound: () => { throw new Error("NOT_FOUND"); } },
    "@/lib/loyalty-identity-server": { loyaltyEnabled: () => false },
    "@/lib/loyalty-identity-service": { isLoyaltyScope: () => { scopeChecks++; return true; } },
    "./loyalty-login": { LoyaltyLogin: () => null },
  };
  const mod = { exports: {} };
  const source = ts.transpileModule(readFileSync(new URL("../app/fidelite/[scope]/page.tsx", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  vm.runInNewContext(source, { module: mod, exports: mod.exports, require: name => dependencies[name] ?? require(name) });
  await assert.rejects(() => mod.exports.default({ params: Promise.resolve({ scope }) }), /NOT_FOUND/);
  assert.equal(scopeChecks, 0);
});

test("la page refuse les périmètres non habilités et préserve la lecture d'une session suspendue", async () => {
  let enabled = false, active = false, session = false, checks = 0;
  const dependencies = {
    "next/navigation": { notFound: () => { throw new Error("NOT_FOUND"); } },
    "next/headers": { cookies: async () => ({ get: () => ({ value: "token" }) }) },
    "@/lib/loyalty-identity-server": { loyaltyEnabled: () => enabled, loyaltyPublicScopeAllowed: async () => { checks++; return active; }, readLoyaltySession: async () => session ? {} : null },
    "@/lib/loyalty-identity-service": { isLoyaltyScope: value => value === scope },
    "./loyalty-login": { LoyaltyLogin: () => null },
  };
  const mod = { exports: {} };
  const source = ts.transpileModule(readFileSync(new URL("../app/fidelite/[scope]/page.tsx", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  vm.runInNewContext(source, { module: mod, exports: mod.exports, process: { env: { NODE_ENV: "test" } }, require: name => dependencies[name] ?? require(name) });
  const page = () => mod.exports.default({ params: Promise.resolve({ scope }) });
  await assert.rejects(page, /NOT_FOUND/); assert.equal(checks, 0);
  enabled = true; await assert.rejects(page, /NOT_FOUND/);
  active = true; assert.ok(await page());
  active = false; session = true; assert.ok(await page());
  session = false; await assert.rejects(page, /NOT_FOUND/);
});
