import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import ts from 'typescript';
import { prepareAppleReference, recoverAppleReference } from './apple-wallet-reference.ts';
const require=createRequire(import.meta.url), scope='00000000-0000-4000-8000-000000000001',program='00000000-0000-4000-8000-000000000003';
function load(path,deps,env={}) {const mod={exports:{}};const code=ts.transpileModule(readFileSync(new URL(path,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;vm.runInNewContext(code,{module:mod,exports:mod.exports,process:{env},Buffer,Response,Request,URL,require:name=>deps[name]??require(name)});return mod.exports;}
function request(body,origin='https://app.example.test') {const req=new Request('https://app.example.test/api/loyalty/apple-wallet',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});req.nextUrl=new URL(req.url);req.cookies={get:()=>({value:'session'})};return req;}
test('Apple pass route fails closed and never publicly caches the personalized pass',async()=>{
 let enabled=false, authorized=true, calls=0;
 const api=load('../app/api/loyalty/apple-wallet/route.ts',{
  '@/lib/loyalty-request':{readLoyaltyJson:r=>r.json()},'@/lib/loyalty-identity-service':{isLoyaltyScope:s=>s===scope},
  '@/lib/apple-wallet-service':{appleWalletConfigured:()=>enabled,issueAppleWalletPass:async(s,t,p)=>{calls++;return authorized&&s===scope&&t==='session'&&p===program?Buffer.from('synthetic'):null;}}
 },{NODE_ENV:'test'});
 assert.equal((await api.POST(request({scope,programId:program}))).status,404); assert.equal(calls,0);
 enabled=true; assert.equal((await api.POST(request({scope,programId:program},'https://other.test'))).status,403);
 assert.equal((await api.POST(request({scope,programId:program,extra:'forged'}))).status,400);
 authorized=false; assert.equal((await api.POST(request({scope,programId:program}))).status,403); authorized=true;
 const response=await api.POST(request({scope,programId:program}));assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'application/vnd.apple.pkpass');assert.match(response.headers.get('cache-control'),/no-store/);
});

test('authorized service reuses the stored association and protected reference',async()=>{
 const env={OKADO_LOYALTY_APPLE_WALLET_ENABLED:'false',OKADO_LOYALTY_CHECKOUT_ENABLED:'true',APPLE_WALLET_BADGE_SVG_BASE64:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>').toString('base64')};
 const keys={activeVersion:'v1',getKey:()=>Buffer.alloc(32,7)}, calls=[], outputs=[]; let material=null, allowed=true, owned=true;
 const db={rpc:async(name,args)=>{calls.push(name);if(name==='apple_wallet_programs_1076') return {data:allowed?[{programId:program,merchantId:'site',name:'Commerce',logoUrl:'owned'}]:null,error:null};
  if(name==='apple_wallet_material_1076'){material ||= {cardId:'00000000-0000-4000-8000-000000000004',referenceDigest:args.p_digest,keyVersion:args.p_version,ciphertext:args.p_ciphertext};return {data:material,error:null};}
  if(name==='wallet_read_1076') return {data:allowed?{commerce:'Commerce',stamps:1,threshold:3,reward:'Café',conditions:'',availableRewards:0}:null,error:null};throw Error('unexpected');}};
 const service=load('./apple-wallet-service.ts',{'server-only':{},'@/lib/supabase':{getSupabaseAdmin:()=>db},'@/lib/loyalty-identity-server':{loyaltyEnabled:()=>true,readLoyaltySession:async()=>allowed?{workspace_id:'w'}:null},
  '@/lib/loyalty-identity-crypto':{digestLoyaltySessionToken:()=> 'a'.repeat(64)},'@/lib/merchant-image-storage':{getMerchantPosterLogoDataUrl:async()=>`data:image/png;base64,${Buffer.from('logo').toString('base64')}`,isOwnedMerchantImageUrl:()=>owned},
  '@/lib/apple-wallet-pass-server':{applePassConfiguration:()=>({}),createAppleWalletPass:async input=>{outputs.push(input);return Buffer.from('pkpass');}},
  '@/lib/apple-wallet-reference':{appleReferenceKeyring:()=>keys,prepareAppleReference,recoverAppleReference},
  '@/lib/apple-wallet-update-server':{appleUpdateConfiguration:()=>({}),appleUpdateForCard:async()=>({webServiceURL:'https://synthetic.test',authenticationToken:'synthetic'})}},env);
 assert.equal(service.appleWalletConfigured(),false); assert.equal((await service.appleWalletOptions(scope,'session')).length,0); assert.equal(calls.length,0);
 env.OKADO_LOYALTY_APPLE_WALLET_ENABLED='true'; assert.equal(service.appleWalletConfigured(),true);
 const badge=env.APPLE_WALLET_BADGE_SVG_BASE64; env.APPLE_WALLET_BADGE_SVG_BASE64=Buffer.from('<svg><script>alert(1)</script></svg>').toString('base64');
 assert.equal(service.appleWalletConfigured(),false); env.APPLE_WALLET_BADGE_SVG_BASE64=badge;
 assert.ok(await service.issueAppleWalletPass(scope,'session',program)); assert.ok(await service.issueAppleWalletPass(scope,'session',program));
 assert.equal(outputs[0].association.id,outputs[1].association.id);assert.equal(outputs[0].reference,outputs[1].reference);
 owned=false;assert.equal(await service.issueAppleWalletPass(scope,'session',program),null);owned=true;
 allowed=false;assert.equal(await service.issueAppleWalletPass(scope,'session',program),null);
});
