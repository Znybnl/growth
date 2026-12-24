import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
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
  '@/lib/google-wallet-checkout-server':{beginGoogleCheckoutForSession:async()=>({status:'denied'})},
  '@/lib/loyalty-identity-server':{loyaltyEnabled:()=>state.loyaltyEnabled},
  '@/lib/google-wallet-sync-server':{optionalGoogleWalletSyncTransport:()=>undefined},
  '@/lib/wallet-sync-scheduler-server':{runQueuedWalletSynchronization:async()=>{}},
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

test('Apple scan creates a scoped context and actions reuse it; web and Google remain separate',async()=>{
 const env={OKADO_LOYALTY_CHECKOUT_ENABLED:'true',OKADO_LOYALTY_APPLE_WALLET_ENABLED:'false'};
 const calls=[]; let allowed=true, signedIn=true, denied=false, expired=false;
 const api=load('../app/api/loyalty/checkout/route.ts',{
  '@/lib/loyalty-request':load('./loyalty-request.ts',{},env),
  '@/lib/google-wallet-checkout-server':{beginGoogleCheckoutForSession:async()=>({status:'denied'})},
  '@/lib/loyalty-identity-server':{loyaltyEnabled:()=>true},
  '@/lib/google-wallet-sync-server':{optionalGoogleWalletSyncTransport:()=>undefined},
  '@/lib/wallet-sync-scheduler-server':{runQueuedWalletSynchronization:async()=>{}},
  '@/lib/loyalty-identity-crypto':{digestLoyaltySessionToken:()=> 'f'.repeat(64)},
  '@/lib/loyalty-scope-server':{resolveLoyaltyContext:async()=>allowed?{workspaceId:'w',locationId:'site',scopeId:'scope'}:null},
  '@/lib/supabase-server':{createAppRouterSupabaseServerClient:async()=>({auth:{getUser:async()=>signedIn?{error:null,data:{user:{id:'auth'}}}:{error:true,data:{user:null}}}})},
  '@/lib/supabase':{getSupabaseAdmin:()=>({rpc:async(name,args)=>{calls.push({name,args}); return name==='wallet_checkout_scan_1076'?{data:!denied,error:null}:name==='wallet_checkout_provider_1077'?{data:'apple',error:null}:{data:expired?null:{projection:{stamps:1,threshold:3},rewards:[],result:null},error:null};}})},
 },env);
 const apple='oka1.'+'a'.repeat(43), id='11111111-1111-4111-8111-111111111111';
 assert.equal((await api.POST(request({operation:'scan',token:apple}))).status,404); assert.equal(calls.length,0);
 env.OKADO_LOYALTY_APPLE_WALLET_ENABLED='true';
 allowed=false; assert.equal((await api.POST(request({operation:'scan',token:apple}))).status,403); assert.equal(calls.length,0); allowed=true;
 signedIn=false; assert.equal((await api.POST(request({operation:'scan',token:apple}))).status,401); assert.equal(calls.length,0); signedIn=true;
 denied=true; assert.equal((await api.POST(request({operation:'scan',token:apple}))).status,403); denied=false; calls.length=0;
 const response=await api.POST(request({operation:'scan',token:apple})); assert.equal(response.status,200);
 const body=await response.json(); assert.match(body.contextToken,/^okc1\.[A-Za-z0-9_-]{43}$/);
 assert.equal(calls[0].name,'wallet_checkout_scan_1076'); assert.equal(calls[0].args.p_scope,'scope');
 assert.equal(calls[0].args.p_card_digest,createHash('sha256').update('a'.repeat(43)).digest('hex')); assert.equal(calls[1].name,'wallet_checkout_apply_1076');
 assert.equal(calls[0].args.p_context_digest,createHash('sha256').update(`wallet-context\0${body.contextToken.slice(5)}`).digest('hex'));
 assert.equal((await api.POST(request({operation:'stamp',token:body.contextToken,actionId:id}))).status,200);
 assert.equal(calls[3].args.p_context_digest,calls[1].args.p_context_digest); assert.equal(calls[3].args.p_action,id);
 expired=true; assert.equal((await api.POST(request({operation:'stamp',token:body.contextToken,actionId:id}))).status,403); expired=false;
 assert.equal((await api.POST(request({operation:'stamp',token:apple,actionId:id}))).status,400);
 assert.equal((await api.POST(request({operation:'scan',token:'okg1.'+'a'.repeat(43)}))).status,400);
});

test('confirmed checkout mutations wake the durable queue only after the response',async()=>{
 const env={OKADO_LOYALTY_CHECKOUT_ENABLED:'true',OKADO_LOYALTY_APPLE_WALLET_ENABLED:'true',OKADO_LOYALTY_GOOGLE_WALLET_ENABLED:'true',OKADO_LOYALTY_WALLET_SYNC_ENABLED:'true'},scheduled=[],google={synthetic:true},providers=[];
 let runs=0,fail=false,denied=false,schedulerUnavailable=false;
 const api=load('../app/api/loyalty/checkout/route.ts',{
  'next/server':{NextResponse:require('next/server').NextResponse,after:fn=>{if(schedulerUnavailable)throw Error('unavailable');scheduled.push(fn);}},
  '@/lib/google-wallet-checkout-server':{beginGoogleCheckoutForSession:async()=>({status:'denied'})},
  '@/lib/loyalty-request':load('./loyalty-request.ts',{},env),'@/lib/loyalty-identity-server':{loyaltyEnabled:()=>true},
  '@/lib/loyalty-identity-crypto':{digestLoyaltySessionToken:()=> 'f'.repeat(64)},
  '@/lib/loyalty-scope-server':{resolveLoyaltyContext:async()=>({workspaceId:'w',locationId:'site',scopeId:'s'})},
  '@/lib/supabase-server':{createAppRouterSupabaseServerClient:async()=>({auth:{getUser:async()=>({data:{user:{id:'auth'}},error:null})}})},
  '@/lib/supabase':{getSupabaseAdmin:()=>({rpc:async name=>({data:denied?null:name==='wallet_checkout_apply_1076'?{projection:{stamps:1},result:{status:'stamped'}}:{program:{stamps:1},result:{status:'stamped'}},error:null})})},
  '@/lib/google-wallet-sync-server':{optionalGoogleWalletSyncTransport:()=>env.OKADO_LOYALTY_GOOGLE_WALLET_ENABLED==='true'?google:undefined},
  '@/lib/wallet-sync-scheduler-server':{runQueuedWalletSynchronization:async provider=>{providers.push(provider);runs++;if(fail)throw Error('offline');}},
 },env);
 const web='a'.repeat(43),wallet='okc1.'+'b'.repeat(43),id='11111111-1111-4111-8111-111111111111';
 assert.equal((await api.POST(request({operation:'scan',token:web}))).status,200);assert.equal(scheduled.length,0);
 denied=true;assert.equal((await api.POST(request({operation:'stamp',token:web,actionId:id}))).status,403);assert.equal(scheduled.length,0);denied=false;
 assert.equal((await api.POST(request({operation:'stamp',token:web,actionId:id}))).status,200);assert.equal(scheduled.length,1);assert.equal(runs,0);
 fail=true;await scheduled.shift()();assert.equal(runs,1);fail=false;
 assert.equal((await api.POST(request({operation:'stamp',token:wallet,actionId:id}))).status,200);assert.equal(scheduled.length,1);await scheduled.shift()();assert.equal(runs,2);assert.equal(providers[0],google);assert.equal(providers[1],google);
 const reward='22222222-2222-4222-8222-222222222222';
 assert.equal((await api.POST(request({operation:'redeem',token:web,actionId:id,rewardId:reward}))).status,200);assert.equal(scheduled.length,1);await scheduled.shift()();assert.equal(runs,3);
 schedulerUnavailable=true;assert.equal((await api.POST(request({operation:'stamp',token:web,actionId:id}))).status,200);assert.equal(scheduled.length,0);schedulerUnavailable=false;
 env.OKADO_LOYALTY_GOOGLE_WALLET_ENABLED='false';assert.equal((await api.POST(request({operation:'stamp',token:web,actionId:id}))).status,200);await scheduled.shift()();assert.equal(providers[3],undefined);
 env.OKADO_LOYALTY_WALLET_SYNC_ENABLED='false';assert.equal((await api.POST(request({operation:'stamp',token:web,actionId:id}))).status,200);assert.equal(scheduled.length,0);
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

test('Google scan honors flags, attempt identity, provider gating and common context actions',async()=>{
 const env={OKADO_LOYALTY_CHECKOUT_ENABLED:'true',OKADO_LOYALTY_GOOGLE_WALLET_ENABLED:'false',OKADO_LOYALTY_APPLE_WALLET_ENABLED:'false'};
 const calls=[]; let status='ok',enabled=true,provider='google'; const contextToken='okc1.'+'z'.repeat(43);
 const api=load('../app/api/loyalty/checkout/route.ts',{
  '@/lib/google-wallet-sync-server':{optionalGoogleWalletSyncTransport:()=>undefined},
  '@/lib/wallet-sync-scheduler-server':{runQueuedWalletSynchronization:async()=>{}},
  '@/lib/loyalty-request':load('./loyalty-request.ts',{},env),
  '@/lib/google-wallet-checkout-server':{beginGoogleCheckoutForSession:async input=>{calls.push({name:'google',input}); return status==='ok'?{status,contextToken}:{status};}},
  '@/lib/loyalty-identity-server':{loyaltyEnabled:()=>true},
  '@/lib/loyalty-identity-crypto':{digestLoyaltySessionToken:()=> 'f'.repeat(64)},
  '@/lib/loyalty-scope-server':{resolveLoyaltyContext:async()=>enabled?{workspaceId:'w',locationId:'site',scopeId:'scope'}:null},
  '@/lib/supabase-server':{createAppRouterSupabaseServerClient:async()=>({auth:{getUser:async()=>({error:null,data:{user:{id:'auth'}}})}})},
  '@/lib/supabase':{getSupabaseAdmin:()=>({rpc:async(name,args)=>{calls.push({name,args});return name==='wallet_checkout_provider_1077'?{data:provider,error:null}:{data:{projection:{stamps:1,threshold:3},rewards:[],result:null},error:null};}})},
 },env);
 const qr='okg1.'+'a'.repeat(43)+'.1760000000.12345678', attempt='11111111-1111-4111-8111-111111111111';
 assert.equal((await api.POST(request({operation:'scan',token:qr,scanAttemptId:attempt}))).status,404); assert.equal(calls.length,0);
 env.OKADO_LOYALTY_GOOGLE_WALLET_ENABLED='true';
 assert.equal((await api.POST(request({operation:'scan',token:qr}))).status,400);
 enabled=false; assert.equal((await api.POST(request({operation:'scan',token:qr,scanAttemptId:attempt}))).status,403); enabled=true;
 status='unavailable'; assert.equal((await api.POST(request({operation:'scan',token:qr,scanAttemptId:attempt}))).status,503);
 status='limited'; assert.equal((await api.POST(request({operation:'scan',token:qr,scanAttemptId:attempt}))).status,429);
 status='denied'; assert.equal((await api.POST(request({operation:'scan',token:qr,scanAttemptId:attempt}))).status,403);
 status='ok'; const response=await api.POST(request({operation:'scan',token:qr,scanAttemptId:attempt})); assert.equal(response.status,200);
 assert.equal((await response.json()).contextToken,contextToken);
 assert.ok(calls.filter(c=>c.name==='google').every(c=>c.input.attemptId===attempt));
 assert.equal((await api.POST(request({operation:'stamp',token:contextToken,actionId:attempt}))).status,200);
 assert.equal((await api.POST(request({operation:'redeem',token:contextToken,actionId:attempt,rewardId:'22222222-2222-4222-8222-222222222222'}))).status,200);
 provider='apple'; assert.equal((await api.POST(request({operation:'scan',token:contextToken}))).status,404);
 provider='google'; env.OKADO_LOYALTY_GOOGLE_WALLET_ENABLED='false'; env.OKADO_LOYALTY_APPLE_WALLET_ENABLED='true';
 assert.equal((await api.POST(request({operation:'scan',token:contextToken}))).status,404);
});
