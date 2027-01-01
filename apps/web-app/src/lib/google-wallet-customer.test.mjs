import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import ts from 'typescript';
import * as keyring from './google-wallet-keyring.ts';
import * as adapter from './google-wallet-adapter.ts';
import * as rotating from './google-wallet-rotating.ts';
import * as bridge from './google-wallet-common-bridge.ts';
const require=createRequire(import.meta.url),scope='00000000-0000-4000-8000-000000000001',program='00000000-0000-4000-8000-000000000003';
function load(path,deps,env={}) {const mod={exports:{}};const code=ts.transpileModule(readFileSync(new URL(path,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;vm.runInNewContext(code,{module:mod,exports:mod.exports,process:{env},Buffer,Response,Request,URL,AbortSignal,console:deps.console??console,require:name=>deps[name]??require(name)});return mod.exports;}
test('route Google ferme par défaut, vérifie origine et session et ne met pas le lien en cache',async()=>{
 let enabled=false, authorized=true, issues=0;
 const api=load('../app/api/loyalty/google-wallet/route.ts',{'@/lib/loyalty-request':{readLoyaltyJson:r=>r.json()},'@/lib/loyalty-identity-service':{isLoyaltyScope:s=>s===scope},'@/lib/google-wallet-customer-service':{googleWalletConfigured:()=>enabled,issueGoogleWalletLink:async()=>{issues++;return authorized?'https://pay.google.com/gp/v/save/synthetic':null},googleWalletViewStatus:async()=>null}},{NODE_ENV:'test'});
 function req(origin='https://app.example.test',body={scope,programId:program}) {const r=new Request('https://app.example.test/api/loyalty/google-wallet',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});r.nextUrl=new URL(r.url);r.cookies={get:()=>({value:'session'})};return r;}
 assert.equal((await api.POST(req())).status,404); enabled=true; assert.equal((await api.POST(req('https://other.test'))).status,403);assert.equal((await api.POST(req(undefined,{scope,programId:program,extra:true}))).status,400);
 authorized=false; assert.equal((await api.POST(req())).status,403); authorized=true; const response=await api.POST(req());assert.equal(response.status,200);assert.match(response.headers.get('cache-control'),/no-store/);
 const before=issues; const status=await api.POST(req(undefined,{scope,programId:program,action:'status'}));assert.equal(status.status,200);assert.equal((await status.json()).status,'unknown');assert.equal(issues,before);
});
test('émission réutilise le matériel stocké et reprend les réponses fournisseur ambiguës',async()=>{
 let stored=null,allowed=true,failObject=true,exists=false,inserts=0,updates=0,failUpdate=false,revoked=false,hasUsers=false,revokeDuringCheck=false, logoAllowed=true, failPrograms=false; const calls=[], diagnostics=[];
 const env={OKADO_LOYALTY_GOOGLE_WALLET_ENABLED:'false',OKADO_LOYALTY_CHECKOUT_ENABLED:'true',OKADO_GOOGLE_WALLET_VALIDATOR_DATABASE_URL:'postgres://synthetic',GOOGLE_WALLET_ISSUER_ID:'123',GOOGLE_WALLET_ISSUER_EMAIL:'synthetic@example.test',GOOGLE_APPLICATION_CREDENTIALS:'synthetic',GOOGLE_WALLET_ORIGINS:'["https://example.test"]',GOOGLE_WALLET_BADGE_SVG_BASE64:'fixture'};
 const keys={activeVersion:'v1',getKey:()=>Buffer.alloc(32,7)}, projection={commerce:'Commerce',stamps:1,threshold:3,reward:'Café',conditions:'',availableRewards:0};
 const db={rpc:(name,args)=>{calls.push(name);if(name==='apple_wallet_programs_1076') {
  const query=Promise.resolve({data:allowed?[{programId:program,merchantId:'site',name:'Commerce',logoUrl:'https://example.test/logo'}]:null,error:failPrograms ? new Error('private database response') : null});
  return Object.assign(query,{abortSignal(signal){assert.ok(signal instanceof AbortSignal); return query;}});
 }
 if(name==='google_wallet_customer_material_1077'){stored ||= {cardId:'card',referenceDigest:args.p_digest,version:args.p_version,encryptedReference:args.p_reference,encryptedSecret:args.p_secret,projection};return Promise.resolve({data:allowed?stored:null,error:null});}
 if(name==='google_wallet_view_lookup')return {data:allowed&&!revoked&&stored?stored.referenceDigest:null,error:null};
 if(name==='wallet_read_1076') return {data:allowed&&!revoked?projection:null,error:null};throw Error('unexpected');}};
 const service=load('./google-wallet-customer-service.ts',{'server-only':{},'node:fs':{accessSync:()=>{},constants:{R_OK:4}},'@/lib/supabase':{getSupabaseAdmin:()=>db},'@/lib/loyalty-identity-server':{loyaltyEnabled:()=>true,readLoyaltySession:async()=>allowed?{workspace_id:'w'}:null},'@/lib/loyalty-identity-crypto':{digestLoyaltySessionToken:()=> 'a'.repeat(64)},'@/lib/merchant-image-storage':{isOwnedMerchantImageUrl:()=>logoAllowed},console:{warn:(_message,payload)=>diagnostics.push(payload.stage)},'@/lib/google-wallet-checkout-server':{googleWalletCheckoutConfiguration:()=>({keyring:keys,policy:{periodSeconds:30,maxAgeSeconds:30,futureSkewSeconds:3}})},'@/lib/google-wallet-keyring':keyring,'@/lib/google-wallet-auth-server':{googleWalletCredentialsAvailable:()=>!!env.GOOGLE_APPLICATION_CREDENTIALS,googleWalletAuth:()=>({accessToken:async()=> 'synthetic',sign:async()=> 'synthetic'})},'@/lib/google-wallet-view-status':{savedGoogleWalletObject:async()=>{if(revokeDuringCheck)revoked=true;return hasUsers;}},'@/lib/google-wallet-adapter':{...adapter,createGoogleWalletClient:()=>({classExists:async()=>({ok:true}),objectExists:async()=>exists?{ok:true}:{ok:false,status:404},insertObject:async()=>{inserts++;exists=true;if(failObject){failObject=false;return {ok:false,status:0,ambiguous:true};}return {ok:true};},updateObject:async()=>{updates++;return failUpdate?{ok:false,status:429,retryable:true}:{ok:true};}})},'@/lib/google-wallet-rotating':rotating,'@/lib/google-wallet-common-bridge':bridge},env);
 assert.equal(service.googleWalletConfigured(),false);assert.equal((await service.googleWalletOptions(scope,'session')).length,0);env.OKADO_LOYALTY_GOOGLE_WALLET_ENABLED='true';assert.equal(service.googleWalletConfigured(),true);
 assert.equal(service.googleWalletBadge(),'/google-wallet-ajouter-fr.svg');
 const offer=origin=>service.googleWalletCardOffer(scope,'session',origin);
 assert.equal((await offer('https://example.test')).status,'available');
 assert.equal((await offer('https://other.example.test')).status,'unavailable');
 await assert.rejects(()=>service.issueGoogleWalletLink(scope,'session',program,'https://other.example.test'));
 logoAllowed=false;
 delete env.OKADO_GOOGLE_WALLET_VALIDATOR_DATABASE_URL;
 assert.equal((await offer('https://example.test')).status,'hidden');
 logoAllowed=true;
 assert.equal((await offer('https://example.test')).status,'unavailable');
 env.OKADO_GOOGLE_WALLET_VALIDATOR_DATABASE_URL='postgres://synthetic';
 failPrograms=true;
 assert.equal((await offer('https://example.test')).status,'unavailable');
 failPrograms=false;
 assert.deepEqual(diagnostics,['origins','validator','program_lookup']);
 assert.equal(await service.googleWalletViewStatus(scope,'session',program),null);assert.equal(inserts,0);assert.ok(!calls.includes('google_wallet_customer_material_1077'));
 const first=await service.issueGoogleWalletLink(scope,'session',program), saved=stored.referenceDigest; assert.match(first,/^https:\/\/pay\.google\.com\/gp\/v\/save\//);assert.equal(inserts,1);
 assert.equal(await service.googleWalletViewStatus(scope,'session',program),null);hasUsers=true;const view=await service.googleWalletViewStatus(scope,'session',program);assert.equal(view.url,`https://pay.google.com/gp/v/object/123.${saved}`);assert.equal(inserts,1);
 revokeDuringCheck=true;assert.equal(await service.googleWalletViewStatus(scope,'session',program),null);revokeDuringCheck=false;revoked=false;assert.equal(inserts,1);
 assert.ok(await service.issueGoogleWalletLink(scope,'session',program));assert.equal(stored.referenceDigest,saved);assert.equal(inserts,1);assert.equal(updates,2);
 failUpdate=true;await assert.rejects(()=>service.issueGoogleWalletLink(scope,'session',program));failUpdate=false;
 revoked=true;assert.equal(await service.googleWalletViewStatus(scope,'session',program),null);assert.equal(await service.issueGoogleWalletLink(scope,'session',program),null);revoked=false;
 allowed=false;assert.equal(await service.issueGoogleWalletLink(scope,'session',program),null);assert.ok(calls.includes('wallet_read_1076'));
 delete env.GOOGLE_APPLICATION_CREDENTIALS; assert.equal(service.googleWalletConfigured(),false);
});
