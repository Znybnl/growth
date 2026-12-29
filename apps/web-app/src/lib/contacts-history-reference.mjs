// Synthetic reference contract only: production aggregation must be performed
// in the database, after authorizing each source and establishment.
import { normalizeHistoricalEmail } from './crm-history-dry-run.mjs';

function microseconds(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(value)) return null;
  const day = Date.parse(`${value.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(day) || new Date(day).toISOString().slice(0, 10) !== value.slice(0, 10)) return null;
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return null;
  const fractional = value.match(/\.(\d{1,6})/)?.[1] ?? '';
  return BigInt(ms) * 1000n + BigInt((fractional + '000000').slice(3, 6));
}

export function referenceHistoricalGroups(facts) {
  if (!Array.isArray(facts)) throw new TypeError('Invalid facts');
  const groups = new Map();
  const seen = new Set();
  for (const fact of facts) {
    if (!fact || typeof fact.id !== 'string' || !fact.id || typeof fact.workspaceId !== 'string' || !fact.workspaceId || typeof fact.locationId !== 'string' || !fact.locationId || microseconds(fact.occurredAt) === null || seen.has(fact.id)) throw new TypeError('Invalid source');
    seen.add(fact.id);
    const email = normalizeHistoricalEmail(typeof fact.email === 'string' ? fact.email.trim() : fact.email);
    // Keep case of the local part as in P1-03; lowercase the domain only.
    // Invalid or absent addresses never share a group.
    const key = JSON.stringify([fact.workspaceId, fact.locationId, email ? ['email', email.canonical] : ['source', fact.id]]);
    const rows = groups.get(key) ?? [];
    rows.push({ ...fact, canonicalEmail: email?.canonical ?? null });
    groups.set(key, rows);
  }
  return [...groups.values()].map(rows => {
    rows.sort((a, b) => {
      const aTime = microseconds(a.occurredAt), bTime = microseconds(b.occurredAt);
      return aTime < bTime ? 1 : aTime > bTime ? -1 : a.id < b.id ? 1 : a.id > b.id ? -1 : 0;
    });
    // Pick a whole source event: never combine first and last names from
    // different events into a fabricated identity.
    const named = rows.find(row => typeof row.firstName === 'string' && row.firstName.trim());
    return { email: rows[0].canonicalEmail, displayName: named?.firstName.trim() ?? null, displayLastName: typeof named?.lastName === 'string' ? named.lastName.trim() || null : null, participationCount: rows.length, events: rows };
  });
}

export function referenceHistoricalPage(facts, { query = '', page = 1, pageSize = 25 } = {}) {
  if (typeof query !== 'string' || !Number.isInteger(page) || page < 1 || !Number.isInteger(pageSize) || pageSize < 1) throw new TypeError('Invalid query');
  const q = query.trim().toLowerCase();
  const filtered = referenceHistoricalGroups(facts).filter(group => !q || group.events.some(event =>
    [event.firstName, event.lastName, event.email].some(value => typeof value === 'string' && value.toLowerCase().includes(q))));
  filtered.sort((a, b) => {
    const x = a.events[0], y = b.events[0];
    const xTime = microseconds(x.occurredAt), yTime = microseconds(y.occurredAt);
    return xTime < yTime ? 1 : xTime > yTime ? -1 : x.id < y.id ? 1 : x.id > y.id ? -1 : 0;
  });
  return { totalGroups: filtered.length, totalParticipations: filtered.reduce((sum, group) => sum + group.participationCount, 0), rows: filtered.slice((page - 1) * pageSize, page * pageSize) };
}
