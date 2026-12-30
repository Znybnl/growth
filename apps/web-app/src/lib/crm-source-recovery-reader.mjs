import { createPublicKey } from 'node:crypto';
import { createSourceRecoveryLeaseReader } from './crm-source-recovery-lease.mjs';

let reader;

function configuredReader(raw, databaseUrl) {
  const { headUrl, fenceUrl, bearer, maxLeaseMs, publicKeys } = JSON.parse(raw);
  const target = new URL(databaseUrl).origin;
  const urls = [headUrl, fenceUrl].map(value => new URL(value));
  if (urls.some(url => url.protocol !== 'https:' || url.username || url.password || url.hash)
      || urls[0].href === urls[1].href
      || typeof bearer !== 'string' || bearer.length === 0 || /[\r\n]/.test(bearer)) return null;
  const keys = new Map(Object.entries(publicKeys).map(([id, pem]) => [id, createPublicKey(pem)]));
  const read = async url => {
    const response = await fetch(url, {
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(1500),
      headers: { Authorization: `Bearer ${bearer}`, Accept: 'application/json' },
    });
    if (!response.ok) return null;
    return response.json();
  };
  return createSourceRecoveryLeaseReader({ target, keys, maxLeaseMs,
    readHead: () => read(urls[0]), readFence: () => read(urls[1]) });
}

// Only consumed by trusted server and operator entry points.
export async function readCrmSourceRecoveryLease() {
  if (reader === undefined) {
    reader = null;
    const raw = process.env.OKADO_CRM_RECOVERY_READER;
    if (raw && process.env.NEXT_PUBLIC_SUPABASE_URL) {
      try { reader = configuredReader(raw, process.env.NEXT_PUBLIC_SUPABASE_URL); } catch { /* remain closed */ }
    }
  }
  return reader?.read() ?? null;
}
