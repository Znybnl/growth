import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import ts from 'typescript';
import * as device from './apple-wallet-device.ts';
import * as adapter from './apple-wallet-sync.ts';
import {processWalletSync} from './wallet-sync-worker.ts';
const require=createRequire(import.meta.url);

test('real Apple adapter reads protected recipients and fences stale invalidation',async()=>{
 const card='00000000-0000-4000-8000-000000000004',digest='a'.repeat(64),token='b'.repeat(64);
 const env={APPLE_WALLET_PUSH_ACTIVE_KEY_VERSION:'v1',APPLE_WALLET_PUSH_KEYS_JSON:JSON.stringify({v1:Buffer.alloc(32,7).toString('base64url')})};
 const material=device.encryptApplePushToken(card,digest,token,env),calls=[];
 const db={rpc:async(name,args)=>{calls.push([name,args]);if(name==='apple_wallet_push_targets_1076')return {data:[{deviceDigest:digest,...material}],error:null};return {data:false,error:null};}};
 const deps={'server-only':{},'@/lib/supabase':{getSupabaseAdmin:()=>db},'@/lib/apple-wallet-device':device,'@/lib/apple-wallet-sync':adapter,'@/lib/apple-wallet-apns-server':{configuredAppleApnsTransport:()=>{throw Error('must inject test transport');}}};
 const mod={exports:{}},code=ts.transpileModule(readFileSync(new URL('./apple-wallet-sync-server.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(code,{module:mod,exports:mod.exports,process:{env},Buffer,require:name=>deps[name]??require(name)});
 const provider=mod.exports.appleWalletProvider({send:async value=>{assert.equal(value,token);return 'invalid-token';}});
 const claim={cardId:card,leaseId:'lease',version:'1',provider:'apple',revoked:false,projection:{}};
 assert.equal(await processWalletSync({claim:async()=>claim,finish:async(c,success)=>success},{apple:provider,google:provider}),'completed');
 assert.equal(calls[0][0],'apple_wallet_push_targets_1076');assert.equal(calls[1][0],'apple_wallet_push_remove_1076');
 assert.equal(calls[1][1].p_ciphertext,material.ciphertext);assert.equal(calls[1][1].p_device,digest);
});
