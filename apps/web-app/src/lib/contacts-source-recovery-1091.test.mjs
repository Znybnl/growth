import assert from 'node:assert/strict';
import test from 'node:test';
import { filterSyntheticHistoricalSources, syntheticSegmentState, syntheticSourceErased } from './fixtures/contacts-source-recovery-1091.mjs';

test('contrat synthétique #1106 : preuve expirée, absente ou non couverte ferme le segment', () => {
  const checkpoint = { generation: 'g1', revision: 3, receipt: 'r1' };
  const proof = { ...checkpoint, expiresAt: 200 };
  const state = extra => syntheticSegmentState({ checkpoint, proof, covered: true, now: 100, ...extra });
  assert.equal(state({}), 'ready');
  assert.equal(state({covered:false}), 'uncovered');
  assert.equal(state({proof:null}), 'unavailable');
  assert.equal(state({proof:{...proof, expiresAt:100}}), 'unavailable');
  assert.equal(state({proof:{...proof, revision:2}}), 'unavailable');
  assert.equal(state({proof:{...proof, generation:'old'}}), 'unavailable');
  assert.equal(state({proof:{...proof, receipt:'different'}}), 'unavailable');
});

test('effacement synthétique par source avant regroupement, sans propagation par adresse', () => {
  const erased = 'a'.repeat(64), live = 'b'.repeat(64);
  const rows = [
    { id:'source-effacee', sourceToken:erased, email:'fictif@example.test', first:'Ancien' },
    { id:'source-active', sourceToken:live, email:'fictif@example.test', first:'Actuel' },
    { id:'source-indeterminee', sourceToken:null, email:'autre@example.test', first:'Indéterminé' },
  ];
  const exclusions = new Set([erased]);
  assert.equal(syntheticSourceErased(null, exclusions), null);
  assert.equal(syntheticSourceErased(live, exclusions), false);
  const result = filterSyntheticHistoricalSources({rows, segmentState:'ready', exclusions});
  assert.deepEqual(result.rows.map(row => row.id), ['source-active']);
  assert.equal(result.rows.filter(row => row.first === 'Ancien').length, 0);
  assert.equal(result.rows.length, 1);
  assert.equal(result.incomplete, true);
  assert.deepEqual(filterSyntheticHistoricalSources({rows, segmentState:'unavailable', exclusions}), {rows:[], incomplete:true});
  assert.deepEqual(filterSyntheticHistoricalSources({rows, segmentState:'uncovered', exclusions}), {rows:[], incomplete:true});
});
