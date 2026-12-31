import "server-only";
import type { AuthenticatedMerchantRequest } from "@/lib/auth";
import { getContactsAccess } from "@/lib/customer-scope-server";
import { isContactsPilot } from "@/lib/contacts-pilot-server";
import { resolveLoyaltyContext } from "@/lib/loyalty-scope-server";
import { readAuthorizedLoyaltyCard } from "@/lib/contacts-loyalty-card-server-b2";
import { readHistoricalContacts, type HistoryQuery } from "@/lib/contacts-history-server";
import { measureServerStage } from "@/lib/server-performance";

export async function readContactCard(request: AuthenticatedMerchantRequest, anchor: string, page: number, perPage: number) {
  const pilot = isContactsPilot();
  const [rights, loyalty] = await Promise.all([
    pilot ? getContactsAccess(request) : null,
    measureServerStage("contacts.loyalty-access", () => resolveLoyaltyContext("loyalty_card_read", request)),
  ]);
  const contacts = rights?.contacts_read;
  if (pilot && (!contacts || !loyalty || loyalty.scopeId !== contacts.scopeId || loyalty.userId !== contacts.userId ||
      loyalty.workspaceId !== contacts.workspaceId || loyalty.locationId !== contacts.locationId)) return null;
  const card = await measureServerStage("contacts.rpc", () => readAuthorizedLoyaltyCard(anchor, loyalty, page, perPage));
  return card?.cardOnly ? card.data : null;
}

export function readContactDetail(request: AuthenticatedMerchantRequest, query: HistoryQuery) {
  return readHistoricalContacts(query, { measure: measureServerStage, verified: {
    request, pilotRead: isContactsPilot() ? getContactsAccess(request).then(access => access?.contacts_read ?? null) : null,
  } });
}
