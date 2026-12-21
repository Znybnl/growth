import type { MerchantWorkspaceRole } from "@/lib/types";

export function canAccessMerchantRole(
  role: MerchantWorkspaceRole | undefined,
  allowed: MerchantWorkspaceRole[],
) {
  return role !== undefined && allowed.includes(role);
}

export function assertMerchantRole(
  role: MerchantWorkspaceRole | undefined,
  allowed: MerchantWorkspaceRole[],
) {
  if (!canAccessMerchantRole(role, allowed)) {
    throw new Error("Votre rôle ne permet pas cette action.");
  }
}
