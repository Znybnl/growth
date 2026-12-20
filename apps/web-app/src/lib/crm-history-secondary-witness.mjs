import { calculateErasureHead, loadErasureGuard } from './crm-history-erasure-guard.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const TOKEN = /^[0-9a-f]{64}$/;
const validText = value => typeof value === 'string' && value.length > 0 && value.length <= 512;

// Dedicated secondary DB only. Query must autocommit and run under a role
// limited to the private witness functions. No production connection is wired.
export function createSecondaryErasureWitness({query,integrityKey}) {
  if (typeof query !== 'function' || !(integrityKey instanceof Uint8Array) || integrityKey.byteLength < 32) throw new TypeError('Invalid witness configuration');
  const key = Uint8Array.from(integrityKey);
  return {
    async initialize() {
      const empty = calculateErasureHead({journal:{revision:0,entries:[]},integrityKey:key});
      try { await query('select p103_erasure.initialize($1)',[empty.tag]); } catch { throw new Error('Secondary erasure witness initialization failed'); }
      const state = await this.read();
      if (state.head.revision !== 0 || state.head.tag !== empty.tag) throw new Error('Secondary erasure witness initialization failed');
    },
    async read() {
      let raw;
      try { raw = (await query('select p103_erasure.snapshot() as snapshot')).rows?.[0]?.snapshot; }
      catch { throw new Error('Secondary erasure witness unavailable'); }
      if (!raw || !Number.isSafeInteger(raw.revision) || typeof raw.tag !== 'string' || !Array.isArray(raw.entries)) throw new Error('Secondary erasure witness invalid');
      const journal = {revision:raw.revision,entries:raw.entries};
      const head = {revision:raw.revision,tag:raw.tag};
      if (!loadErasureGuard({journal,protectedHead:head,integrityKey:key})) throw new Error('Secondary erasure witness authentication failed');
      if (raw.entries.some(row => typeof row.operationId !== 'string' || !UUID.test(row.operationId))) throw new Error('Secondary erasure witness invalid');
      return {journal,head};
    },
    async appendAndSeal({operationId,workspaceId,scopeId,sourceToken,identityToken,expectedHead}) {
      if (!UUID.test(operationId ?? '') || !validText(workspaceId) || !UUID.test(scopeId ?? '') || !TOKEN.test(sourceToken ?? '') || !TOKEN.test(identityToken ?? '')) throw new TypeError('Invalid witness operation');
      const before = await this.read();
      const prior = before.journal.entries.find(entry=>entry.operationId===operationId);
      if (prior) {
        if (prior.workspaceId !== workspaceId || prior.scopeId !== scopeId || prior.sourceToken !== sourceToken || prior.identityToken !== identityToken) throw new Error('Witness operation conflict');
        return {revision:prior.revision,replayed:true};
      }
      if (!expectedHead || expectedHead.revision !== before.head.revision || expectedHead.tag !== before.head.tag) throw new Error('Witness revision conflict');
      const entry = {revision:before.head.revision+1,kind:'erasure',workspaceId,scopeId,sourceToken,identityToken};
      const next = calculateErasureHead({journal:{revision:entry.revision,entries:[...before.journal.entries,entry]},integrityKey:key});
      if (!next) throw new Error('Witness entry invalid');
      // On timeout or lost response, re-read; only an authenticated matching
      // committed operation counts as success. Never log the exception or data.
      try { await query('select p103_erasure.append($1,$2,$3,$4,$5,$6,$7,$8)',[before.head.revision,before.head.tag,operationId,workspaceId,scopeId,sourceToken,identityToken,next.tag]); } catch { /* re-read below */ }
      const after = await this.read();
      const committed = after.journal.entries.find(row=>row.operationId===operationId);
      if (!committed || committed.workspaceId !== workspaceId || committed.scopeId !== scopeId || committed.sourceToken !== sourceToken || committed.identityToken !== identityToken) throw new Error('Witness append not confirmed');
      return {revision:committed.revision,replayed:false};
    },
  };
}
