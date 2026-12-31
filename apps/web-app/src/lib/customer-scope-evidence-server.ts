import "server-only";

import { cache } from "react";
import { getAuthenticatedSession, type AuthenticatedMerchantRequest } from "@/lib/auth";
import type { CustomerScopeSnapshot } from "@/lib/customer-scope-context";
import { getSupabaseAdmin } from "@/lib/supabase";
import { createAppRouterSupabaseServerClient } from "@/lib/supabase-server";
import { getVerifiedTeamMerchantUserId } from "@/lib/team-identity-server";

export type MerchantScopeContext = { workspaceId: string; locationId: string; scopeId: string; userId: string };
export type CustomerScopeProof = Promise<{ context: MerchantScopeContext; snapshot: CustomerScopeSnapshot } | null>;

export function scopeMatchesSession(context: MerchantScopeContext, session: AuthenticatedMerchantRequest["session"]) {
  return context.workspaceId === session.workspace?.id && context.userId === session.user.id && context.locationId === session.activeLocationId;
}

// Fresh authoritative rows, reused only inside the current render or request.
export const readCustomerScopeEvidence = cache(async function(request?: AuthenticatedMerchantRequest): CustomerScopeProof {
  try {
    const session = request?.session ?? await getAuthenticatedSession();
    const workspaceId = session?.workspace?.id;
    const locationId = session?.activeLocationId;
    const userId = session?.user.id;
    if (!workspaceId || !locationId || !userId) return null;
    // The legacy session resolver can fall back to an email match. CRM must
    // instead require an explicit, server-managed Auth-to-merchant link.
    const verified = request ? { data: { user: request.user }, error: null }
      : await (await createAppRouterSupabaseServerClient()).auth.getUser();
    const auth = verified.data.user;
    if (verified.error || !auth) return null;
    const linkedUserId = auth.app_metadata?.merchant_user_id ??
      (process.env.OKADO_TEAMS_ENABLED === "true" ? await getVerifiedTeamMerchantUserId(auth) : null);
    if (linkedUserId !== userId) return null;
    const db = getSupabaseAdmin();
    const now = new Date().toISOString();
    const [membership, location, activeLinks] = await Promise.all([
      db.from("merchant_workspace_memberships").select("id,workspace_id,merchant_user_id,role,status")
        .eq("workspace_id", workspaceId).eq("merchant_user_id", userId).maybeSingle(),
      db.from("merchants").select("id,workspace_id,location_status")
        .eq("id", locationId).eq("workspace_id", workspaceId).maybeSingle(),
      db.from("customer_scope_locations").select("scope_id")
        .eq("workspace_id", workspaceId).eq("location_id", locationId)
        .lte("valid_from", now).or(`valid_until.is.null,valid_until.gt.${now}`).limit(2),
    ]);
    if (membership.error || location.error || activeLinks.error || !membership.data || !location.data || activeLinks.data?.length !== 1) return null;
    const scopeId = activeLinks.data[0].scope_id as string;
    const [scope, members, locations] = await Promise.all([
      db.from("customer_scopes").select("id,workspace_id,status")
        .eq("workspace_id", workspaceId).eq("id", scopeId).maybeSingle(),
      db.from("merchant_membership_locations").select("merchant_id", { count: "exact" })
        .eq("membership_id", membership.data.id).limit(1001),
      db.from("customer_scope_locations").select("location_id", { count: "exact" })
        .eq("workspace_id", workspaceId).eq("scope_id", scopeId).limit(1001),
    ]);
    if (scope.error || members.error || locations.error || !scope.data || !members.data || !locations.data) return null;
    const authorizedLocationIds = members.data.map(row => row.merchant_id as string);
    const scopeLocationIds = locations.data.map(row => row.location_id as string);
    const context = { workspaceId, locationId, scopeId, userId };
    const snapshot = {
      evidence: {
        userId,
        membership: { userId: membership.data.merchant_user_id, workspaceId: membership.data.workspace_id, role: membership.data.role, status: membership.data.status },
        location: { id: location.data.id, workspaceId: location.data.workspace_id, status: location.data.location_status, memberAuthorized: authorizedLocationIds.includes(locationId) },
        scope: { id: scope.data.id, workspaceId: scope.data.workspace_id, status: scope.data.status, locationIds: scopeLocationIds },
      },
      scopeLocationIds,
      authorizedLocationIds,
      scopeLocationsComplete: locations.count !== null && locations.count === locations.data.length,
      authorizedLocationsComplete: members.count !== null && members.count === members.data.length,
    };
    return { context, snapshot };
  } catch {
    return null;
  }
});
