import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import ts from 'typescript';
import * as auth from './apple-wallet-service-auth.ts';
import * as device from './apple-wallet-device.ts';
import * as refs from './apple-wallet-reference.ts';
const require=createRequire(import.meta.url);
function load(path,deps,env) {const mod={exports:{}};const code=ts.transpileModule(readFileSync(new URL(path,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;vm.runInNewContext(code,{module:mod,exports:mod.exports,process:{env},Buffer,Response,Request,URL,Headers,Date,require:name=>deps[name]??require(name)});return mod.exports;}

test('service registers securely and signs current projection with stable serial and QR',async()=>{
 const card='00000000-0000-4000-8000-000000000004',scope='00000000-0000-4000-8000-000000000001',program='00000000-0000-4000-8000-000000000003';
 const key=n=>Buffer.alloc(32,n).toString('base64url');
 const env={OKADO_LOYALTY_APPLE_WALLET_UPDATES_ENABLED:'true',APPLE_WALLET_WEB_SERVICE_URL:'https://synthetic.test/api/apple-wallet',APPLE_WALLET_SERVICE_ACTIVE_KEY_VERSION:'v1',APPLE_WALLET_SERVICE_KEYS_JSON:JSON.stringify({v1:key(1)}),APPLE_WALLET_REFERENCE_ACTIVE_KEY_VERSION:'v1',APPLE_WALLET_REFERENCE_KEYS_JSON:JSON.stringify({v1:key(2)}),APPLE_WALLET_DEVICE_KEY:key(3),APPLE_WALLET_PUSH_ACTIVE_KEY_VERSION:'v1',APPLE_WALLET_PUSH_KEYS_JSON:JSON.stringify({v1:key(4)})};
 const scoped={workspaceId:'w',scopeId:scope,programId:program}, envelope=refs.prepareAppleReference(scoped,refs.appleReferenceKeyring(env));
 const row={...scoped,cardId:card,referenceDigest:envelope.referenceDigest,referenceKeyVersion:envelope.keyVersion,referenceCiphertext:envelope.ciphertext,serviceKeyVersion:'v1',revision:'2',updatedAt:'2026-01-01T00:00:00.500Z',projection:{stamps:2,threshold:5,availableRewards:1},merchantId:'site',name:'Commerce',logoUrl:'owned'};
 let active=true,registered=false,stamp=2; const calls=[],signed=[];
 const db={rpc:async(name,args)=>{calls.push([name,args]);if(name==='apple_wallet_service_read_1076') return {data:active?{...row,projection:{...row.projection,stamps:stamp}}:null,error:null};
  if(name==='apple_wallet_service_ensure_1076') return {data:'v1',error:null};
  if(name==='apple_wallet_registration_1076'){if(args.p_delete){registered=false;return {data:1,error:null};}const status=registered?1:2;registered=true;return {data:status,error:null};}
  if(name==='apple_wallet_changed_1076')return {data:registered?{serialNumbers:[card],lastUpdated:'2'}:null,error:null}; throw Error('unexpected');}};
 const service=load('./apple-wallet-update-server.ts',{'server-only':{},'@/lib/supabase':{getSupabaseAdmin:()=>db},'@/lib/apple-wallet-pass-server':{applePassConfiguration:()=>({passTypeIdentifier:'pass.synthetic'}),createAppleWalletPass:async value=>{signed.push(value);return Buffer.from('pkpass');}},'@/lib/apple-wallet-service-auth':auth,'@/lib/apple-wallet-reference':refs,'@/lib/apple-wallet-device':device,'@/lib/merchant-image-storage':{isOwnedMerchantImageUrl:()=>true,getMerchantPosterLogoDataUrl:async()=>`data:image/png;base64,${Buffer.from('logo').toString('base64')}`}},env);
 const update=await service.appleUpdateForCard(card), token=`ApplePass ${update.authenticationToken}`, dev='synthetic-device-secret', push='synthetic-push-token';
 assert.equal(await service.appleRegistration('pass.synthetic',card,dev,token,push),201);
 assert.equal(await service.appleRegistration('pass.synthetic',card,dev,token,push),200);
 const reg=calls.find(([name])=>name==='apple_wallet_registration_1076')[1];
 assert.notEqual(reg.p_device,dev); assert.ok(!reg.p_ciphertext.includes(push));
  assert.equal(device.decryptApplePushToken(card,reg.p_device,{keyVersion:reg.p_version,ciphertext:reg.p_ciphertext},env),push);
  assert.throws(()=>device.decryptApplePushToken('00000000-0000-4000-8000-000000000005',reg.p_device,{keyVersion:reg.p_version,ciphertext:reg.p_ciphertext},env),/unavailable/);
 assert.equal(await service.appleRegistration('pass.other',card,dev,token,push),401);
 assert.equal(await service.appleRegistration('pass.synthetic',card,dev,'ApplePass invalid',push),401);
 assert.equal((await service.appleChanged('pass.synthetic',dev,null)).serialNumbers[0],card);
 const first=await service.appleUpdatedPass('pass.synthetic',card,token,null); assert.equal(first.status,200);assert.equal(signed[0].projection.card.stamps,2);
 stamp=3; const second=await service.appleUpdatedPass('pass.synthetic',card,token,null);assert.equal(second.status,200);
 assert.equal(signed[0].association.id,signed[1].association.id);assert.equal(signed[0].reference,signed[1].reference);assert.equal(signed[0].update.authenticationToken,signed[1].update.authenticationToken);
 assert.equal((await service.appleUpdatedPass('pass.synthetic',card,token,'Thu, 01 Jan 2026 00:00:01 GMT')).status,304);
 assert.equal(await service.appleRegistration('pass.synthetic',card,dev,token,null),200);
 assert.equal(await service.appleChanged('pass.synthetic',dev,null),null);
 active=false;assert.equal((await service.appleUpdatedPass('pass.synthetic',card,token,null)).status,401);assert.equal(await service.appleRegistration('pass.synthetic',card,dev,token,push),401);
 assert.equal(await service.appleRegistration('pass.synthetic',card,dev,token,null),200);
});

test('Apple routes fail closed and return only protocol response data',async()=>{
 const env={OKADO_LOYALTY_APPLE_WALLET_UPDATES_ENABLED:'false'}, headers={authorization:'ApplePass synthetic-secret'};
 const deps={'@/lib/apple-wallet-update-server':{appleRegistration:async(...a)=>a[3]===headers.authorization?201:401,appleChanged:async()=>({serialNumbers:['card'],lastUpdated:'1'}),appleUpdatedPass:async()=>({status:200,pass:Buffer.from('signed'),modified:new Date('2026-01-01T00:00:00Z')})},'@/lib/loyalty-request':{readLoyaltyJson:r=>r.json()}};
 const register=load('../app/api/apple-wallet/v1/devices/[device]/registrations/[passType]/[serial]/route.ts',deps,env), list=load('../app/api/apple-wallet/v1/devices/[device]/registrations/[passType]/route.ts',deps,env), pass=load('../app/api/apple-wallet/v1/passes/[passType]/[serial]/route.ts',deps,env);
 const params=Promise.resolve({device:'device-secret',passType:'pass.synthetic',serial:'card'}), request=new Request('https://synthetic.test/',{method:'POST',headers,body:JSON.stringify({pushToken:'synthetic'})});
 assert.equal((await register.POST(request,{params})).status,404);env.OKADO_LOYALTY_APPLE_WALLET_UPDATES_ENABLED='true';
 assert.equal((await register.POST(new Request(request),{params})).status,201);
 const listResponse=await list.GET(new Request('https://synthetic.test/'),{params});assert.equal(listResponse.status,200);assert.doesNotMatch(await listResponse.text(),/secret/);
 const passResponse=await pass.GET(new Request('https://synthetic.test/',{headers}),{params});assert.equal(passResponse.status,200);assert.equal(passResponse.headers.get('content-type'),'application/vnd.apple.pkpass');assert.match(passResponse.headers.get('cache-control'),/no-store/);
 const log=load('../app/api/apple-wallet/v1/log/route.ts',deps,env);
 const logResponse=await log.POST(new Request('https://synthetic.test/',{method:'POST',body:JSON.stringify({logs:['secret']})})); assert.equal(logResponse.status,200);assert.equal(await logResponse.text(),'');
});
