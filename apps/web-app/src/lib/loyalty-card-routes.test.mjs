import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";
const require = createRequire(import.meta.url);
const { NextRequest } = require("next/server");
const scope = "00000000-0000-4000-8000-000000000001";

test("nom commercial : périmètre exact, liens actifs et repli multisite sûr", async () => {
  let filters={}, error=null, data;
  const record=(name, overrides={}) => ({valid_from:'2020-01-01T00:00:00Z',valid_until:null,merchants:{company_name:name,location_status:'active'},...overrides});
  const db={from(table){assert.equal(table,'customer_scopes');filters={};return {select(){return this;},eq(key,value){filters[key]=value;return this;},limit(n,options){assert.equal(n,1001);assert.equal(options.referencedTable,'customer_scope_locations');return this;},async maybeSingle(){return {data,error};}};}};
  const dependencies={'server-only':{},'@/lib/supabase':{getSupabaseAdmin:()=>db}};
  const mod={exports:{}};
  const source=ts.transpileModule(readFileSync(new URL('./loyalty-commerce-name.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  vm.runInNewContext(source,{module:mod,exports:mod.exports,Date,Set,Array,Number,Infinity,require:name=>dependencies[name]??require(name)});
  data={display_name:'Réseau partagé',customer_scope_locations:[record(' Boutique Démo '),record('Ancien', {valid_until:'2020-02-01T00:00:00Z'})]};
  assert.equal(await mod.exports.loyaltyCommerceName(scope),'Boutique Démo');assert.equal(filters.id,scope);assert.equal(filters.status,'active');
  data.customer_scope_locations=[record('unused',{merchants:[{company_name:'Boutique Démo',location_status:'active'}]})];assert.equal(await mod.exports.loyaltyCommerceName(scope),'Boutique Démo');
  data.customer_scope_locations=[record('Maison A'),record('Maison B')];assert.equal(await mod.exports.loyaltyCommerceName(scope),'Réseau partagé');
  data.customer_scope_locations=[record('Maison A'),record('Maison A')];assert.equal(await mod.exports.loyaltyCommerceName(scope),'Maison A');
  data.customer_scope_locations=[record('Autre',{valid_from:'invalid'}),record('Inactif',{merchants:{company_name:'Inactif',location_status:'inactive'}})];assert.equal(await mod.exports.loyaltyCommerceName(scope),null);
  data.customer_scope_locations=Array.from({length:1000},()=>record('Maison'));assert.equal(await mod.exports.loyaltyCommerceName(scope),null);
  error=Error('unavailable');assert.equal(await mod.exports.loyaltyCommerceName(scope),null);
});

test("card route refuses disabled, invalid and unauthenticated requests before returning any card", async () => {
  let enabled = false, calls = 0, walletError=false, googleUnavailable=false;
  const dependencies = {
    "@/lib/loyalty-identity-server": { loyaltyEnabled: () => enabled },
    "@/lib/loyalty-identity-service": { isLoyaltyScope: value => value === scope },
    "@/lib/loyalty-card-server": { readLoyaltyCard: async (s, token) => { calls++; return s === scope && token === "valid" ? { reconnect: false, programs: [] } : null; } },
    "@/lib/google-wallet-customer-service": { googleWalletCardOffer: async () => ({status:googleUnavailable ? 'unavailable' : 'hidden'}), googleWalletBadge: () => null },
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
  assert.equal('googleWalletUnavailable' in (await response.json()),false);
  walletError=true; googleUnavailable=true;
  const fallback=await get(scope,"okado-loyalty=valid"); assert.equal(fallback.status,200);
  const body=await fallback.json();
  assert.deepEqual(body.appleWalletPrograms,[]); assert.deepEqual(body.googleWalletPrograms,[]);
  assert.equal(body.googleWalletUnavailable,true); assert.equal(body.reconnect,false);
});

test("les lectures Wallet sont indépendantes et isolent une erreur fournisseur", async () => {
  let release, googleCalled=false;
  const blocker=new Promise(resolve => { release=resolve; });
  const dependencies = {
    '@/lib/loyalty-identity-server': { loyaltyEnabled: () => true },
    '@/lib/loyalty-identity-service': { isLoyaltyScope: value => value === scope },
    '@/lib/loyalty-card-server': { readLoyaltyCard: async () => ({ reconnect:false, programs:[] }) },
    '@/lib/apple-wallet-service': { appleWalletOptions: async (s,t) => { assert.equal(s,scope); assert.equal(t,'valid'); await blocker; throw Error('unavailable'); }, appleWalletBadge: () => null },
    '@/lib/google-wallet-customer-service': { googleWalletCardOffer: async (s,t,origin) => { assert.equal(s,scope); assert.equal(t,'valid'); assert.equal(origin,'http://localhost'); googleCalled=true; return {status:'available',programs:[{programId:'program',name:'Test'}]}; }, googleWalletBadge: () => 'badge' },
  };
  const mod={exports:{}};
  const source=ts.transpileModule(readFileSync(new URL('../app/api/loyalty/card/route.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
  vm.runInNewContext(source,{module:mod,exports:mod.exports,process:{env:{NODE_ENV:'test'}},require:name=>dependencies[name]??require(name)});
  const pending=mod.exports.GET(new NextRequest(`http://localhost/api/loyalty/card?scope=${scope}`,{headers:{cookie:'okado-loyalty=valid'}}));
  await new Promise(resolve => setImmediate(resolve));
  const concurrent=googleCalled; release();
  const response=await pending, body=await response.json();
  assert.equal(concurrent,true);assert.equal(response.status,200);assert.deepEqual(body.appleWalletPrograms,[]);assert.equal(body.googleWalletPrograms[0].id,'program');
});

test("loyalty page refuses access when the flag is disabled", async () => {
  let scopeChecks = 0;
  const dependencies = {
    "@/lib/supabase": { getSupabaseAdmin: () => { throw Error("Must not read the scope"); } },
    "next/navigation": { notFound: () => { throw new Error("NOT_FOUND"); } },
    "@/lib/loyalty-identity-server": { loyaltyEnabled: () => false },
    "@/lib/loyalty-identity-service": { isLoyaltyScope: () => { scopeChecks++; return true; } },
    "@/lib/loyalty-commerce-name": { loyaltyCommerceName: async () => { throw Error('Must not read name'); } },
    "./loyalty-login": { LoyaltyLogin: () => null },
  };
  const mod = { exports: {} };
  const source = ts.transpileModule(readFileSync(new URL("../app/fidelite/[scope]/page.tsx", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  vm.runInNewContext(source, { module: mod, exports: mod.exports, require: name => dependencies[name] ?? require(name) });
  await assert.rejects(() => mod.exports.default({ params: Promise.resolve({ scope }) }), /NOT_FOUND/);
  assert.equal(scopeChecks, 0);
});

test("la page refuse les périmètres non habilités et préserve la lecture d'une session suspendue", async () => {
  let enabled = false, active = false, session = false, marketing = false, checks = 0, nameReads = 0;
  let noticeUrl = "https://example.test/privacy", commerceName = "Maison des fleurs";
  const dependencies = {
    "@/lib/supabase": { getSupabaseAdmin: () => ({ from(table) {
      assert.equal(table, "customer_scopes");
      const filters = {};
      return { select() { return this; }, eq(key, value) { filters[key] = value; return this; }, async maybeSingle() {
        assert.deepEqual(filters, { id: scope, status: "active" });
        return { data: { legal_controller_label: "Responsable de recette", privacy_notice_url: noticeUrl } };
      } };
    } }) },
    "next/navigation": { notFound: () => { throw new Error("NOT_FOUND"); } },
    "next/headers": { cookies: async () => ({ get: () => ({ value: "token" }) }) },
    "@/lib/loyalty-identity-server": { loyaltyEnabled: () => enabled, loyaltyPublicScopeAllowed: async () => { checks++; return active; }, readLoyaltySession: async () => session ? {} : null, loyaltyMarketingEnabled: () => marketing },
    "@/lib/loyalty-identity-service": { isLoyaltyScope: value => value === scope },
    "@/lib/loyalty-commerce-name": { loyaltyCommerceName: async value => { nameReads++; assert.equal(value,scope); return commerceName; } },
    "./loyalty-login": { LoyaltyLogin: () => null },
  };
  const mod = { exports: {} };
  const source = ts.transpileModule(readFileSync(new URL("../app/fidelite/[scope]/page.tsx", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  vm.runInNewContext(source, { module: mod, exports: mod.exports, URL, process: { env: { NODE_ENV: "test" } }, require: name => dependencies[name] ?? require(name) });
  const page = () => mod.exports.default({ params: Promise.resolve({ scope }) });
  await assert.rejects(page, /NOT_FOUND/); assert.equal(checks, 0);
  enabled = true; await assert.rejects(page, /NOT_FOUND/); assert.equal(nameReads,0);
  active = true; assert.equal((await page()).props.commerceName,"Maison des fleurs");
  active = false; session = true; assert.equal((await page()).props.marketingNotice, undefined);
  marketing = true;
  assert.deepEqual(JSON.parse(JSON.stringify((await page()).props.marketingNotice)), {
    name: "Maison des fleurs", privacyUrl: "https://example.test/privacy",
  });
  commerceName = null;
  assert.deepEqual(JSON.parse(JSON.stringify((await page()).props.marketingNotice)), {
    name: "ce commerce", privacyUrl: "https://example.test/privacy",
  });
  noticeUrl = "http://example.test/privacy";
  assert.equal((await page()).props.marketingNotice, undefined);
  session = false; await assert.rejects(page, /NOT_FOUND/); assert.equal(nameReads,5);
});
