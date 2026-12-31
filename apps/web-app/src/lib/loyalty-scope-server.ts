import "server-only";

import { cache } from "react";
import type { AuthenticatedMerchantRequest } from "@/lib/auth";
import { readCustomerScopeEvidence, scopeMatchesSession, type CustomerScopeProof, type MerchantScopeContext } from "@/lib/customer-scope-evidence-server";
import { isCustomerAccessAllowed } from "@/lib/customer-scope-policy";
import { getSupabaseAdmin } from "@/lib/supabase";

type LoyaltyCapability = "loyalty_configure" | "loyalty_card_read" | "loyalty_stamp" | "loyalty_reward_validate" | "statistics_aggregate_read";

/** Resolve selectors only from the verified session and authoritative database rows.
 * No result or permission is cached across requests. Fail closed on partial reads.
 */
export function resolveLoyaltyContext(capability: LoyaltyCapability = "loyalty_configure", request?: AuthenticatedMerchantRequest, proof?: CustomerScopeProof): Promise<MerchantScopeContext | null> {
  return resolveForRequest(capability, request, proof);
}

const resolveForRequest = cache(async function (capability: LoyaltyCapability, request?: AuthenticatedMerchantRequest, proof?: CustomerScopeProof): Promise<MerchantScopeContext | null> {
  if (process.env.OKADO_LOYALTY_ENABLED !== "true" || (capability === "statistics_aggregate_read" && process.env.OKADO_CUSTOMER_STATISTICS_ENABLED !== "true")) return null;
  try {
    const access = await (proof ?? readCustomerScopeEvidence(request));
    if (!access) return null;
    const { context, snapshot } = access;
    if (request && !scopeMatchesSession(context, request.session)) return null;
    if (!snapshot.scopeLocationsComplete || !snapshot.authorizedLocationsComplete ||
        snapshot.scopeLocationIds.length === 0 || snapshot.scopeLocationIds.some(id => !snapshot.authorizedLocationIds.includes(id))) return null;
    if (!isCustomerAccessAllowed({ ...context, capability }, snapshot.evidence, { loyalty: true, statistics: true })) return null;
    // Navigation and server entry point gate; transactional RPCs must recheck.
    return await isLoyaltyPilotAllowed(context) ? context : null;
  } catch {
    return null;
  }
});

const isLoyaltyPilotAllowed = cache(async ({ workspaceId, locationId, scopeId }: MerchantScopeContext) => {
  const pilot = await getSupabaseAdmin().rpc("loyalty_pilot_site_allowed_1066", {
    p_workspace: workspaceId, p_scope: scopeId, p_location: locationId, p_read_only: false,
  });
  return !pilot.error && pilot.data === true;
});
