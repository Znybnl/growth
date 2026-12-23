import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import ts from 'typescript';
const require=createRequire(import.meta.url);
test('la configuration Google est fermée par défaut sans bloquer le worker Apple',async()=>{
 let calls=[];const env={OKADO_LOYALTY_GOOGLE_WALLET_ENABLED:'false',GOOGLE_WALLET_ISSUER_ID:'123'};
 const deps={'server-only':{},'@/lib/supabase':{getSupabaseAdmin:()=>({rpc:async(name,args)=>{calls.push([name,args]);return {data:null,error:null};}})},'@/lib/merchant-image-storage':{isOwnedMerchantImageUrl:()=>true},'@/lib/google-wallet-checkout-server':{googleWalletCheckoutConfiguration:()=>({keyring:{},policy:{}})},'@/lib/google-wallet-auth-server':{googleWalletAuth:()=>({})},'@/lib/google-wallet-adapter':{createGoogleWalletClient:()=>({})},'@/lib/google-wallet-sync':{googleWalletSyncTransport:()=>({synchronize:async()=>{},deactivate:async()=>{}})},'@/lib/wallet-sync-server':{walletSyncStore:()=>({})},'@/lib/wallet-sync-worker':{processWalletSync:async(_store,transports)=>{await transports[provider].synchronize('x','1',{});return 'completed';}}};
 const mod={exports:{}},code=ts.transpileModule(readFileSync(new URL('./google-wallet-sync-server.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(code,{module:mod,exports:mod.exports,process:{env},require:name=>deps[name]??require(name)});
 assert.equal(mod.exports.optionalGoogleWalletSyncTransport(),undefined);
 assert.throws(()=>mod.exports.googleWalletSyncServerTransport());assert.equal(calls.length,0);env.OKADO_LOYALTY_GOOGLE_WALLET_ENABLED='true';
 const lazy=mod.exports.optionalGoogleWalletSyncTransport();assert.ok(lazy);await lazy.synchronize('x','1',{});await lazy.deactivate('x','1');
 assert.equal(calls.length,0);
});
