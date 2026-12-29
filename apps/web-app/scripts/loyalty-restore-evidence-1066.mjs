/** Read-only checklist for an operator. This module cannot change any flag or
 * attest that supplied evidence is genuine; actual recovery remains manual. */
export const REQUIRED_RESTORE_EVIDENCE = Object.freeze([
  'closedBeforeRestore', 'closedDuringRestore', 'runtimeClosedVerified',
  'backupOriginAndTimeVerified', 'externalJournalComplete',
  'identityRestrictionsReconciled', 'sessionRevocationsReconciled',
  'pilotAuthorizationsReconciled', 'acquiredRightsReconciled', 'ownerApproved',
]);
export function assessLoyaltyRestore(evidence) {
  const valid = evidence !== null && typeof evidence === 'object' && !Array.isArray(evidence);
  const missing = REQUIRED_RESTORE_EVIDENCE.filter(key => !valid || !Object.hasOwn(evidence,key) || evidence[key] !== true);
  return { canReopen: missing.length === 0, missing };
}
