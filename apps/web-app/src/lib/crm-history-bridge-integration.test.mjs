import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateErasureHead, loadErasureGuard } from './crm-history-erasure-guard.mjs';
import { deriveErasureTokens } from './crm-history-erasure-postgres.mjs';
import { eraseWithJournal, inspectHistoricalSource } from './crm-history-bridge-integration.mjs';

const tokenKey = new Uint8Array(32).fill(11);
const integrityKey = new Uint8Array(32).fill(22);
const scopeId = '00000000-0000-4000-8000-000000000001';
const sourceId = 'fixture-source';
const fact = {id:sourceId,workspaceId:'fixture-w',locationId:'fixture-site',email:'Alice@example.test',occurredAt:'2026-01-01T00:00:00Z',deleted:false,archived:false,test:false};
const associations = [{workspaceId:'fixture-w',scopeId,locationId:'fixture-site',validFrom:'2025-01-01T00:00:00Z',validUntil:null,verified:true}];
const empty = {revision:0,entries:[]};
const guard = loadErasureGuard({journal:empty,protectedHead:calculateErasureHead({journal:empty,integrityKey}),integrityKey});

test('active source inspection fails closed and never returns personal data or a positive consent', async () => {
  assert.deepEqual(await inspectHistoricalSource({reader:{read:async()=>null},sourceId,guard,tokenKey}),{state:'hold_inactive_or_missing'});
  const reader = {read:async()=>({fact,associations})};
  assert.deepEqual(await inspectHistoricalSource({reader,sourceId,guard:null,tokenKey}),{state:'hold_journal_unavailable'});
  assert.deepEqual(await inspectHistoricalSource({reader,sourceId,guard,tokenKey}),{state:'hold_collision_reconciliation'});
  const unknown = {read:async()=>({fact:{...fact,test:null},associations})};
  assert.deepEqual(await inspectHistoricalSource({reader:unknown,sourceId,guard,tokenKey}),{state:'hold_unverified_source'});
  await assert.rejects(() => inspectHistoricalSource({reader:{read:async()=>{throw Error('private@example.test');}},sourceId,guard,tokenKey}),error => error.message === 'Historical source unavailable');
});

test('an erasure is checked before any candidate is considered', async () => {
  const tokens = deriveErasureTokens({key:tokenKey,workspaceId:fact.workspaceId,scopeId,sourceId,email:fact.email});
  const journal = {revision:1,entries:[{revision:1,kind:'erasure',workspaceId:fact.workspaceId,scopeId,...tokens}]};
  const erased = loadErasureGuard({journal,protectedHead:calculateErasureHead({journal,integrityKey}),integrityKey});
  assert.deepEqual(await inspectHistoricalSource({reader:{read:async()=>({fact,associations})},sourceId,guard:erased,tokenKey}),{state:'hold_erased'});
});

test('journal and protected watermark commit before conditional erasure; failures do not delete', async () => {
  let entries = [];
  let head = calculateErasureHead({journal:empty,integrityKey});
  let calls = 0;
  const journalStore = {read:async()=>({revision:entries.length,entries:structuredClone(entries)}),appendDurably:async(row,expected)=>{assert.equal(entries.length,expected);entries.push(row);}};
  const watermarkStore = {read:async()=>structuredClone(head),advanceDurably:async(next,expected)=>{assert.deepEqual(head,expected);head=structuredClone(next);}};
  const targetReader = {read:async()=>({sourceId,workspaceId:fact.workspaceId,scopeId,email:fact.email,version:'v1'})};
  const deleteIfUnchanged = async args => {calls++;assert.equal(entries.length,1);assert.equal(head.revision,1);assert.equal(args.version,'v1');return true;};
  const input = {targetReader,deleteIfUnchanged,journalStore,watermarkStore,integrityKey,tokenKey,sourceId};
  await assert.rejects(() => eraseWithJournal({...input,watermarkStore:{read:async()=>head,advanceDurably:async()=>{throw Error('private data');}}}),/persistence failed/);
  assert.equal(calls,0);
  assert.equal(entries.length,1); // uncertain commit remains fail-closed
});

test('verified journal is retained when conditional deletion fails', async () => {
  let entries = [];
  let head = calculateErasureHead({journal:empty,integrityKey});
  const journalStore = {read:async()=>({revision:entries.length,entries:structuredClone(entries)}),appendDurably:async row=>{entries.push(row);}};
  const watermarkStore = {read:async()=>head,advanceDurably:async next=>{head=next;}};
  const targetReader = {read:async()=>({sourceId,workspaceId:fact.workspaceId,scopeId,email:fact.email,version:'v1'})};
  await assert.rejects(() => eraseWithJournal({targetReader,deleteIfUnchanged:async()=>false,journalStore,watermarkStore,integrityKey,tokenKey,sourceId}),/not confirmed/);
  assert.equal(entries.length,1);
  assert.equal(head.revision,1);
});

test('confirmed erasure runs only after journal and watermark and returns no identifier', async () => {
  let entries = [];
  let head = calculateErasureHead({journal:empty,integrityKey});
  const journalStore = {read:async()=>({revision:entries.length,entries:structuredClone(entries)}),appendDurably:async row=>{entries.push(row);}};
  const watermarkStore = {read:async()=>head,advanceDurably:async next=>{head=next;}};
  const targetReader = {read:async()=>({sourceId,workspaceId:fact.workspaceId,scopeId,email:fact.email,version:'v1'})};
  const result = await eraseWithJournal({targetReader,deleteIfUnchanged:async args=>{assert.equal(head.revision,1);assert.equal(entries.length,1);assert.equal(args.recordedRevision,1);return true;},journalStore,watermarkStore,integrityKey,tokenKey,sourceId});
  assert.deepEqual(result,{state:'erased'});
  assert.doesNotMatch(JSON.stringify(result),/fixture|example/);
});
