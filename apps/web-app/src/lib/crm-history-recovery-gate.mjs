// This gate does not establish journal freshness by itself. The caller must
// supply a trusted server-side verifier backed by the documented recovery
// procedure. A missing lock setting, failed verification or uncertainty holds
// the bridge closed. Never accept a verifier from a client request.
export async function assertHistoryRecoveryReady({locked, verifier}) {
  if (locked !== false || !verifier || typeof verifier.verify !== 'function') {
    throw new Error('Historical replay is locked');
  }
  let evidence;
  try { evidence = await verifier.verify(); } catch { throw new Error('Historical replay is locked'); }
  if (!evidence || evidence.reconciled !== true || evidence.freshnessDemonstrated !== true) {
    throw new Error('Historical replay is locked');
  }
}
