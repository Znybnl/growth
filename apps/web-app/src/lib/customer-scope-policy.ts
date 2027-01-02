/** Internal authorization contract. Inputs must come from verified server-side readers. */
export type ContactsCapability = "contacts_read" | "contacts_manage" | "contacts_import";
export type CustomerCapability = ContactsCapability | "loyalty_configure" | "loyalty_card_read" | "loyalty_stamp" | "loyalty_reward_validate" | "marketing_prepare" | "marketing_send_authorize" | "statistics_aggregate_read";
export type CustomerFeature = "contacts_standard" | "crm_import" | "loyalty" | "marketing" | "statistics";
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
  loyalty_configure: ["owner", "admin"],
  loyalty_card_read: ["owner", "admin", "manager", "cashier"],
  loyalty_stamp: ["owner", "admin", "manager", "cashier"],
  loyalty_reward_validate: ["owner", "admin", "manager", "cashier"],
  marketing_prepare: ["owner", "admin"],
  marketing_send_authorize: ["owner", "admin"],
  statistics_aggregate_read: ["owner", "admin", "manager", "analyst"],
};
const flags: Readonly<Record<CustomerCapability, CustomerFeature>> = {
  contacts_read: "contacts_standard",
  contacts_manage: "contacts_standard",
  contacts_import: "crm_import",
  loyalty_configure: "loyalty",
  loyalty_card_read: "loyalty",
  loyalty_stamp: "loyalty",
  loyalty_reward_validate: "loyalty",
  marketing_prepare: "marketing",
  marketing_send_authorize: "marketing",
  statistics_aggregate_read: "statistics",
};

/** Fail closed even when a reader returns incomplete, stale or inconsistent evidence. */
export function isCustomerAccessAllowed(
  request: CustomerAccessRequest,
  evidence: CustomerAccessEvidence | null,
  enabled: Partial<Record<CustomerFeature, boolean>>,
): boolean {
  if (!Object.prototype.hasOwnProperty.call(roles, request.capability) || !Object.prototype.hasOwnProperty.call(flags, request.capability)) return false;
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
  if (!Object.prototype.hasOwnProperty.call(flags, request.capability)) return false;
  const flag = flags[request.capability];
  if (!flag || enabled[flag] !== true) return false;
  try {
    return isCustomerAccessAllowed(request, await reader.readVerifiedEvidence(request), enabled);
  } catch {
    return false;
  }
}
