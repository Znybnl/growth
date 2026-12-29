import assert from 'node:assert/strict';
import { mkdtemp, rename, rm, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { calculateErasureHead, loadErasureGuard } from './crm-history-erasure-guard.mjs';
import { historyTokenKeyId } from './crm-history-erasure-postgres.mjs';
import { createHistoryFileWitness } from './crm-history-file-witness.mjs';

if (process.env.OKADO_REQUIRE_POSIX_WITNESS === 'true' && process.platform === 'win32') {
  throw new Error('The Quality Gate must run the witness test on POSIX');
}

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
    await assert.rejects(second.appendDurably(append), /conflict/);
    assert.deepEqual(await createHistoryFileWitness(options).read(), { revision: 1, entries: [entry] });
    await assert.rejects(createHistoryFileWitness({ ...options, tokenKeyId: 'f'.repeat(64) }).readHead(), /invalid/);
    await assert.rejects(createHistoryFileWitness({ ...options, integrityKey: Buffer.alloc(32, 3) }).readHead(), /unreadable/);

    // A crash before publication can leave a temporary file. The durable
    // revision remains readable, and an authentic but older prefix is
    // accepted by the file adapter if its final revision disappears.
    await writeFile(join(directory, '.interrupted.pending'), '{');
    assert.deepEqual(await first.readHead(), append.nextHead);
    const latest = join(directory, '0000000000000001.json');
    const unpublished = join(directory, '.revision-1.pending');
    await rename(latest, unpublished);
    assert.deepEqual(await second.readHead(), expectedHead);
    assert.equal(loadErasureGuard({
      journal: await second.read(), protectedHead: append.nextHead, integrityKey,
    }), null);
    await rename(unpublished, latest);
    await unlink(join(directory, '0000000000000000.json'));
    await assert.rejects(first.readHead(), /incomplete/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
