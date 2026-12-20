import { timingSafeEqual } from 'node:crypto';
import { calculateErasureHead, loadErasureGuard } from './crm-history-erasure-guard.mjs';

const sameTag = (a,b) => typeof a === 'string' && typeof b === 'string' && /^[0-9a-f]{64}$/.test(a) && /^[0-9a-f]{64}$/.test(b) && timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'));
const safeRead = async store => { try { return await store.read(); } catch { throw new Error('Erasure journal read failed'); } };

// Archive must be durable outside the database restore boundary and implement
// atomic compare-and-append. This function provisions no service or credentials.
export function createReplicatedErasureJournal({primary,archive,integrityKey}) {
  return {
    async read() {
      const [a,b] = await Promise.all([safeRead(primary),safeRead(archive)]);
      const first = calculateErasureHead({journal:a,integrityKey});
      const second = calculateErasureHead({journal:b,integrityKey});
      if (!first || !second || first.revision !== second.revision || !sameTag(first.tag,second.tag)) throw new Error('Erasure journal replicas inconsistent');
      return a;
    },
    async appendDurably(entry,expected) {
      const current = await this.read();
      if (current.revision !== expected || entry?.revision !== expected + 1) throw new Error('Erasure journal revision conflict');
      // An interrupted second write leaves replicas unequal and the gate closed.
      try { await archive.appendDurably(entry,expected); await primary.appendDurably(entry,expected); }
      catch { throw new Error('Erasure journal replica write failed'); }
    },
  };
}

// Only called during an explicitly authorized recovery. Never restores contacts
// or leads: it brings the erased-subject journal up to its protected head.
export async function reconcileRestoredErasureJournal({primary,archive,protectedHead,integrityKey}) {
  const source = await safeRead(archive);
  if (!loadErasureGuard({journal:source,protectedHead,integrityKey})) throw new Error('Protected erasure archive unavailable or invalid');
  let restored = await safeRead(primary);
  if (!Number.isSafeInteger(restored?.revision) || restored.revision > source.revision || restored.revision < 0) throw new Error('Restored erasure journal invalid');
  const actual = calculateErasureHead({journal:restored,integrityKey});
  const prefix = calculateErasureHead({journal:{revision:restored.revision,entries:source.entries.slice(0,restored.revision)},integrityKey});
  if (!actual || !prefix || !sameTag(actual.tag,prefix.tag)) throw new Error('Restored erasure journal diverged');
  const start = restored.revision;
  try { for (const entry of source.entries.slice(start)) await primary.appendDurably(entry,entry.revision - 1); }
  catch { throw new Error('Erasure journal reconciliation write failed'); }
  restored = await safeRead(primary);
  if (!loadErasureGuard({journal:restored,protectedHead,integrityKey})) throw new Error('Erasure journal reconciliation failed');
  return {restoredEntries:restored.revision-start,revision:restored.revision};
}
