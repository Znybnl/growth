import assert from 'node:assert/strict';
import test from 'node:test';
import {calculateErasureHead} from './crm-history-erasure-guard.mjs';
import {createSyntheticCoverage,fixtureSourceToken,fixtureTokenKeyId} from './fixtures/contacts-erasure-proof-1091.mjs';

test('synthetic reconciliation proof filters erased source without a current scope',()=>{
  const tokenKey=Buffer.alloc(32,2),integrityKey=Buffer.alloc(32,3),scopeId='00000000-0000-4000-8000-000000000001';
  const journal={revision:1,entries:[{revision:1,kind:'erasure',workspaceId:'wa',scopeId,
    sourceToken:fixtureSourceToken(tokenKey,'wa',scopeId,'source-a'),identityToken:'c'.repeat(64)}]};
  const protectedHead={...calculateErasureHead({journal,integrityKey}),tokenKeyId:fixtureTokenKeyId(tokenKey)};
  const coveredSegments=new Set([JSON.stringify(['wa','site-a'])]);
  const proof=createSyntheticCoverage({journal,protectedHead,integrityKey,tokenKey,coveredSegments});
  assert.equal(proof.state({workspaceId:'wa',locationId:'site-a',sourceId:'source-a'}),'erased');
  assert.equal(proof.state({workspaceId:'wa',locationId:'site-a',sourceId:'source-b'}),'candidate');
  assert.equal(proof.state({workspaceId:'wa',locationId:'site-b',sourceId:'source-a'}),'hold');
  assert.equal(proof.state({workspaceId:'wb',locationId:'site-a',sourceId:'source-a'}),'hold');
  assert.equal(createSyntheticCoverage({journal,protectedHead:{...protectedHead,revision:0},integrityKey,tokenKey,coveredSegments}),null);
  assert.equal(createSyntheticCoverage({journal,protectedHead,integrityKey,tokenKey:Buffer.alloc(32,4),coveredSegments}),null);
});
