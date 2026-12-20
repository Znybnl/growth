import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateErasureHead, loadErasureGuard, historyReplayDisposition, restoredContactDisposition, recordErasure } from './crm-history-erasure-guard.mjs';

const integrityKey = new Uint8Array(32).fill(7);
const initialHead = calculateErasureHead({journal:{revision:0,entries:[]},integrityKey});

// Separate fixture stores stand in for independently durable systems; this does
// not prove durability, isolation or concurrency of any production provider.
function stores() {
  let entries = [];
  let head = structuredClone(initialHead);
  return {
    integrityKey,
    journalStore:{read:async () => ({revision:entries.length,entries:structuredClone(entries)}),appendDurably:async (row,expected) => { if (entries.length !== expected) throw Error('conflict'); entries.push(structuredClone(row)); }},
    watermarkStore:{read:async () => structuredClone(head),advanceDurably:async (next,expected) => {if (head.revision !== expected.revision || head.tag !== expected.tag) throw Error('conflict'); head=structuredClone(next);}},
    state:() => ({entries:structuredClone(entries),head:structuredClone(head)}),
  };
}
const target = {workspaceId:'workspace-a',scopeId:'scope-a',sourceToken:'source-a',identityToken:'identity-a'};
const guardFor = s => loadErasureGuard({journal:{revision:s.entries.length,entries:s.entries},protectedHead:s.head,integrityKey});

test('active source only, no consent inferred and fail closed without journal', () => {
  assert.equal(historyReplayDisposition({...target,sourceState:'active',guard:null}),'hold_journal_unavailable');
  assert.equal(historyReplayDisposition({...target,sourceState:'active',guard:{revision:0,entries:[]}}),'hold_journal_unavailable');
  const guard = loadErasureGuard({journal:{revision:0,entries:[]},protectedHead:initialHead,integrityKey});
  for (const sourceState of ['deleted','archived','export','backup',null,undefined]) assert.equal(historyReplayDisposition({...target,sourceState,guard}),'hold_inactive_or_unknown_source');
  assert.equal(historyReplayDisposition({...target,sourceState:'active',guard}),'candidate_only');
  assert.equal(historyReplayDisposition({...target,identityToken:null,sourceState:'active',guard}),'hold_unproven_identity');
});

test('durable erasure blocks original source and same identity across new sources, not another scope', async () => {
  const s = stores();
  assert.equal(await recordErasure({...s,...target}),1);
  assert.equal(await recordErasure({...s,...target}),1);
  const guard = guardFor(s.state());
  assert.equal(historyReplayDisposition({...target,sourceState:'active',guard}),'hold_erased');
  assert.equal(historyReplayDisposition({...target,sourceToken:'new-source',sourceState:'active',guard}),'hold_erased');
  assert.equal(historyReplayDisposition({...target,scopeId:'scope-b',sourceState:'active',guard}),'candidate_only');
});

test('restoring an older projection cannot bypass an independently retained journal', async () => {
  const s = stores();
  const oldProjection = {sourceToken:'source-a',identityToken:'identity-a'};
  await recordErasure({...s,...target});
  const guardAfterRestore = guardFor(s.state());
  assert.equal(historyReplayDisposition({...target,...oldProjection,sourceState:'active',guard:guardAfterRestore}),'hold_erased');
  assert.equal(restoredContactDisposition({...target,...oldProjection,guard:guardAfterRestore}),'hold_erased');
  assert.equal(restoredContactDisposition({...target,scopeId:'scope-b',guard:guardAfterRestore}),'hold_source_revalidation');
  assert.equal(restoredContactDisposition({...target,guard:null}),'hold_journal_unavailable');
  assert.equal(loadErasureGuard({journal:{revision:0,entries:[]},protectedHead:s.state().head,integrityKey}),null);
  const tampered = s.state().entries;
  tampered[0].identityToken = 'different';
  assert.equal(loadErasureGuard({journal:{revision:1,entries:tampered},protectedHead:s.state().head,integrityKey}),null);
  assert.equal(loadErasureGuard({journal:{revision:1,entries:s.state().entries},protectedHead:s.state().head,integrityKey:new Uint8Array(32).fill(8)}),null);
});

test('concurrent erasures either serialize or fail closed without losing a record', async () => {
  const s = stores();
  const results = await Promise.allSettled([recordErasure({...s,...target}),recordErasure({...s,...target,sourceToken:'source-b',identityToken:'identity-b'})]);
  assert.ok(results.some(result => result.status === 'fulfilled'));
  const state = s.state();
  assert.ok(state.entries.length >= state.head.revision);
  if (state.entries.length !== state.head.revision) assert.equal(guardFor(state),null);
  else assert.ok(guardFor(state));
});

test('torn writes, unavailable protected watermark and corrupt journal fail closed', async () => {
  const s = stores();
  let erased = false;
  await assert.rejects(() => recordErasure({...s,...target,watermarkStore:{read:async()=>initialHead,advanceDurably:async()=>{throw Error('offline');}}}).then(() => {erased = true;}));
  assert.equal(erased,false);
  assert.equal(loadErasureGuard({journal:await s.journalStore.read(),protectedHead:initialHead,integrityKey}),null);
  assert.equal(loadErasureGuard({journal:{revision:0,entries:[]},protectedHead:null,integrityKey}),null);
  assert.equal(loadErasureGuard({journal:{revision:1,entries:[{revision:1,kind:'opposition'}]},protectedHead:initialHead,integrityKey}),null);
});

test('archiving, consent withdrawal and opposition are not represented as erasure or consent', () => {
  for (const kind of ['archived','consent_withdrawal','marketing_opposition']) {
    assert.equal(loadErasureGuard({journal:{revision:1,entries:[{revision:1,kind,...target}]},protectedHead:initialHead,integrityKey}),null);
  }
});
