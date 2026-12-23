import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import ts from 'typescript';
const require=createRequire(import.meta.url);
test('la configuration Google est fermée par défaut sans bloquer le worker Apple',async()=>{
 let provider='apple',calls=[];const env={OKADO_LOYALTY_GOOGLE_WALLET_ENABLED:'false',GOOGLE_WALLET_ISSUER_ID:'123'};
 const fakeApple={synchronize:async()=>{},deactivate:async()=>{}};
 const deps={'server-only':{},'@/lib/supabase':{getSupabaseAdmin:()=>({rpc:async(name,args)=>{calls.push([name,args]);return {data:null,error:null};}})},'@/lib/merchant-image-storage':{isOwnedMerchantImageUrl:()=>true},'@/lib/google-wallet-checkout-server':{googleWalletCheckoutConfiguration:()=>({keyring:{},policy:{}})},'@/lib/google-wallet-auth-server':{googleWalletAuth:()=>({})},'@/lib/google-wallet-adapter':{createGoogleWalletClient:()=>({})},'@/lib/google-wallet-sync':{googleWalletSyncTransport:()=>({synchronize:async()=>{},deactivate:async()=>{}})},'@/lib/wallet-sync-server':{walletSyncStore:()=>({})},'@/lib/wallet-sync-worker':{processWalletSync:async(_store,transports)=>{await transports[provider].synchronize('x','1',{});return 'completed';}}};
 const mod={exports:{}},code=ts.transpileModule(readFileSync(new URL('./google-wallet-sync-server.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(code,{module:mod,exports:mod.exports,process:{env},require:name=>deps[name]??require(name)});
 assert.equal(await mod.exports.processWalletSyncWithGoogle(fakeApple),'completed');provider='google';await assert.rejects(()=>mod.exports.processWalletSyncWithGoogle(fakeApple));
 await assert.rejects(()=>mod.exports.enqueueWalletReconciliationPage(null,10));env.OKADO_LOYALTY_GOOGLE_WALLET_ENABLED='true';
 assert.equal(await mod.exports.processWalletSyncWithGoogle(fakeApple),'completed'); assert.equal(await mod.exports.enqueueWalletReconciliationPage(null,10),null);
 assert.equal(calls[0][0],'wallet_sync_reconcile_1076');await assert.rejects(()=>mod.exports.enqueueWalletReconciliationPage(null,201));
});
