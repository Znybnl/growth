import "server-only";
import type { AuthenticatedMerchantRequest } from "@/lib/auth";
import { getMerchantBillingSummary } from "@/lib/billing";
import { readHistoricalContacts, type HistoryQuery } from "@/lib/contacts-history-server";
import { makeContactsAnchors } from "@/lib/contacts-private-state-server";
import { contactsSiteEnabled, isContactsPilot, isContactsRollout } from "@/lib/contacts-pilot-server";
import { readCustomerScopeEvidence } from "@/lib/customer-scope-evidence-server";
import { canStartStandardContact, getContactsAccess } from "@/lib/customer-scope-server";
import { measureServerStage } from "@/lib/server-performance";

export async function readContactsList(query: HistoryQuery, request: AuthenticatedMerchantRequest) {
  const { session } = request;
  const pilot = isContactsPilot(session.activeLocationId);
  if (!contactsSiteEnabled(session.activeLocationId)) return null;
  const proof = readCustomerScopeEvidence(request);
  const permissions = measureServerStage("contacts.access", () => getContactsAccess(request, proof));
  const [access, data] = await Promise.all([
    permissions,
    measureServerStage("contacts.read", () => readHistoricalContacts(query, {
      verified: { request, proof, pilotRead: permissions.then(result => result?.contacts_read ?? null) },
      measure: measureServerStage,
    })),
  ]);
  if (!data) return null;
  const anchors = await makeContactsAnchors(data.rows.map(row => row.id), session);
  const billingActive = !pilot && !isContactsRollout(session.activeLocationId) && !getMerchantBillingSummary(session.merchant).isBillingLocked;
  return {
    data: { ...data, rows: data.rows.map((row, index) => ({ ...row, id: anchors[index] })) },
    canManage: Boolean(access?.contacts_manage) || (isContactsRollout(session.activeLocationId) && await canStartStandardContact(request)),
    canExport: billingActive && ["owner", "admin"].includes(session.user.role ?? ""),
    canLegacyExport: billingActive,
  };
}
