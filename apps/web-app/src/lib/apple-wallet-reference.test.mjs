import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { appleReferenceKeyring, prepareAppleReference, recoverAppleReference } from './apple-wallet-reference.ts';

test('Apple references remain scoped, encrypted and recoverable across key rotation',()=>{
 const scope={workspaceId:'workspace-a',scopeId:'scope-a',programId:'program-a'};
 const keys={activeVersion:'v1',getKey:v=>v==='v1'?Buffer.alloc(32,1):v==='v2'?Buffer.alloc(32,2):undefined};
 const envelope=prepareAppleReference(scope,keys); const reference=recoverAppleReference(scope,envelope,keys);
 assert.match(reference,/^[A-Za-z0-9_-]{43}$/); assert.equal(createHash('sha256').update(reference).digest('hex'),envelope.referenceDigest);
 assert(!envelope.ciphertext.includes(reference));
 assert.equal(recoverAppleReference(scope,envelope,{...keys,activeVersion:'v2'}),reference);
 assert.throws(()=>recoverAppleReference({...scope,workspaceId:'workspace-b'},envelope,keys),/unavailable/);
 assert.throws(()=>recoverAppleReference({...scope,programId:'other'},envelope,keys),/unavailable/);
 assert.throws(()=>recoverAppleReference(scope,{...envelope,keyVersion:'v2'},keys),/unavailable/);
 assert.throws(()=>recoverAppleReference(scope,{...envelope,ciphertext:envelope.ciphertext.slice(0,-2)+'AA'},keys),/unavailable/);
 assert.throws(()=>prepareAppleReference(scope,{activeVersion:'missing',getKey:()=>undefined}),/unavailable/);
});
test('keyring rejects missing or malformed configuration',()=>{
 assert.throws(()=>appleReferenceKeyring({}),/unavailable/);
 const encoded=Buffer.alloc(32,7).toString('base64url');
 const keys=appleReferenceKeyring({APPLE_WALLET_REFERENCE_ACTIVE_KEY_VERSION:'v1',APPLE_WALLET_REFERENCE_KEYS_JSON:JSON.stringify({v1:encoded})});
 assert.equal(keys.getKey('v1').length,32); assert.equal(keys.getKey('missing'),undefined);
 assert.throws(()=>appleReferenceKeyring({APPLE_WALLET_REFERENCE_ACTIVE_KEY_VERSION:'v1',APPLE_WALLET_REFERENCE_KEYS_JSON:'{"v1":"bad"}'}),/unavailable/);
});
