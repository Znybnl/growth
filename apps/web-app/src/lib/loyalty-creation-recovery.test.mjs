import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function load(file,deps={}) {
 const mod={exports:{}};
 const src=ts.transpileModule(readFileSync(new URL(file,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
 vm.runInNewContext(src,{module:mod,exports:mod.exports,JSON,Error,Array,Set,Number,require:name=>deps[name]});
 return mod.exports;
}
const recovery = load('./loyalty-creation-recovery.ts', { '@/lib/loyalty-program': load('./loyalty-program.ts') });
const requestA = '00000000-0000-4000-8000-000000000001';
const requestB = '00000000-0000-4000-8000-000000000002';
const programId = '00000000-0000-4000-8000-000000000003';
const coffee = { threshold: 3, reward: 'Café', conditions: '', locationIds: ['a'] };

function sessionStorage() {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
}

test('réponse perdue : une reprise conserve sa clé tandis qu’un autre site peut créer', () => {
  const storage = sessionStorage();
  const input = { ...coffee, locationIds: ['a', 'b'] };
  recovery.preparePendingCreation(storage, 'scope', 'a', input, () => requestA);
  assert.equal(recovery.readPendingCreation(storage, 'scope', 'b'), null);
  const other = recovery.preparePendingCreation(storage, 'scope', 'b', { ...coffee, reward: 'Thé', locationIds: ['b'] }, () => requestB);
  assert.equal(other.requestId, requestB);

  const resumed = recovery.preparePendingCreation(storage, 'scope', 'a', input, () => assert.fail('nouvelle clé interdite'));
  assert.equal(resumed.requestId, requestA);
  assert.throws(() => recovery.preparePendingCreation(storage, 'scope', 'a', { ...input, reward: 'Thé' }, () => requestA), /attend sa confirmation/);
  recovery.rememberCreatedProgram(storage, resumed, programId);
  assert.equal(recovery.readPendingCreation(storage, 'scope', 'a').programId, programId);
  recovery.clearConfirmedCreation(storage, 'scope', 'a', requestB);
  assert.ok(recovery.readPendingCreation(storage, 'scope', 'a'));
  recovery.clearConfirmedCreation(storage, 'scope', 'a', programId);
  assert.equal(recovery.readPendingCreation(storage, 'scope', 'a'), null);
  assert.equal(recovery.readPendingCreation(storage, 'scope', 'b').requestId, requestB);
  assert.equal(recovery.readPendingCreation(storage, 'other', 'a'), null);
});

test('stockage antérieur : les demandes existantes restent reprenables depuis les sites possibles', () => {
  const storage = sessionStorage();
  const key = 'okado:loyalty-create:1111:scope';
  storage.setItem(key, JSON.stringify({ requestId: requestA, input: coffee }));
  assert.equal(recovery.readPendingCreation(storage, 'scope', 'b'), null);
  const pending = recovery.preparePendingCreation(storage, 'scope', 'a', coffee, () => assert.fail('nouvelle clé interdite'));
  assert.equal(pending.requestId, requestA);
  assert.equal(pending.legacy, true);
  recovery.rememberCreatedProgram(storage, pending, programId);
  recovery.clearConfirmedCreation(storage, 'scope', 'a', programId);
  assert.equal(storage.getItem(key), null);

  storage.setItem(key, JSON.stringify({ requestId: requestA, input: { ...coffee, locationIds: ['a', 'b'] } }));
  assert.equal(recovery.readPendingCreation(storage, 'scope', 'b').legacy, true);
  assert.equal(recovery.readPendingCreation(storage, 'scope', 'c'), null);
});
