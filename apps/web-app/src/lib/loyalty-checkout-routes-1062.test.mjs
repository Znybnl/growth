import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import ts from 'typescript';
const require=createRequire(import.meta.url);
function load(path,dependencies,env) {
 const mod={exports:{}};
 const source=ts.transpileModule(readFileSync(new URL(path,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(source,{module:mod,exports:mod.exports,Request,Response,URL,TextDecoder,process:{env},Buffer,require:name=>dependencies[name]??require(name)});
 return mod.exports;
}
function request(body,origin='https://app.example.test') {
 const req=new Request('https://app.example.test/api/loyalty/checkout',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});
 req.nextUrl=new URL(req.url); return req;
}
test('checkout flags, proof, input and stable retry',async()=>{
 const env={OKADO_LOYALTY_CHECKOUT_ENABLED:'false'}; const state={calls:0,contexts:0,auths:0,loyaltyEnabled:true,context:true,authenticated:true,args:[],limited:false};
 const bounded=load('./loyalty-request.ts',{},env);
 const api=load('../app/api/loyalty/checkout/route.ts',{
  '@/lib/loyalty-request':bounded,
  '@/lib/loyalty-identity-server':{loyaltyEnabled:()=>state.loyaltyEnabled},
  '@/lib/loyalty-identity-crypto':{digestLoyaltySessionToken:()=> 'f'.repeat(64)},
  '@/lib/loyalty-scope-server':{resolveLoyaltyContext:async()=>{state.contexts++;return state.context?{workspaceId:'w',locationId:'site',scopeId:'s',userId:'actor'}:null;}},
  '@/lib/supabase-server':{createAppRouterSupabaseServerClient:async()=>({auth:{getUser:async()=>{state.auths++;return state.authenticated?{error:null,data:{user:{id:'auth'}}}:{error:true,data:{user:null}};}}})},
  '@/lib/supabase':{getSupabaseAdmin:()=>({rpc:async(name,args)=>{state.calls++;state.args.push(args);return {data:state.limited?{error:'rate_limited'}:{program:{stamps:1},result:{status:args.p_operation}},error:null};}})},
 },env);
 const token='a'.repeat(43), id='11111111-1111-4111-8111-111111111111', reward='22222222-2222-4222-8222-222222222222';
 assert.equal((await api.POST(request({operation:'scan',token}))).status,404); assert.deepEqual([state.calls,state.contexts,state.auths],[0,0,0]);
 env.OKADO_LOYALTY_CHECKOUT_ENABLED='true'; state.loyaltyEnabled=false;
 assert.equal((await api.POST(request({operation:'scan',token}))).status,404); assert.deepEqual([state.calls,state.contexts,state.auths],[0,0,0]); state.loyaltyEnabled=true;
 assert.equal((await api.POST(request({operation:'scan',token},'https://elsewhere.test'))).status,403);
 assert.equal((await api.POST(request({operation:'scan',token,scope:'forged'}))).status,400);
 assert.equal((await api.POST(request({operation:'scan',token:'a'.repeat(3000)}))).status,400);
 assert.equal((await api.POST(request({operation:'stamp',token,actionId:'bad'}))).status,400);
 state.context=false; assert.equal((await api.POST(request({operation:'scan',token}))).status,403); assert.equal(state.calls,0);
 state.context=true;state.authenticated=false;assert.equal((await api.POST(request({operation:'scan',token}))).status,401); assert.equal(state.calls,0);
 state.authenticated=true; assert.equal((await api.POST(request({operation:'scan',token}))).status,200);
 assert.equal(state.args[0].p_action,null); assert.equal(state.args[0].p_reward,null); assert.equal(state.args[0].p_auth,'auth');
 assert.equal((await api.POST(request({operation:'stamp',token,actionId:id}))).status,200);
 assert.equal((await api.POST(request({operation:'stamp',token,actionId:id}))).status,200);
 assert.equal(state.args[1].p_action,state.args[2].p_action);
 assert.equal((await api.POST(request({operation:'redeem',token,actionId:id,rewardId:reward}))).status,200);
 assert.equal(state.args[3].p_reward,reward); state.limited=true;
 assert.equal((await api.POST(request({operation:'scan',token}))).status,429);
});

test('presentation creates only a separate opaque token, never the session',async()=>{
 const env={OKADO_LOYALTY_CHECKOUT_ENABLED:'false',NODE_ENV:'test'}; const state={calls:0,args:null,valid:true};
 const qr={toDataURL:async token=>'qr:'+token};
 const bounded=load('./loyalty-request.ts',{},env);
 const presenter=load('../app/api/loyalty/presentation/route.ts',{
  qrcode:{default:qr}, '@/lib/loyalty-request':bounded, '@/lib/loyalty-identity-server':{loyaltyEnabled:()=>true},
  '@/lib/loyalty-identity-service':{isLoyaltyScope:()=>true},
  '@/lib/loyalty-identity-crypto':{createLoyaltySessionToken:()=> 'p'.repeat(43),digestLoyaltySessionToken:value=>value==='p'.repeat(43)?'presentation-digest':'session-digest'},
  '@/lib/supabase':{getSupabaseAdmin:()=>({rpc:async(name,args)=>{state.calls++;state.args=args;return {data:state.valid?new Date(Date.now()+120000).toISOString():null,error:null};}})},
 },env);
 function req(){const r=request({scope:'scope'});r.cookies={get:()=>({value:'s'.repeat(43)})};return r;}
 assert.equal((await presenter.POST(req())).status,404);assert.equal(state.calls,0);
 env.OKADO_LOYALTY_CHECKOUT_ENABLED='true'; const response=await presenter.POST(req()); assert.equal(response.status,200);
 const body=await response.json(); assert.equal(body.qr,'qr:'+'p'.repeat(43)); assert.notEqual(body.qr,'qr:'+'s'.repeat(43));
 assert.equal(state.args.p_digest,'presentation-digest'); assert.equal(state.args.p_session,'session-digest');
 state.valid=false; assert.equal((await presenter.POST(req())).status,401);
});
