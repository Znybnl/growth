import { planHistoricalBridge } from './crm-history-dry-run.mjs';
import { historyReplayDisposition, loadErasureGuard, recordErasure, restoredContactDisposition } from './crm-history-erasure-guard.mjs';

// Test harness only. There is deliberately no filesystem, network, database,
// environment flag, production adapter, logging, deletion or marketing write.
export function createSyntheticReplay(fixtureCheckpoint = []) {
  if (!Array.isArray(fixtureCheckpoint)) throw new TypeError('Invalid fixture checkpoint');
  if (fixtureCheckpoint.some(row => !Array.isArray(row) || row.length !== 2 || typeof row[0] !== 'string' || !row[0] || !row[1] || typeof row[1] !== 'object') || new Set(fixtureCheckpoint.map(row => row[0])).size !== fixtureCheckpoint.length) throw new TypeError('Invalid fixture checkpoint');
  const links = new Map(structuredClone(fixtureCheckpoint));
  let queue = Promise.resolve();

  function runTransaction({ facts, associations, erasureGuard, failAfter = Infinity }) {
    if ((!Number.isInteger(failAfter) && failAfter !== Infinity) || failAfter < 0) throw new TypeError('Invalid fixture');
    const snapshot = planHistoricalBridge({ facts, associations });
    const sourceById = new Map(facts.map(fact => [fact?.id, fact]));
    const present = new Set(snapshot.actions.map(action => action.sourceId));
    const reasons = { ...snapshot.counts.reasons };
    let inserted = 0;
    let replayed = 0;
    let inconsistent = 0;
    let erasedFromCheckpoint = 0;
    let interrupted = false;
    // A restored fixture checkpoint may predate an erasure. Screen it against
    // the independent journal before considering any replay or visibility.
    for (const [sourceId, previous] of links) {
      const state = restoredContactDisposition({guard:erasureGuard,workspaceId:previous.workspaceId,scopeId:previous.scopeId,sourceToken:sourceId,identityToken:previous.potential});
      if (state === 'hold_erased') { links.delete(sourceId); erasedFromCheckpoint++; }
    }
    for (const action of snapshot.actions) {
      const previous = links.get(action.sourceId);
      const disposition = action.reason ? null : historyReplayDisposition({ guard:erasureGuard, sourceState:'active', workspaceId:action.workspaceId, scopeId:action.scopeId, sourceToken:action.sourceId, identityToken:action.potential });
      if (action.reason || disposition !== 'candidate_only') {
        if (previous) inconsistent++;
        if (!action.reason) reasons[disposition] = (reasons[disposition] ?? 0) + 1;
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
      links.set(action.sourceId, { workspaceId:action.workspaceId, scopeId:action.scopeId, canonical:action.canonical, potential:action.potential, locationId:source.locationId, occurredAt:source.occurredAt });
      inserted++;
    }
    for (const sourceId of links.keys()) if (!present.has(sourceId)) inconsistent++;
    return {
      report: { total:snapshot.counts.total, inserted, replayed, linked:links.size, inconsistent, erasedFromCheckpoint, interrupted,
        reasons:Object.fromEntries(Object.entries(reasons).sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0)) },
    };
  }

  function enqueue(work) {
    const task = queue.then(work);
    queue = task.then(() => undefined, () => undefined);
    return task;
  }

  return {
    // Fixture-only checkpoint may contain addresses/IDs: never log or export it.
    fixtureCheckpoint() { return structuredClone([...links.entries()]); },
    eraseFixture({sourceId,journalStore,watermarkStore,integrityKey,interruptAfterJournal = false}) {
      return enqueue(async () => {
        const previous = links.get(sourceId);
        if (!previous) {
          const guard = loadErasureGuard({journal:await journalStore.read(),protectedHead:await watermarkStore.read(),integrityKey});
          if (guard?.entries.some(entry => entry.sourceToken === sourceId)) return;
          throw new Error('Fixture source absent');
        }
        // Never erase the projection until the independent record is durable.
        await recordErasure({journalStore,watermarkStore,integrityKey,workspaceId:previous.workspaceId,scopeId:previous.scopeId,sourceToken:sourceId,identityToken:previous.potential});
        if (interruptAfterJournal) throw new Error('Fixture interruption');
        links.delete(sourceId);
      });
    },
    replay(fixture) {
      // Serializes this synthetic harness only; this is not a DB concurrency test.
      return enqueue(() => runTransaction(fixture));
    },
  };
}
