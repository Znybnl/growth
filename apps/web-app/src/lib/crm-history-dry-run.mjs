// Pure planning only: no database, network, logging, consent or writes.
const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/;
const LOCAL = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~.-]+$/;
const LABEL = /^(?!-)[A-Za-z0-9-]{1,63}(?<!-)$/;
const validId = value => typeof value === 'string' && value.length > 0 && value.trim() === value;
const compare = (a,b) => a < b ? -1 : a > b ? 1 : 0;

function instant(value) {
  if (typeof value !== 'string' || !INSTANT.test(value)) return null;
  const day = Date.parse(`${value.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(day) || new Date(day).toISOString().slice(0, 10) !== value.slice(0, 10)) return null;
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) return null;
  // PostgreSQL timestamps retain microseconds; millisecond truncation could
  // assign a fact to the wrong side of a historical scope boundary.
  const fraction = value.match(/\.(\d{1,6})/)?.[1] ?? '';
  const submillis = Number((fraction + '000000').slice(3, 6));
  return BigInt(parsed) * 1000n + BigInt(submillis);
}

export function normalizeHistoricalEmail(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.replace(/^ +| +$/g, '');
  if (trimmed.length > 254 || !/^[\x21-\x7e]+$/.test(trimmed)) return null;
  const at = trimmed.indexOf('@');
  if (at < 1 || at !== trimmed.lastIndexOf('@')) return null;
  const local = trimmed.slice(0, at);
  const domain = trimmed.slice(at + 1);
  const labels = domain.split('.');
  if (local.length > 64 || !LOCAL.test(local) || local.startsWith('.') || local.endsWith('.') || local.includes('..') || labels.length < 2 || labels.some(label => !LABEL.test(label) || /^xn--/i.test(label))) return null;
  const canonical = `${local}@${domain.toLowerCase()}`;
  return { canonical, potential: `${local.toLowerCase()}@${domain.toLowerCase()}` };
}

// Inputs are trusted snapshots only after an adapter verifies their provenance.
// `verified` is an explicit proof supplied by that adapter, never inferred here.
// Never log the returned internal actions: source IDs and addresses are sensitive.
export function planHistoricalBridge({ facts, associations }) {
  if (!Array.isArray(facts) || !Array.isArray(associations)) throw new TypeError('Invalid snapshot');
  const ids = new Map();
  for (const fact of facts) if (validId(fact?.id)) ids.set(fact.id, (ids.get(fact.id) ?? 0) + 1);
  const actions = [];
  for (const fact of facts) {
    let reason = null;
    let scopeId = null;
    let normalized = null;
    if (!fact || !validId(fact.id) || !validId(fact.workspaceId) || !validId(fact.locationId)) reason = 'invalid_context';
    else if (ids.get(fact.id) !== 1) reason = 'duplicate_source_id';
    else if (fact.deleted !== false || fact.archived !== false || fact.test !== false) reason = 'excluded_or_unknown_state';
    else if (instant(fact.occurredAt) === null) reason = 'unknown_fact_date';
    else if (!(normalized = normalizeHistoricalEmail(fact.email))) reason = 'invalid_address';
    else {
      const relevant = associations.filter(a => a?.locationId === fact.locationId);
      const invalid = relevant.some(a => !validId(a.workspaceId) || !validId(a.scopeId) || a.workspaceId !== fact.workspaceId || a.verified !== true || instant(a.validFrom) === null || (a.validUntil !== null && (instant(a.validUntil) === null || instant(a.validUntil) <= instant(a.validFrom))));
      const time = instant(fact.occurredAt);
      const matching = relevant.filter(a => !invalid && instant(a.validFrom) <= time && (a.validUntil === null || time < instant(a.validUntil)));
      if (invalid) reason = 'unverified_association';
      else if (matching.length !== 1) reason = matching.length ? 'ambiguous_scope' : 'missing_scope';
      else scopeId = matching[0].scopeId;
    }
    actions.push({ sourceId: fact?.id ?? null, workspaceId: fact?.workspaceId ?? null, scopeId, canonical: normalized?.canonical ?? null, potential: normalized?.potential ?? null, reason });
  }
  // Every same-scope address collision is held, including local-part case variants.
  const collisions = new Map();
  for (const action of actions) {
    if (action.reason) continue;
    const key = JSON.stringify([action.workspaceId, action.scopeId, action.potential]);
    const group = collisions.get(key) ?? [];
    group.push(action);
    collisions.set(key, group);
  }
  for (const group of collisions.values()) if (group.length > 1) {
    const exact = new Set(group.map(action => action.canonical)).size === 1;
    for (const action of group) action.reason = exact ? 'duplicate_address' : 'potential_case_duplicate';
  }
  const counts = { total: actions.length, eligible: 0, held: 0, reasons: {} };
  for (const action of actions) {
    if (action.reason) { counts.held++; counts.reasons[action.reason] = (counts.reasons[action.reason] ?? 0) + 1; }
    else counts.eligible++;
  }
  // Sort counts for deterministic serialization without exposing IDs or addresses.
  counts.reasons = Object.fromEntries(Object.entries(counts.reasons).sort(([a],[b]) => compare(a,b)));
  actions.sort((a,b) => compare(JSON.stringify([a.sourceId,a.workspaceId,a.scopeId,a.reason,a.canonical]), JSON.stringify([b.sourceId,b.workspaceId,b.scopeId,b.reason,b.canonical])));
  return { actions, counts };
}
