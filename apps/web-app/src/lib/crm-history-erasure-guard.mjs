import { createHmac, timingSafeEqual } from 'node:crypto';

// Storage-independent safety contract. A production adapter must provide a
// durable append-only journal and a separately protected monotonic watermark.
// No network, persistence, real identity tokens, marketing or CRM writes here.
const token = value => typeof value === 'string' && value.length > 0;
const revision = value => Number.isSafeInteger(value) && value >= 0;
const verifiedGuards = new WeakSet();

export function calculateErasureHead({ journal, integrityKey }) {
  if (!(integrityKey instanceof Uint8Array) || integrityKey.byteLength < 32 || !journal || !revision(journal.revision) || !Array.isArray(journal.entries) || journal.entries.length !== journal.revision) return null;
  const entries = [];
  for (let i = 0; i < journal.entries.length; i++) {
    const row = journal.entries[i];
    if (!row || row.revision !== i + 1 || row.kind !== 'erasure' || !token(row.workspaceId) || !token(row.scopeId) || !token(row.sourceToken) || !token(row.identityToken)) return null;
    entries.push({revision:row.revision,kind:row.kind,workspaceId:row.workspaceId,scopeId:row.scopeId,sourceToken:row.sourceToken,identityToken:row.identityToken});
  }
  const canonical = JSON.stringify(entries.map(row => [row.revision,row.kind,row.workspaceId,row.scopeId,row.sourceToken,row.identityToken]));
  const tag = createHmac('sha256', integrityKey).update(canonical, 'utf8').digest('hex');
  return {revision:journal.revision,tag};
}

export function loadErasureGuard({ journal, protectedHead, integrityKey }) {
  const calculated = calculateErasureHead({journal,integrityKey});
  if (!calculated || !protectedHead || calculated.revision !== protectedHead.revision || typeof protectedHead.tag !== 'string' || !/^[0-9a-f]{64}$/.test(protectedHead.tag)) return null;
  if (!timingSafeEqual(Buffer.from(calculated.tag,'hex'),Buffer.from(protectedHead.tag,'hex'))) return null;
  const entries = journal.entries.map(row => Object.freeze({revision:row.revision,kind:row.kind,workspaceId:row.workspaceId,scopeId:row.scopeId,sourceToken:row.sourceToken,identityToken:row.identityToken}));
  const guard = Object.freeze({ revision:protectedHead.revision, entries:Object.freeze(entries) });
  verifiedGuards.add(guard);
  return guard;
}

// Absence of opposition is never treated as consent; this only blocks replay.
export function historyReplayDisposition({ guard, sourceState, workspaceId, scopeId, sourceToken, identityToken }) {
  if (!guard || !verifiedGuards.has(guard)) return 'hold_journal_unavailable';
  if (sourceState !== 'active') return 'hold_inactive_or_unknown_source';
  if (![workspaceId,scopeId,sourceToken,identityToken].every(token)) return 'hold_unproven_identity';
  const erased = guard.entries.some(entry => entry.workspaceId === workspaceId && entry.scopeId === scopeId && (entry.sourceToken === sourceToken || entry.identityToken === identityToken));
  return erased ? 'hold_erased' : 'candidate_only';
}

// Restoring a projection never makes a record visible or eligible by itself.
// A caller must first use the independently retained journal, then revalidate
// its active source and all ordinary authorization and consent requirements.
export function restoredContactDisposition({ guard, workspaceId, scopeId, sourceToken, identityToken }) {
  const result = historyReplayDisposition({ guard, sourceState:'active', workspaceId, scopeId, sourceToken, identityToken });
  return result === 'candidate_only' ? 'hold_source_revalidation' : result;
}

// Append must be durably acknowledged before advancing an independently
// protected watermark. Any failure or version discrepancy closes the gate.
export async function recordErasure({ journalStore, watermarkStore, integrityKey, workspaceId, scopeId, sourceToken, identityToken }) {
  if (![workspaceId,scopeId,sourceToken,identityToken].every(token)) throw new TypeError('Invalid erasure record');
  let before;
  let journal;
  try { before = await watermarkStore.read(); journal = await journalStore.read(); }
  catch { throw new Error('Erasure protection store unavailable'); }
  if (!loadErasureGuard({journal,protectedHead:before,integrityKey})) throw new Error('Erasure journal unavailable or inconsistent');
  const existing = journal.entries.find(row => row.workspaceId === workspaceId && row.scopeId === scopeId && row.sourceToken === sourceToken && row.identityToken === identityToken);
  if (existing) return before.revision;
  const next = before.revision + 1;
  if (!revision(next)) throw new Error('Erasure journal revision exhausted');
  const entry = {revision:next,kind:'erasure',workspaceId,scopeId,sourceToken,identityToken};
  const nextHead = calculateErasureHead({journal:{revision:next,entries:[...journal.entries,entry]},integrityKey});
  try {
    await journalStore.appendDurably(entry, before.revision);
    await watermarkStore.advanceDurably(nextHead, before);
  } catch { throw new Error('Erasure protection persistence failed'); }
  return next;
}
