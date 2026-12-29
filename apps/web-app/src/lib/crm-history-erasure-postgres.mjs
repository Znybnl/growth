import { createHmac } from 'node:crypto';
import { normalizeHistoricalEmail } from './crm-history-dry-run.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN = /^[0-9a-f]{64}$/;
const text = value => typeof value === 'string' && value.length > 0 && value.length <= 512;
const canonicalScope = value => typeof value === 'string' && UUID.test(value) && value === value.toLowerCase();

export function historyTokenKeyId(key) {
  if (!(key instanceof Uint8Array) || key.byteLength < 32) throw new TypeError('Invalid token key');
  return createHmac('sha256', key).update('okado-p103-token-key-v1').digest('hex');
}

function erasureToken(key, kind, workspaceId, scopeId, value) {
  if (!(key instanceof Uint8Array) || key.byteLength < 32 || !text(workspaceId) || !UUID.test(scopeId ?? '') || !text(value)) {
    throw new TypeError('Invalid token input');
  }
  return createHmac('sha256', key).update(JSON.stringify(['okado-p103-v1', kind, workspaceId, scopeId.toLowerCase(), value]), 'utf8').digest('hex');
}

// The source token can be matched without an address or a current scope.
export function deriveErasureSourceToken({ key, workspaceId, scopeId, sourceId }) {
  return erasureToken(key, 'source', workspaceId, scopeId, sourceId);
}

// Dedicated secret stays outside database backups and logs.
export function deriveErasureTokens({ key, workspaceId, scopeId, sourceId, email }) {
  const normalized = normalizeHistoricalEmail(email);
  if (!normalized) throw new TypeError('Unusable address');
  return {
    sourceToken: deriveErasureSourceToken({ key, workspaceId, scopeId, sourceId }),
    identityToken: erasureToken(key, 'identity', workspaceId, scopeId, normalized.potential),
  };
}

// query must execute each call in an independent autocommitted transaction.
// This adapter is not wired to a route, flag, worker, or production connection.
// An independently durable protected watermark is still mandatory on restore.
export function createPostgresErasureJournal({query}) {
  if (typeof query !== 'function') throw new TypeError('Missing database query');
  return {
    async recordIdempotently(entry) {
      if (entry?.kind !== 'erasure' || !text(entry.workspaceId) || !canonicalScope(entry.scopeId) || !TOKEN.test(entry.sourceToken ?? '') || !TOKEN.test(entry.identityToken ?? '')) throw new TypeError('Invalid erasure journal entry');
      let result;
      try {
        result = await query('select public.record_crm_erasure_idempotent_1038($1,$2,$3,$4)::text as revision',[entry.workspaceId,entry.scopeId,entry.sourceToken,entry.identityToken]);
      } catch { throw new Error('Erasure journal append failed'); }
      const value = Number(result?.rows?.[0]?.revision);
      if (!Number.isSafeInteger(value) || value < 1) throw new Error('Erasure journal append not confirmed');
      return value;
    },
    async read() {
      let result;
      try {
        result = await query(`select h.revision::text as head_revision, j.revision::text as event_revision,
          j.workspace_id, j.scope_id::text, j.source_token, j.identity_token
          from public.crm_erasure_journal_head h left join public.crm_erasure_journal j on true
          where h.singleton order by j.revision`);
      } catch { throw new Error('Erasure journal read failed'); }
      if (!Array.isArray(result?.rows) || !result.rows.length) throw new Error('Erasure journal unavailable');
      const n = Number(result.rows[0].head_revision);
      if (!Number.isSafeInteger(n) || n < 0) throw new Error('Invalid erasure journal revision');
      const entries = result.rows.filter(row => row.event_revision !== null).map(row => ({revision:Number(row.event_revision),kind:'erasure',workspaceId:row.workspace_id,scopeId:row.scope_id,sourceToken:row.source_token,identityToken:row.identity_token}));
      if (entries.length !== n || entries.some((row,index) => row.revision !== index + 1 || !text(row.workspaceId) || !canonicalScope(row.scopeId) || !TOKEN.test(row.sourceToken ?? '') || !TOKEN.test(row.identityToken ?? ''))) throw new Error('Invalid erasure journal contents');
      return {revision:n,entries};
    },
    async appendDurably(entry,expected) {
      if (!Number.isSafeInteger(expected) || expected < 0 || entry?.revision !== expected + 1 || entry.kind !== 'erasure' || !text(entry.workspaceId) || !canonicalScope(entry.scopeId) || !TOKEN.test(entry.sourceToken ?? '') || !TOKEN.test(entry.identityToken ?? '')) throw new TypeError('Invalid erasure journal entry');
      let result;
      try { result = await query('select public.append_crm_erasure_1038($1,$2,$3,$4,$5)::text as revision',[expected,entry.workspaceId,entry.scopeId,entry.sourceToken,entry.identityToken]); }
      catch { throw new Error('Erasure journal append failed'); }
      if (Number(result?.rows?.[0]?.revision) !== expected + 1) throw new Error('Erasure journal append not confirmed');
    },
  };
}
