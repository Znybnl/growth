import { randomUUID } from 'node:crypto';
import { link, open, readFile, readdir, unlink } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import { loadErasureGuard } from './crm-history-erasure-guard.mjs';

const fileName = revision => `${String(revision).padStart(16, '0')}.json`;

// Operational storage contract. The directory must be access-controlled,
// independently retained and on a filesystem with durable hard links and fsync.
// A writable local folder without independent backup/retention is only a rehearsal.
export function createHistoryFileWitness({ directory, integrityKey, tokenKeyId }) {
  if (!/^[0-9a-f]{64}$/.test(tokenKeyId) || !isAbsolute(directory) || process.platform === 'win32') {
    throw new Error('Witness requires an absolute path on an approved POSIX filesystem');
  }

  async function snapshot() {
    const names = (await readdir(directory)).filter(name => /^\d{16}\.json$/.test(name)).sort();
    if (!names.length) throw new Error('Witness unavailable');
    const entries = [];
    let head;
    for (const [revision, name] of names.entries()) {
      if (name !== fileName(revision)) throw new Error('Witness sequence incomplete');
      const record = JSON.parse(await readFile(join(directory, name), 'utf8'));
      head = record.head;
      if (head?.revision !== revision || head.tokenKeyId !== tokenKeyId) throw new Error('Witness entry invalid');
      if (revision) entries.push(record.entry);
    }
    const journal = { revision: entries.length, entries };
    if (!loadErasureGuard({ journal, protectedHead: head, integrityKey })) throw new Error('Witness unreadable');
    return { journal, head };
  }

  async function publish(revision, record) {
    const temporary = join(directory, `.${randomUUID()}.pending`);
    const data = await open(temporary, 'wx', 0o600);
    try {
      try {
        await data.writeFile(JSON.stringify(record));
        await data.sync();
      } finally {
        await data.close();
      }
      // An existing revision must never be replaced, even on a simultaneous append.
      await link(temporary, join(directory, fileName(revision)));
      const folder = await open(directory, 'r');
      try { await folder.sync(); } finally { await folder.close(); }
    } finally {
      await unlink(temporary);
    }
  }

  return {
    async read() { return (await snapshot()).journal; },
    async readHead() { return (await snapshot()).head; },
    async initializeEmpty(head) {
      if (head?.tokenKeyId !== tokenKeyId || (await readdir(directory)).length || !loadErasureGuard({
        journal: { revision: 0, entries: [] }, protectedHead: head, integrityKey,
      })) throw new Error('Witness initialization refused');
      await publish(0, { head });
    },
    async appendDurably({ entry, expectedHead, nextHead }) {
      const current = await snapshot();
      if (nextHead?.tokenKeyId !== tokenKeyId || current.head.revision !== expectedHead?.revision || current.head.tag !== expectedHead.tag ||
        !loadErasureGuard({ journal: { revision: entry.revision, entries: [...current.journal.entries, entry] },
          protectedHead: nextHead, integrityKey })) throw new Error('Witness revision conflict');
      await publish(entry.revision, { entry, head: nextHead });
    },
  };
}
