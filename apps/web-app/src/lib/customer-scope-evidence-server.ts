import "server-only";

import { cache } from "react";
import { getAuthenticatedSession, type AuthenticatedMerchantRequest } from "@/lib/auth";
import type { CustomerScopeSnapshot } from "@/lib/customer-scope-context";
import { getSupabaseAdmin } from "@/lib/supabase";
import { createAppRouterSupabaseServerClient } from "@/lib/supabase-server";
import { getVerifiedTeamMerchantUserId } from "@/lib/team-identity-server";

export type MerchantScopeContext = { workspaceId: string; locationId: string; scopeId: string; userId: string };
export type CustomerScopeProof = Promise<{ context: MerchantScopeContext; snapshot: CustomerScopeSnapshot } | null>;

type MembershipRow = {
  workspace_id: string;
  merchant_user_id: string;
  role: string;
  status: string;
  members: { merchant_id: string }[];
  member_count: { count: number }[];
};
type ScopeLink = {
  scope_id: string;
  scope: {
    id: string;
    workspace_id: string;
    status: string;
    sites: { location_id: string }[];
    site_count: { count: number }[];
  } | null;
};

export function scopeMatchesSession(context: MerchantScopeContext, session: AuthenticatedMerchantRequest["session"]) {
  return context.workspaceId === session.workspace?.id && context.userId === session.user.id && context.locationId === session.activeLocationId;
}

export async function readExplicitMerchantUserId(user: AuthenticatedMerchantRequest["user"]): Promise<unknown> {
  return user.app_metadata?.merchant_user_id ??
    (process.env.OKADO_TEAMS_ENABLED === "true" ? await getVerifiedTeamMerchantUserId(user) : null);
}

export async function hasExplicitMerchantIdentity(user: AuthenticatedMerchantRequest["user"], merchantUserId: string) {
  return (await readExplicitMerchantUserId(user)) === merchantUserId;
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
    if (!await hasExplicitMerchantIdentity(auth,userId)) return null;
    const db = getSupabaseAdmin();
    const now = new Date().toISOString();
    const [membership, location, activeLinks] = await Promise.all([
      db.from("merchant_workspace_memberships")
        .select("workspace_id,merchant_user_id,role,status,members:merchant_membership_locations(merchant_id),member_count:merchant_membership_locations(count)")
        .eq("workspace_id", workspaceId).eq("merchant_user_id", userId)
        .limit(1001, { referencedTable: "members" }).maybeSingle<MembershipRow>(),
      db.from("merchants").select("id,workspace_id,location_status")
        .eq("id", locationId).eq("workspace_id", workspaceId).maybeSingle(),
      db.from("customer_scope_locations").select(`
        scope_id,
        scope:customer_scopes!customer_scope_locations_scope_fk_1022(
          id,workspace_id,status,
          sites:customer_scope_locations!customer_scope_locations_scope_fk_1022(location_id),
          site_count:customer_scope_locations!customer_scope_locations_scope_fk_1022(count)
        )
      `)
        .eq("workspace_id", workspaceId).eq("location_id", locationId)
        .lte("valid_from", now).or(`valid_until.is.null,valid_until.gt.${now}`).limit(2)
        .limit(1001, { referencedTable: "scope.sites" }).overrideTypes<ScopeLink[], { merge: false }>(),
    ]);
    if (membership.error || location.error || activeLinks.error || !membership.data || !location.data || activeLinks.data?.length !== 1) return null;
    const { scope_id: scopeId, scope } = activeLinks.data[0];
    const { members, member_count: memberCount } = membership.data;
    if (!scope || scope.id !== scopeId || !Array.isArray(scope.sites) || !Array.isArray(members)) return null;
    const authorizedLocationIds = members.map(row => row.merchant_id);
    const scopeLocationIds = scope.sites.map(row => row.location_id);
    const context = { workspaceId, locationId, scopeId, userId };
    const snapshot = {
      evidence: {
        userId,
        membership: { userId: membership.data.merchant_user_id, workspaceId: membership.data.workspace_id, role: membership.data.role, status: membership.data.status },
        location: { id: location.data.id, workspaceId: location.data.workspace_id, status: location.data.location_status, memberAuthorized: authorizedLocationIds.includes(locationId) },
        scope: { id: scope.id, workspaceId: scope.workspace_id, status: scope.status, locationIds: scopeLocationIds },
      },
      scopeLocationIds,
      authorizedLocationIds,
      scopeLocationsComplete: scope.site_count?.[0]?.count === scope.sites.length,
      authorizedLocationsComplete: memberCount?.[0]?.count === members.length,
    };
    return { context, snapshot };
  } catch {
    return null;
  }
});
