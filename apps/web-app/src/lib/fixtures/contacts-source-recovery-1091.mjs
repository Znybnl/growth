// Test adapter for the #1106 source-recovery contract. It is not a trusted
// witness, a source token derivation, or production erasure enforcement.
export function syntheticSegmentState({ checkpoint, proof, covered, now }) {
  if (!proof || !checkpoint || !Number.isFinite(now) || !Number.isFinite(proof.expiresAt) || proof.expiresAt <= now ||
      proof.generation !== checkpoint.generation || proof.revision !== checkpoint.revision ||
      proof.receipt !== checkpoint.receipt) return 'unavailable';
  return covered === true ? 'ready' : 'uncovered';
}

export function syntheticSourceErased(token, exclusions) {
  if (typeof token !== 'string' || !/^[0-9a-f]{64}$/.test(token)) return null;
  return exclusions.has(token);
}

// Models source filtering BEFORE any grouping, search, counts or export.
// The caller supplies already-authorized synthetic rows and the segment state.
export function filterSyntheticHistoricalSources({ rows, segmentState, exclusions }) {
  if (segmentState !== 'ready') return { rows: [], incomplete: true };
  const allowed = [];
  let incomplete = false;
  for (const row of rows) {
    const erased = syntheticSourceErased(row.sourceToken, exclusions);
    if (erased === false) allowed.push(row);
    else if (erased === null) incomplete = true;
  }
  return { rows: allowed, incomplete };
}
