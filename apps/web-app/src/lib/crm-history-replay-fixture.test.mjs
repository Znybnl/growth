import assert from 'node:assert/strict';
import test from 'node:test';
import { createSyntheticReplay } from './crm-history-replay-fixture.mjs';
import { calculateErasureHead, loadErasureGuard } from './crm-history-erasure-guard.mjs';

const associations = [{workspaceId:'w',scopeId:'s',locationId:'site',validFrom:'2020-01-01T00:00:00Z',validUntil:null,verified:true}];
const fact = (id,email) => ({id,workspaceId:'w',locationId:'site',occurredAt:'2026-01-01T00:00:00Z',email,deleted:false,archived:false,test:false,game:{status:'redeemed',prize:'prize'}});
const facts = [fact('a','a@example.test'),fact('b','b@example.test'),fact('c','c@example.test')];
const integrityKey = new Uint8Array(32).fill(7);
const emptyJournal = {revision:0,entries:[]};
const erasureGuard = loadErasureGuard({journal:emptyJournal,protectedHead:calculateErasureHead({journal:emptyJournal,integrityKey}),integrityKey});
const fixture = {facts,associations,erasureGuard};
function erasureStores() {
  let entries = [];
  let head = calculateErasureHead({journal:{revision:0,entries:[]},integrityKey});
  return {
    journalStore:{read:async()=>({revision:entries.length,entries:structuredClone(entries)}),appendDurably:async(row,expected)=>{if(entries.length!==expected)throw Error('conflict'); entries.push(structuredClone(row));}},
    watermarkStore:{read:async()=>structuredClone(head),advanceDurably:async(next,expected)=>{if(head.revision!==expected.revision || head.tag!==expected.tag)throw Error('conflict'); head=structuredClone(next);}},
  };
}

test('interruption and retries create one link per source without changing game facts', async () => {
  const original = structuredClone(facts);
  const replay = createSyntheticReplay();
  assert.deepEqual((await replay.replay({...fixture,failAfter:1})).report,{total:3,inserted:1,replayed:0,linked:1,inconsistent:0,erasedFromCheckpoint:0,interrupted:true,reasons:{}});
  const restarted = createSyntheticReplay(replay.fixtureCheckpoint());
  assert.deepEqual((await restarted.replay(fixture)).report,{total:3,inserted:2,replayed:1,linked:3,inconsistent:0,erasedFromCheckpoint:0,interrupted:false,reasons:{}});
  assert.equal((await restarted.replay(fixture)).report.inserted,0);
  assert.deepEqual(facts,original);
});

test('missing journal or duplicate/case collision never creates links', async () => {
  const replay = createSyntheticReplay();
  const r = (await replay.replay({facts:[fact('x','x@example.test'),fact('y','X@example.test'),fact('z','z@example.test')],associations,erasureGuard:null})).report;
  assert.equal(r.linked,0);
  assert.deepEqual(r.reasons,{hold_journal_unavailable:1,potential_case_duplicate:2});
});

test('deleted, archived and unknown-state sources never create a link', async () => {
  const replay = createSyntheticReplay();
  const inactive = [{...fact('gone','gone@example.test'),deleted:true},{...fact('archive','archive@example.test'),archived:true},{...fact('unknown','unknown@example.test'),deleted:undefined}];
  const report = (await replay.replay({facts:inactive,associations,erasureGuard})).report;
  assert.equal(report.linked,0);
  assert.deepEqual(report.reasons,{excluded_or_unknown_state:3});
});

test('changed or missing source is reported as inconsistency, never silently rewritten', async () => {
  const replay = createSyntheticReplay();
  await replay.replay(fixture);
  const changed = [fact('a','other@example.test'),facts[1]];
  const report = (await replay.replay({facts:changed,associations,erasureGuard})).report;
  assert.equal(report.inconsistent,2);
  assert.equal(report.inserted,0);
  assert.equal(report.linked,3);
});

test('erasure survives replay of an older fixture checkpoint and blocks related new sources', async () => {
  const replay = createSyntheticReplay();
  await replay.replay(fixture);
  const checkpointBeforeErasure = replay.fixtureCheckpoint();
  const journal = {revision:1,entries:[{revision:1,kind:'erasure',workspaceId:'w',scopeId:'s',sourceToken:'a',identityToken:'a@example.test'}]};
  const guard = loadErasureGuard({journal,protectedHead:calculateErasureHead({journal,integrityKey}),integrityKey});
  const restored = createSyntheticReplay(checkpointBeforeErasure);
  const report = (await restored.replay({...fixture,erasureGuard:guard})).report;
  assert.equal(report.reasons.hold_erased,1);
  assert.equal(report.inconsistent,0);
  assert.equal(report.erasedFromCheckpoint,1);
  assert.equal(report.linked,2);
  assert.equal(report.inserted,0);
  const otherSource = (await createSyntheticReplay().replay({facts:[fact('new','A@example.test')],associations,erasureGuard:guard})).report;
  assert.equal(otherSource.reasons.hold_erased,1);
  assert.equal(otherSource.linked,0);
});

test('erasure is journaled before deletion, survives interruption and prevents recreation', async () => {
  const replay = createSyntheticReplay();
  await replay.replay(fixture);
  const stores = erasureStores();
  await assert.rejects(() => replay.eraseFixture({sourceId:'a',...stores,integrityKey,interruptAfterJournal:true}),/Fixture interruption/);
  const journal = await stores.journalStore.read();
  const guard = loadErasureGuard({journal,protectedHead:await stores.watermarkStore.read(),integrityKey});
  assert.equal((await replay.replay({...fixture,erasureGuard:guard})).report.reasons.hold_erased,1);
  await replay.eraseFixture({sourceId:'a',...stores,integrityKey});
  const report = (await replay.replay({...fixture,erasureGuard:guard})).report;
  assert.equal(report.reasons.hold_erased,1);
  assert.equal(report.inserted,0);
  assert.equal(report.linked,2);
});

test('parallel synthetic retries serialize, do not duplicate, and expose aggregate output only', async () => {
  const replay = createSyntheticReplay();
  const reports = await Promise.all([replay.replay(fixture),replay.replay(fixture)]);
  assert.equal(reports.reduce((sum,r) => sum+r.report.inserted,0),3);
  assert.equal(reports[1].report.replayed,3);
  assert.doesNotMatch(JSON.stringify(reports),/example\.test|"a"|"b"|"c"/);
});

test('malformed or duplicate checkpoint keys fail closed', () => {
  assert.throws(() => createSyntheticReplay([['a',{}],['a',{}]]), /Invalid fixture checkpoint/);
  assert.throws(() => createSyntheticReplay([[null,{}]]), /Invalid fixture checkpoint/);
});
