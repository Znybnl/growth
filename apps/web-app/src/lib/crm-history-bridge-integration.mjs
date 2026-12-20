import { deriveErasureTokens } from './crm-history-erasure-postgres.mjs';
import { historyReplayDisposition, recordErasure } from './crm-history-erasure-guard.mjs';
import { planHistoricalBridge } from './crm-history-dry-run.mjs';
import { reconcileRestoredErasureJournal } from './crm-history-erasure-recovery.mjs';

// Server-only contract. No production reader, writer or route is connected.
// The return value deliberately contains no address, source ID or token.
export async function inspectHistoricalSource({reader,sourceId,guard,tokenKey}) {
  let source;
  try { source = await reader.read(sourceId); } catch { throw new Error('Historical source unavailable'); }
  if (!source) return {state:'hold_inactive_or_missing'};
  if (source.fact?.id !== sourceId) return {state:'hold_inconsistent_source'};
  const plan = planHistoricalBridge({facts:[source.fact],associations:source.associations});
  const action = plan.actions[0];
  if (!action || action.reason) return {state:'hold_unverified_source'};
  let tokens;
  try { tokens = deriveErasureTokens({key:tokenKey,workspaceId:action.workspaceId,scopeId:action.scopeId,sourceId,email:source.fact.email}); }
  catch { return {state:'hold_unverified_source'}; }
  const disposition = historyReplayDisposition({guard,sourceState:'active',workspaceId:action.workspaceId,scopeId:action.scopeId,...tokens});
  if (disposition !== 'candidate_only') return {state:disposition};
  // A single-source read cannot prove the absence of collisions, deletions or
  // changes elsewhere. No input parameter can override this hold.
  return {state:'hold_collision_reconciliation'};
}

// Trusted adapters must read the real locked target and perform a conditional,
// transactional delete against the supplied version. Nothing is connected to
// production. A failed delete leaves the erasure barrier in place for retry.
export async function eraseWithJournal({targetReader,deleteIfUnchanged,journalStore,watermarkStore,integrityKey,tokenKey,sourceId}) {
  let target;
  try { target = await targetReader.read(sourceId); } catch { throw new Error('Erasure target unavailable'); }
  if (!target || target.sourceId !== sourceId || typeof target.version !== 'string' || !target.version) throw new Error('Erasure target unverified');
  let tokens;
  try { tokens = deriveErasureTokens({key:tokenKey,workspaceId:target.workspaceId,scopeId:target.scopeId,sourceId,email:target.email}); }
  catch { throw new Error('Erasure target unverified'); }
  const recordedRevision = await recordErasure({journalStore,watermarkStore,integrityKey,workspaceId:target.workspaceId,scopeId:target.scopeId,...tokens});
  let deleted;
  try { deleted = await deleteIfUnchanged({sourceId,workspaceId:target.workspaceId,scopeId:target.scopeId,version:target.version,recordedRevision}); }
  catch { throw new Error('Erasure not confirmed'); }
  if (deleted !== true) throw new Error('Erasure not confirmed');
  return {state:'erased'};
}

// Secondary witness commits its event and authenticated head in one transaction.
// The primary is reconciled before a trusted conditional deletion can execute.
// The database deletion adapter is not yet connected to production.
export async function eraseWithSecondaryWitness({targetReader,deleteIfUnchanged,witness,primary,integrityKey,tokenKey,sourceId,operationId}) {
  let target;
  try { target = await targetReader.read(sourceId); } catch { throw new Error('Erasure target unavailable'); }
  if (!target || target.sourceId !== sourceId || typeof target.version !== 'string' || !target.version) throw new Error('Erasure target unverified');
  let tokens;
  try { tokens = deriveErasureTokens({key:tokenKey,workspaceId:target.workspaceId,scopeId:target.scopeId,sourceId,email:target.email}); }
  catch { throw new Error('Erasure target unverified'); }
  const before = await witness.read();
  await witness.appendAndSeal({operationId,workspaceId:target.workspaceId,scopeId:target.scopeId,...tokens,expectedHead:before.head});
  const sealed = await witness.read();
  await reconcileRestoredErasureJournal({primary,archive:{read:async()=>(await witness.read()).journal},protectedHead:sealed.head,integrityKey});
  const latest = await witness.read();
  if (latest.head.revision !== sealed.head.revision || latest.head.tag !== sealed.head.tag) throw new Error('Erasure journal changed during reconciliation');
  let deleted;
  try { deleted = await deleteIfUnchanged({sourceId,workspaceId:target.workspaceId,scopeId:target.scopeId,version:target.version,recordedRevision:sealed.head.revision}); }
  catch { throw new Error('Erasure not confirmed'); }
  if (deleted !== true) throw new Error('Erasure not confirmed');
  return {state:'erased'};
}
