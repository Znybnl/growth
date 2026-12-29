import assert from 'node:assert/strict';
import { mkdtemp, rm, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { calculateErasureHead } from './crm-history-erasure-guard.mjs';
import { historyTokenKeyId } from './crm-history-erasure-postgres.mjs';
import { createHistoryFileWitness } from './crm-history-file-witness.mjs';

test('independent witness reloads, rejects stale writers and fails closed on a missing entry', {
  skip: process.platform === 'win32' && 'Directory fsync requires a POSIX host',
}, async () => {
  const directory = await mkdtemp(join(tmpdir(), 'okado-crm-witness-'));
  const integrityKey = Buffer.alloc(32, 1);
  const tokenKeyId = historyTokenKeyId(Buffer.alloc(32, 2));
  const options = { directory, integrityKey, tokenKeyId };
  const makeHead = entries => ({
    ...calculateErasureHead({ journal: { revision: entries.length, entries }, integrityKey }), tokenKeyId,
  });
  const first = createHistoryFileWitness(options);
  const second = createHistoryFileWitness(options);
  const expectedHead = makeHead([]);
  const entry = {
    revision: 1, workspaceId: 'fixture', scopeId: '00000000-0000-4000-8000-000000000001',
    kind: 'erasure', sourceToken: 'a'.repeat(64), identityToken: 'b'.repeat(64),
  };
  try {
    await assert.rejects(first.readHead(), /unavailable/);
    await first.initializeEmpty(expectedHead);
    await assert.rejects(second.initializeEmpty(expectedHead), /refused/);
    const append = { entry, expectedHead, nextHead: makeHead([entry]) };
    const results = await Promise.allSettled([first.appendDurably(append), second.appendDurably(append)]);
    assert.equal(results.filter(result => result.status === 'fulfilled').length, 1);
    assert.deepEqual(await createHistoryFileWitness(options).read(), { revision: 1, entries: [entry] });
    await assert.rejects(createHistoryFileWitness({ ...options, tokenKeyId: 'f'.repeat(64) }).readHead(), /invalid/);
    await unlink(join(directory, '0000000000000000.json'));
    await assert.rejects(first.readHead(), /incomplete/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
