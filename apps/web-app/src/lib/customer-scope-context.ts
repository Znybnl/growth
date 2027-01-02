import { isCustomerAccessAllowed, type CustomerAccessEvidence, type ContactsCapability } from "@/lib/customer-scope-policy";

/** CRM contacts currently have scope, but no per-location provenance. */
export type CustomerScopeSnapshot = {
  evidence: CustomerAccessEvidence;
  scopeLocationIds: string[];
  authorizedLocationIds: string[];
  scopeLocationsComplete: boolean;
  authorizedLocationsComplete: boolean;
};

export function authorizeCustomerScopeSnapshot(
  context: { workspaceId: string; locationId: string; scopeId: string; capability: ContactsCapability },
  snapshot: CustomerScopeSnapshot | null,
  enabled: boolean,
): boolean {
  if (!snapshot || !snapshot.scopeLocationsComplete || !snapshot.authorizedLocationsComplete) return false;
  const { scopeLocationIds, authorizedLocationIds } = snapshot;
  // A contact may have been collected while a site was associated historically.
  if (!Array.isArray(scopeLocationIds) || !Array.isArray(authorizedLocationIds) ||
      scopeLocationIds.length === 0 || !scopeLocationIds.includes(context.locationId) ||
      scopeLocationIds.some(id => !id || !authorizedLocationIds.includes(id))) return false;
  return isCustomerAccessAllowed(context, snapshot.evidence, { contacts_standard: enabled, crm_import: false });
}
