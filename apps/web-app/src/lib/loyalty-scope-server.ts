import "server-only";

import { cache } from "react";
import { getAuthenticatedSession } from "@/lib/auth";
import { isCustomerAccessAllowed } from "@/lib/customer-scope-policy";
import { getSupabaseAdmin } from "@/lib/supabase";
import { createAppRouterSupabaseServerClient } from "@/lib/supabase-server";
import { getVerifiedTeamMerchantUserId } from "@/lib/team-identity-server";

type ScopeContext = { workspaceId: string; locationId: string; scopeId: string; userId: string };
type LoyaltyCapability = "loyalty_configure" | "loyalty_card_read" | "loyalty_stamp" | "loyalty_reward_validate" | "statistics_aggregate_read";

/** Resolve selectors only from the verified session and authoritative database rows.
 * No result or permission is cached across requests. Fail closed on partial reads.
 */
export function resolveLoyaltyContext(capability: LoyaltyCapability = "loyalty_configure"): Promise<ScopeContext | null> {
  return resolveForRequest(capability);
}

const resolveForRequest = cache(async function (capability: LoyaltyCapability): Promise<ScopeContext | null> {
  if (process.env.OKADO_LOYALTY_ENABLED !== "true" || (capability === "statistics_aggregate_read" && process.env.OKADO_CUSTOMER_STATISTICS_ENABLED !== "true")) return null;
  try {
    const verified = await readScopeEvidence();
    if (!verified) return null;
    const { context, evidence } = verified;
    if (!isCustomerAccessAllowed({ ...context, capability }, evidence, { loyalty: true, statistics: true })) return null;
    return await isPilotSiteAllowed(context.workspaceId, context.scopeId, context.locationId) ? context : null;
  } catch {
    return null;
  }
});

// These reads describe the same verified session for every capability in this render.
const readScopeEvidence = cache(async function () {
  const session = await getAuthenticatedSession();
  const workspaceId = session?.workspace?.id;
  const locationId = session?.activeLocationId;
  const userId = session?.user.id;
  if (!workspaceId || !locationId || !userId) return null;
  // The legacy session resolver can fall back to an email match. Require an
  // explicit, server-managed Auth-to-merchant link for the customer scope.
  const auth = await (await createAppRouterSupabaseServerClient()).auth.getUser();
  if (auth.error || !auth.data.user) return null;
  const linkedUserId = auth.data.user.app_metadata?.merchant_user_id ??
    (process.env.OKADO_TEAMS_ENABLED === "true" ? await getVerifiedTeamMerchantUserId(auth.data.user) : null);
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
  if (locations.count === null || locations.count !== locations.data.length || members.count === null || members.count !== members.data.length || scopeLocationIds.length === 0 || scopeLocationIds.some(id => !authorizedLocationIds.includes(id))) return null;
  return {
    context: { workspaceId, locationId, scopeId, userId },
    evidence: {
      userId,
      membership: { userId: membership.data.merchant_user_id, workspaceId: membership.data.workspace_id, role: membership.data.role, status: membership.data.status },
      location: { id: location.data.id, workspaceId: location.data.workspace_id, status: location.data.location_status, memberAuthorized: authorizedLocationIds.includes(locationId) },
      scope: { id: scope.data.id, workspaceId: scope.data.workspace_id, status: scope.data.status, locationIds: scopeLocationIds },
    },
  };
});

// Navigation and server entry point gate; transactional RPCs must recheck.
const isPilotSiteAllowed = cache(async function (workspaceId: string, scopeId: string, locationId: string) {
  const pilot = await getSupabaseAdmin().rpc("loyalty_pilot_site_allowed_1066", {
    p_workspace: workspaceId, p_scope: scopeId, p_location: locationId, p_read_only: false,
  });
  return !pilot.error && pilot.data === true;
});
