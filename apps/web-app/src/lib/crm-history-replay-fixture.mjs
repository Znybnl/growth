import { planHistoricalBridge } from './crm-history-dry-run.mjs';

// Test harness only. There is deliberately no filesystem, network, database,
// environment flag, production adapter, logging, deletion or marketing write.
export function createSyntheticReplay(fixtureCheckpoint = []) {
  if (!Array.isArray(fixtureCheckpoint)) throw new TypeError('Invalid fixture checkpoint');
  if (fixtureCheckpoint.some(row => !Array.isArray(row) || row.length !== 2 || typeof row[0] !== 'string' || !row[0] || !row[1] || typeof row[1] !== 'object') || new Set(fixtureCheckpoint.map(row => row[0])).size !== fixtureCheckpoint.length) throw new TypeError('Invalid fixture checkpoint');
  const links = new Map(structuredClone(fixtureCheckpoint));
  let queue = Promise.resolve();

  function runTransaction({ facts, associations, eligibleSourceIds, failAfter = Infinity }) {
    if (!Array.isArray(eligibleSourceIds) || !Number.isInteger(failAfter) && failAfter !== Infinity || failAfter < 0) throw new TypeError('Invalid fixture');
    const snapshot = planHistoricalBridge({ facts, associations });
    const sourceById = new Map(facts.map(fact => [fact?.id, fact]));
    const eligible = new Set(eligibleSourceIds);
    const present = new Set(snapshot.actions.map(action => action.sourceId));
    const reasons = { ...snapshot.counts.reasons };
    let inserted = 0;
    let replayed = 0;
    let inconsistent = 0;
    let interrupted = false;
    for (const action of snapshot.actions) {
      const previous = links.get(action.sourceId);
      if (action.reason || !eligible.has(action.sourceId)) {
        if (previous) inconsistent++;
        if (!action.reason) reasons.unproven_suppression_state = (reasons.unproven_suppression_state ?? 0) + 1;
        continue;
      }
      if (previous) {
        const source = sourceById.get(action.sourceId);
        if (previous.workspaceId !== action.workspaceId || previous.scopeId !== action.scopeId || previous.canonical !== action.canonical || previous.locationId !== source?.locationId || previous.occurredAt !== source?.occurredAt) inconsistent++;
        else replayed++;
        continue;
      }
      if (inserted >= failAfter) { interrupted = true; break; }
      // One in-memory link is the atomic unit. Nothing is written to sources.
      const source = sourceById.get(action.sourceId);
      links.set(action.sourceId, { workspaceId:action.workspaceId, scopeId:action.scopeId, canonical:action.canonical, locationId:source.locationId, occurredAt:source.occurredAt });
      inserted++;
    }
    for (const sourceId of links.keys()) if (!present.has(sourceId)) inconsistent++;
    return {
      report: { total:snapshot.counts.total, inserted, replayed, linked:links.size, inconsistent, interrupted,
        reasons:Object.fromEntries(Object.entries(reasons).sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0)) },
    };
  }

  return {
    // Fixture-only checkpoint may contain addresses/IDs: never log or export it.
    fixtureCheckpoint() { return structuredClone([...links.entries()]); },
    replay(fixture) {
      // Serializes this synthetic harness only; this is not a DB concurrency test.
      const task = queue.then(() => runTransaction(fixture));
      queue = task.then(() => undefined, () => undefined);
      return task;
    },
  };
}
