import { canAccessMerchantRole } from "@/lib/merchant-access";
import type { MerchantWorkspaceRole } from "@/lib/types";

const manageableRoles: Record<"owner" | "admin", readonly MerchantWorkspaceRole[]> = {
  owner: ["admin", "manager", "cashier", "analyst"],
  admin: ["manager", "cashier", "analyst"],
};

/** Inputs are server-verified facts, never a permission supplied by a client. */
export function canManageTeamAccess(input: {
  actorId: string;
  targetUserId: string | null;
  /** Required for an invitation whose recipient has no resolved merchant user. */
  recipientIsActor: boolean | null;
  actorRole: MerchantWorkspaceRole | undefined;
  currentRole: MerchantWorkspaceRole | null;
  requestedRole: MerchantWorkspaceRole | null;
  actorLocations: readonly string[];
  targetLocations: readonly string[];
  requestedLocations: readonly string[];
}): boolean {
  const { actorId, targetUserId, recipientIsActor, actorRole, currentRole, requestedRole, actorLocations, targetLocations, requestedLocations } = input;
  if (!actorId || recipientIsActor === true || (targetUserId !== null && (!targetUserId || actorId === targetUserId)) ||
      (targetUserId === null && recipientIsActor !== false) ||
      !canAccessMerchantRole(actorRole, ["owner", "admin"]) || !actorRole || !(actorRole in manageableRoles)) return false;
  const allowed = manageableRoles[actorRole as "owner" | "admin"];
  if ((!currentRole && !requestedRole) || (currentRole && !allowed.includes(currentRole)) ||
      (requestedRole && !allowed.includes(requestedRole))) return false;
  if (!Array.isArray(actorLocations) || !Array.isArray(targetLocations) || !Array.isArray(requestedLocations)) return false;
  if (requestedRole && requestedLocations.length === 0) return false;
  return [...targetLocations, ...requestedLocations].every(id => typeof id === "string" && id.trim().length > 0 && actorLocations.includes(id));
}
