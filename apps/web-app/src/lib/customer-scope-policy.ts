/** Internal authorization contract. Inputs must come from verified server-side readers. */
export type CustomerCapability = "contacts_read" | "contacts_manage" | "contacts_import";
export type CustomerFeature = "crm_ui" | "crm_import";
type Role = "owner" | "admin" | "manager" | "cashier" | "analyst";

export type CustomerAccessEvidence = {
  userId: string;
  membership: { userId: string; workspaceId: string; role: string; status: string } | null;
  location: { id: string; workspaceId: string; status: string; memberAuthorized: boolean } | null;
  scope: { id: string; workspaceId: string; status: string; locationIds: string[] } | null;
};

export type CustomerAccessRequest = {
  workspaceId: string;
  locationId: string;
  scopeId: string;
  capability: CustomerCapability;
};

const roles: Readonly<Record<CustomerCapability, readonly Role[]>> = {
  contacts_read: ["owner", "admin", "manager"],
  contacts_manage: ["owner", "admin"],
  contacts_import: ["owner", "admin"],
};
const flags: Readonly<Record<CustomerCapability, CustomerFeature>> = {
  contacts_read: "crm_ui",
  contacts_manage: "crm_ui",
  contacts_import: "crm_import",
};

/** Fail closed even when a reader returns incomplete, stale or inconsistent evidence. */
export function isCustomerAccessAllowed(
  request: CustomerAccessRequest,
  evidence: CustomerAccessEvidence | null,
  enabled: Partial<Record<CustomerFeature, boolean>>,
): boolean {
  const allowedRoles = roles[request.capability];
  const flag = flags[request.capability];
  if (!allowedRoles || !flag || enabled[flag] !== true || !evidence) return false;
  const { membership, location, scope } = evidence;
  if (!request.workspaceId || !request.locationId || !request.scopeId || !evidence.userId ||
      !membership || !location || !scope) return false;
  return membership.userId === evidence.userId && membership.status === "active" &&
    membership.workspaceId === request.workspaceId &&
    allowedRoles.includes(membership.role as Role) &&
    location.id === request.locationId && location.workspaceId === request.workspaceId &&
    location.status === "active" && location.memberAuthorized === true &&
    scope.id === request.scopeId && scope.workspaceId === request.workspaceId &&
    scope.status === "active" && Array.isArray(scope.locationIds) &&
    scope.locationIds.includes(location.id);
}

export type CustomerAccessReader = {
  readVerifiedEvidence(request: CustomerAccessRequest): Promise<CustomerAccessEvidence | null>;
};

export async function resolveCustomerAccess(
  request: CustomerAccessRequest,
  reader: CustomerAccessReader,
  enabled: Partial<Record<CustomerFeature, boolean>>,
): Promise<boolean> {
  // An inactive or unknown capability must not trigger an evidence lookup.
  // In particular, a disabled CRM must not contact a future data adapter.
  const flag = flags[request.capability];
  if (!flag || enabled[flag] !== true) return false;
  try {
    return isCustomerAccessAllowed(request, await reader.readVerifiedEvidence(request), enabled);
  } catch {
    return false;
  }
}
