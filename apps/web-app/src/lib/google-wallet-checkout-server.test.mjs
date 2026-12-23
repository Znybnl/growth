import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import vm from "node:vm";
import ts from "typescript";
const require=createRequire(import.meta.url);
function load(env,state){
 const mod={exports:{}}, source=ts.transpileModule(readFileSync(new URL("./google-wallet-checkout-server.ts",import.meta.url),"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const deps={"server-only":{},"@/lib/google-wallet-postgres-server":{googleWalletValidatorPool:()=>{state.pool++;return {}; }},"@/lib/google-wallet-postgres":{recordGoogleCheckoutAttempt:async()=>state.counter,beginGoogleCheckoutPostgres:async(_pool,_keyring,input)=>{state.tokens.push(input.contextToken);return state.valid;}}};
 vm.runInNewContext(source,{module:mod,exports:mod.exports,process:{env},Buffer,require:name=>deps[name]??require(name)});return mod.exports;
}
const fixtureKey=Buffer.alloc(32,7).toString("base64url");
const valid={OKADO_GOOGLE_WALLET_MATERIAL_KEYS:JSON.stringify({v1:fixtureKey}),OKADO_GOOGLE_WALLET_ACTIVE_KEY_VERSION:"v1",OKADO_GOOGLE_WALLET_PERIOD_SECONDS:"30",OKADO_GOOGLE_WALLET_MAX_AGE_SECONDS:"30",OKADO_GOOGLE_WALLET_FUTURE_SKEW_SECONDS:"3",OKADO_GOOGLE_WALLET_CONTEXT_KEY:fixtureKey};
const input={code:"synthetic",attemptId:"id",auth:"a",workspace:"w",site:"site",scope:"s"};
test("la reprise dérive le même contexte lié à l’acteur et au scope",async()=>{
 const state={pool:0,counter:"allowed",valid:true,tokens:[]}, api=load(valid,state);
 const a=await api.beginGoogleCheckoutForSession(input),b=await api.beginGoogleCheckoutForSession(input),c=await api.beginGoogleCheckoutForSession({...input,auth:"other"});
 assert.equal(a.status,"ok"); assert.equal(a.contextToken,b.contextToken); assert.notEqual(a.contextToken,c.contextToken);
});
test("configuration absente, limite et erreur ferment le parcours",async()=>{
 const state={pool:0,counter:"allowed",valid:true,tokens:[]};
 assert.equal((await load({},state).beginGoogleCheckoutForSession(input)).status,"unavailable"); assert.equal(state.pool,0);
 state.counter="limited"; assert.equal((await load(valid,state).beginGoogleCheckoutForSession(input)).status,"limited"); assert.equal(state.tokens.length,0);
 state.counter="allowed"; state.valid=false; assert.equal((await load(valid,state).beginGoogleCheckoutForSession(input)).status,"denied");
});
