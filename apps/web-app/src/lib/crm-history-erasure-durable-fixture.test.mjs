import assert from 'node:assert/strict';
import { mkdtemp, open, readFile, unlink, rmdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { calculateErasureHead, loadErasureGuard, historyReplayDisposition, recordErasure, restoredContactDisposition } from './crm-history-erasure-guard.mjs';

// Test-only adapter: two local fixture files, one writer, no personal data.
// It is not a production journal or proof of independence from backups.
function fixtureStores(journalPath, watermarkPath) {
  return {
    journalStore:{
      async read() {
        const content = await readFile(journalPath,'utf8');
        const entries = content ? content.trimEnd().split('\n').map(line => JSON.parse(line)) : [];
        return {revision:entries.length,entries};
      },
      async appendDurably(entry,expected) {
        const current = await this.read();
        if (current.revision !== expected) throw Error('fixture conflict');
        const file = await open(journalPath,'a');
        try { await file.writeFile(`${JSON.stringify(entry)}\n`); await file.sync(); } finally { await file.close(); }
      },
    },
    watermarkStore:{
      async read() {
        const text = await readFile(watermarkPath,'utf8');
        try { return JSON.parse(text); } catch { return null; }
      },
      async advanceDurably(next,expected) {
        const before = await this.read();
        if (!before || before.revision !== expected.revision || before.tag !== expected.tag) throw Error('fixture conflict');
        const file = await open(watermarkPath,'r+');
        try { await file.truncate(0); await file.writeFile(`${JSON.stringify(next)}\n`); await file.sync(); } finally { await file.close(); }
      },
    },
  };
}

test('fixture journal survives reopening independently of an older projection snapshot', async () => {
  const dir = await mkdtemp(join(tmpdir(),'okado-erasure-fixture-'));
  const journalPath = join(dir,'fixture-journal.ndjson');
  const watermarkPath = join(dir,'fixture-watermark.txt');
  try {
    await writeFile(journalPath,'',{flag:'wx',mode:0o600});
    const integrityKey = new Uint8Array(32).fill(7);
    const initialHead = calculateErasureHead({journal:{revision:0,entries:[]},integrityKey});
    await writeFile(watermarkPath,`${JSON.stringify(initialHead)}\n`,{flag:'wx',mode:0o600});
    const target = {workspaceId:'fixture-workspace',scopeId:'fixture-scope',sourceToken:'fixture-source',identityToken:'fixture-identity'};
    const beforeErasureProjection = {...target};
    await recordErasure({...fixtureStores(journalPath,watermarkPath),integrityKey,...target});
    // Reopen both files as an independent lifecycle, then screen the older snapshot.
    const reopened = fixtureStores(journalPath,watermarkPath);
    const guard = loadErasureGuard({journal:await reopened.journalStore.read(),protectedHead:await reopened.watermarkStore.read(),integrityKey});
    assert.equal(restoredContactDisposition({...beforeErasureProjection,guard}),'hold_erased');
    assert.equal(historyReplayDisposition({...target,sourceState:'active',guard}),'hold_erased');
    // A stale journal cannot be paired with the newer independent watermark.
    assert.equal(loadErasureGuard({journal:{revision:0,entries:[]},protectedHead:await reopened.watermarkStore.read(),integrityKey}),null);
  } finally {
    await unlink(journalPath).catch(() => undefined);
    await unlink(watermarkPath).catch(() => undefined);
    await rmdir(dir);
  }
});
