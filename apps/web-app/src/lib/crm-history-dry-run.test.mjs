import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeHistoricalEmail, planHistoricalBridge } from './crm-history-dry-run.mjs';

const association = (scopeId, validFrom, validUntil = null) => ({ workspaceId:'wa', locationId:'site', scopeId, validFrom, validUntil, verified:true });
const fact = (id, email, occurredAt = '2026-02-01T00:00:00Z', extra = {}) => ({ id, email, occurredAt, workspaceId:'wa', locationId:'site', deleted:false, archived:false, test:false, ...extra });
const history = [association('old','2025-01-01T00:00:00Z','2026-01-01T00:00:00Z'),association('new','2026-01-01T00:00:00Z')];

test('normalization is conservative and never provider-specific', () => {
  assert.deepEqual(normalizeHistoricalEmail(' Alice+promo@EXAMPLE.COM '), {canonical:'Alice+promo@example.com',potential:'alice+promo@example.com'});
  assert.equal(normalizeHistoricalEmail('alice@example.com').canonical,'alice@example.com');
  for (const address of ['é@example.com','a@xn--d1acufc.xn--p1ai','a..b@example.com','a@-example.com','a@localhost','a@b@c.test','a@b.test\n']) assert.equal(normalizeHistoricalEmail(address),null);
});

test('fact time selects historical association with half-open intervals', () => {
  const result = planHistoricalBridge({ facts:[fact('old','one@example.test','2025-12-31T23:59:59Z'),fact('new','two@example.test','2026-01-01T00:00:00Z'),fact('bad','x@example.test','2026-02-31T00:00:00Z'),fact('gap','z@example.test','2024-01-01T00:00:00Z')],associations:history });
  assert.equal(result.actions.find(x => x.sourceId === 'old').scopeId,'old');
  assert.equal(result.actions.find(x => x.sourceId === 'new').scopeId,'new');
  assert.equal(result.actions.find(x => x.sourceId === 'bad').reason,'unknown_fact_date');
  assert.equal(result.actions.find(x => x.sourceId === 'gap').reason,'missing_scope');
});

test('microsecond boundaries cannot shift a fact into the next scope', () => {
  const links = [association('old','2025-01-01T00:00:00Z','2026-01-01T00:00:00.000500Z'),association('new','2026-01-01T00:00:00.000500Z')];
  const result = planHistoricalBridge({facts:[fact('before','a@example.test','2026-01-01T00:00:00.000499Z'),fact('at','b@example.test','2026-01-01T00:00:00.000500Z')],associations:links});
  assert.equal(result.actions.find(x => x.sourceId === 'before').scopeId,'old');
  assert.equal(result.actions.find(x => x.sourceId === 'at').scopeId,'new');
});

test('ambiguous and unverified association never creates a link', () => {
  assert.equal(planHistoricalBridge({facts:[fact('a','x@example.test')],associations:[history[1],association('other','2026-01-01T00:00:00Z')]}).actions[0].reason,'ambiguous_scope');
  assert.equal(planHistoricalBridge({facts:[fact('a','x@example.test')],associations:[{...history[1],verified:false}]}).actions[0].reason,'unverified_association');
  assert.equal(planHistoricalBridge({facts:[fact('a','x@example.test')],associations:[{...history[1],workspaceId:'wb'}]}).actions[0].reason,'unverified_association');
  assert.equal(planHistoricalBridge({facts:[fact('a','x@example.test')],associations:[{...history[1],validUntil:undefined}]}).actions[0].reason,'unverified_association');
});

test('same-scope duplicate and local-case variants are held; distinct scopes remain separate', () => {
  const same = planHistoricalBridge({ facts:[fact('a',' Alice@example.test '),fact('b','alice@EXAMPLE.test'),fact('c','z@example.test'),fact('d','z@example.test')],associations:history });
  assert.deepEqual(same.counts.reasons,{duplicate_address:2,potential_case_duplicate:2});
  const separate = planHistoricalBridge({ facts:[fact('a','a@example.test','2025-12-31T00:00:00Z'),fact('b','a@example.test')],associations:history });
  assert.equal(separate.counts.eligible,2);
});

test('identical addresses in different workspaces do not form a collision', () => {
  const second = {workspaceId:'wb',locationId:'site-b',scopeId:'other',validFrom:'2020-01-01T00:00:00Z',validUntil:null,verified:true};
  const result = planHistoricalBridge({facts:[fact('a','a@example.test'),fact('b','a@example.test',undefined,{workspaceId:'wb',locationId:'site-b'})],associations:[history[1],second]});
  assert.equal(result.counts.eligible,2);
  assert.equal(result.counts.held,0);
});

test('unknown deletion/test/archive state and repeated source identifiers are held', () => {
  const result = planHistoricalBridge({facts:[fact('x','x@example.test'),fact('x','different@example.test'),fact('z','z@example.test',undefined,{deleted:undefined}),fact('t','t@example.test',undefined,{test:true})],associations:history});
  assert.deepEqual(result.counts.reasons,{duplicate_source_id:2,excluded_or_unknown_state:2});
});

test('reordered inputs produce the same plan and aggregate contains no personal values', () => {
  const facts = [fact('x','private@example.test'),fact('y','PRIVATE@example.test'),fact('z','other@example.test')];
  const first = planHistoricalBridge({facts,associations:history});
  const second = planHistoricalBridge({facts:[...facts].reverse(),associations:[...history].reverse()});
  assert.deepEqual(first,second);
  assert.doesNotMatch(JSON.stringify(first.counts),/example\.test|"x"|"y"/);
});

test('planning does not mutate game facts or infer consent', () => {
  const facts = [{...fact('game','x@example.test'), marketingConsent:true, game:{status:'redeemed',prizeId:'prize',redemption:'code'}}];
  const original = structuredClone(facts);
  const result = planHistoricalBridge({facts,associations:history});
  assert.deepEqual(facts,original);
  assert.equal(result.counts.eligible,1);
  assert.equal('marketingConsent' in result.actions[0],false);
  assert.equal('game' in result.actions[0],false);
});
