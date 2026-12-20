import assert from 'node:assert/strict';
import test from 'node:test';
import { createSyntheticReplay } from './crm-history-replay-fixture.mjs';

const associations = [{workspaceId:'w',scopeId:'s',locationId:'site',validFrom:'2020-01-01T00:00:00Z',validUntil:null,verified:true}];
const fact = (id,email) => ({id,workspaceId:'w',locationId:'site',occurredAt:'2026-01-01T00:00:00Z',email,deleted:false,archived:false,test:false,game:{status:'redeemed',prize:'prize'}});
const facts = [fact('a','a@example.test'),fact('b','b@example.test'),fact('c','c@example.test')];
const fixture = {facts,associations,eligibleSourceIds:['a','b','c']};

test('interruption and retries create one link per source without changing game facts', async () => {
  const original = structuredClone(facts);
  const replay = createSyntheticReplay();
  assert.deepEqual((await replay.replay({...fixture,failAfter:1})).report,{total:3,inserted:1,replayed:0,linked:1,inconsistent:0,interrupted:true,reasons:{}});
  const restarted = createSyntheticReplay(replay.fixtureCheckpoint());
  assert.deepEqual((await restarted.replay(fixture)).report,{total:3,inserted:2,replayed:1,linked:3,inconsistent:0,interrupted:false,reasons:{}});
  assert.equal((await restarted.replay(fixture)).report.inserted,0);
  assert.deepEqual(facts,original);
});

test('missing deletion evidence or duplicate/case collision never creates links', async () => {
  const replay = createSyntheticReplay();
  const r = (await replay.replay({facts:[fact('x','x@example.test'),fact('y','X@example.test'),fact('z','z@example.test')],associations,eligibleSourceIds:[]})).report;
  assert.equal(r.linked,0);
  assert.deepEqual(r.reasons,{potential_case_duplicate:2,unproven_suppression_state:1});
});

test('changed or missing source is reported as inconsistency, never silently rewritten', async () => {
  const replay = createSyntheticReplay();
  await replay.replay(fixture);
  const changed = [fact('a','other@example.test'),facts[1]];
  const report = (await replay.replay({facts:changed,associations,eligibleSourceIds:['a','b']})).report;
  assert.equal(report.inconsistent,2);
  assert.equal(report.inserted,0);
  assert.equal(report.linked,3);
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
