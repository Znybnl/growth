import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import ts from 'typescript';
const require=createRequire(import.meta.url);
function load(path,deps,env){const mod={exports:{}};const src=ts.transpileModule(readFileSync(new URL(path,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;vm.runInNewContext(src,{module:mod,exports:mod.exports,Response,Request,URL,process:{env},require:n=>deps[n]??(n==='server-only'?{}:require(n))});return mod.exports;}
test('transition route denies disabled flags, untrusted requests and forged input before mutation',async()=>{
 let enabled=false,calls=0,result='ok';const env={OKADO_LOYALTY_CHECKOUT_ENABLED:'false'};
 const route=load('../app/api/loyalty/program/transition/route.ts',{
  '@/lib/loyalty-identity-server':{loyaltyEnabled:()=>enabled},
  '@/lib/request-security':{assertTrustedMutationRequest:r=>{if(r.headers.get('origin')!=='https://app.example.test') throw Error('origin');}},
  '@/lib/loyalty-request':{readLoyaltyJson:r=>r.json()},
  '@/lib/loyalty-repository':{transitionLoyaltyProgram:async()=>{calls++;return result;}},
 },env);
 const id='00000000-0000-4000-8000-000000000001';
 const post=(body,origin='https://app.example.test')=>route.POST(new Request('https://app.example.test/api/loyalty/program/transition',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)}));
 assert.equal((await post({programId:id,activate:true})).status,404); assert.equal(calls,0); enabled=true;
 assert.equal((await post({programId:id,activate:true})).status,403); assert.equal(calls,0);
 env.OKADO_LOYALTY_CHECKOUT_ENABLED='true'; assert.equal((await post({programId:id,activate:true},'https://elsewhere.test')).status,403);
 assert.equal((await post({programId:id,activate:true,workspaceId:'forged'})).status,400); assert.equal(calls,0);
 result='conflict';assert.equal((await post({programId:id,activate:true})).status,409);
 result='pilot';assert.match((await (await post({programId:id,activate:true})).json()).error,/habilités/);
 result='billing';assert.match((await (await post({programId:id,activate:true})).json()).error,/abonnement/);
 result='invalid';assert.equal((await post({programId:id,activate:true})).status,400);
 result='unavailable';assert.equal((await post({programId:id,activate:true})).status,403);
 result='ok';assert.equal((await post({programId:id,activate:true})).status,200);
 env.OKADO_LOYALTY_CHECKOUT_ENABLED='false';assert.equal((await post({programId:id,activate:false})).status,200);
});
test('transition repository resolves actor and scope from the verified server context',async()=>{
 let context=null,args;const repo=load('./loyalty-repository.ts',{
  '@/lib/loyalty-scope-server':{resolveLoyaltyContext:async()=>context},
  '@/lib/supabase':{getSupabaseAdmin:()=>({rpc:async(name,value)=>{assert.equal(name,'loyalty_program_transition_1066');args=value;return {data:'ok',error:null};}})},
 },{});
 assert.equal(await repo.transitionLoyaltyProgram('program',true),null);
 context={userId:'server-user',workspaceId:'server-workspace',locationId:'server-site',scopeId:'server-scope'};
 assert.equal(await repo.transitionLoyaltyProgram('program',true),'ok');assert.equal(args.p_user,'server-user');assert.equal(args.p_workspace,'server-workspace');assert.equal(args.p_scope,'server-scope');assert.equal(args.p_location,'server-site');
});
