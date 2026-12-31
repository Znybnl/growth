import { verify } from 'node:crypto';

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const decimal = /^(0|[1-9][0-9]{0,18})$/;

// The signed tuple uses integer timestamps (epoch milliseconds) and a decimal
// PostgreSQL bigint string. The fence is read separately from a trusted,
// uncached authority which can report suspension or loss.
export function createSourceRecoveryLeaseReader({ target, keys, maxLeaseMs, readHead, readFence, now = Date.now }) {
  if (!target || !Number.isSafeInteger(maxLeaseMs) || maxLeaseMs <= 0) throw new Error('Invalid recovery lease configuration');
  let cached;
  let pending;

  async function refresh() {
    try {
      const head = await readHead();
      const fence = await readFence();
      const { keyId, generation, revision, receipt, issuedAt, expiresAt, signature } = head;
      const key = keys.get(keyId);
      const time = now();
      if (key?.type !== 'public' || key.asymmetricKeyType !== 'ed25519'
          || head.target !== target || !uuid.test(generation) || !uuid.test(receipt)
          || typeof revision !== 'string' || !decimal.test(revision) || BigInt(revision) > 9223372036854775807n
          || !Number.isSafeInteger(issuedAt) || !Number.isSafeInteger(expiresAt)
          || issuedAt > time || expiresAt <= time || expiresAt - issuedAt > maxLeaseMs
          || !fence || fence.target !== target || fence.suspended !== false
          || fence.generation !== generation || fence.revision !== revision || fence.receipt !== receipt
          || typeof signature !== 'string' || !/^[A-Za-z0-9_-]{86}$/.test(signature)) return null;
      const message = JSON.stringify(['okado:crm:lease:v1', target, keyId, generation, revision, receipt, issuedAt, expiresAt]);
      if (!verify(null, Buffer.from(message), key, Buffer.from(signature, 'base64url'))) return null;
      return { proof: Object.freeze({ generation, revision, receipt, expiresAt: new Date(expiresAt).toISOString() }), expiresAt, keyId, key };
    } catch {
      return null;
    }
  }

  return {
    async read() {
      if (cached?.expiresAt > now() && keys.get(cached.keyId) === cached.key) return cached.proof;
      if (!pending) pending = refresh();
      const request = pending;
      const result = await request;
      if (pending === request) {
        cached = result;
        pending = undefined;
      }
      return result === cached && result?.expiresAt > now() && keys.get(result.keyId) === result.key ? result.proof : null;
    },
    invalidate() {
      cached = undefined;
      pending = undefined;
    },
  };
}

export async function lockSourceRecoverySegment(query, workspaceId, readLease) {
  try {
    const lease = await readLease?.();
    if (!lease) return false;
    const { rows } = await query(
      "select crm_source_recovery.lock_segment($1, 'leads', $2, $3, $4, $5) as state",
      [workspaceId, lease.generation, lease.revision, lease.receipt, lease.expiresAt],
    );
    return rows[0]?.state === 'ready';
  } catch {
    return false;
  }
}
