import "server-only";
import type { AuthenticatedMerchantRequest } from "@/lib/auth";
import { readCustomerScopeEvidence } from "@/lib/customer-scope-evidence-server";
import { getContactsAccess } from "@/lib/customer-scope-server";
import { isContactsPilot } from "@/lib/contacts-pilot-server";
import { resolveLoyaltyContext } from "@/lib/loyalty-scope-server";
import { readAuthorizedLoyaltyCard } from "@/lib/contacts-loyalty-card-server-b2";
import { readHistoricalContacts, type HistoryQuery } from "@/lib/contacts-history-server";
import { measureServerStage } from "@/lib/server-performance";

export async function readContactCard(request: AuthenticatedMerchantRequest, anchor: string, page: number, perPage: number) {
  const pilot = isContactsPilot(request.session.activeLocationId);
  const proof = pilot ? readCustomerScopeEvidence(request) : undefined;
  const [rights, loyalty] = await Promise.all([
    pilot ? getContactsAccess(request, proof) : null,
    measureServerStage("contacts.loyalty-access", () => resolveLoyaltyContext("loyalty_card_read", request, proof)),
  ]);
  const contacts = rights?.contacts_read;
  if (pilot && (!contacts || !loyalty || loyalty.scopeId !== contacts.scopeId || loyalty.userId !== contacts.userId ||
      loyalty.workspaceId !== contacts.workspaceId || loyalty.locationId !== contacts.locationId)) return null;
  const card = await measureServerStage("contacts.rpc", () => readAuthorizedLoyaltyCard(anchor, loyalty, page, perPage));
  return card?.cardOnly ? card.data : null;
}

export function readContactDetail(request: AuthenticatedMerchantRequest, query: HistoryQuery) {
  const proof = isContactsPilot(request.session.activeLocationId) ? readCustomerScopeEvidence(request) : undefined;
  return readHistoricalContacts(query, { measure: measureServerStage, verified: {
    request, proof, pilotRead: proof ? getContactsAccess(request, proof).then(access => access?.contacts_read ?? null) : null,
  } });
}
