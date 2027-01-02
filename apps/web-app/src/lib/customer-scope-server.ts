import "server-only";

import { cache } from "react";
import { getAuthenticatedSession, type AuthenticatedMerchantRequest } from "@/lib/auth";
import { contactsSiteEnabled, isContactsPilot, isContactsRollout } from "@/lib/contacts-pilot-server";
import { authorizeCustomerScopeSnapshot } from "@/lib/customer-scope-context";
import { hasExplicitMerchantIdentity, readCustomerScopeEvidence, scopeMatchesSession, type CustomerScopeProof, type MerchantScopeContext } from "@/lib/customer-scope-evidence-server";
import type { ContactsCapability } from "@/lib/customer-scope-policy";

export async function canStartStandardContact(request: AuthenticatedMerchantRequest) {
  const { session, user } = request;
  return isContactsRollout(session.activeLocationId) && !process.env.OKADO_CRM_RECOVERY_READER &&
    Boolean(session.activeLocationId && session.workspace?.id) &&
    ["owner", "admin"].includes(session.user.role ?? "") &&
    await hasExplicitMerchantIdentity(user,session.user.id);
}

type ReadOrManage = Extract<ContactsCapability, "contacts_read" | "contacts_manage">;

export async function resolveContactsContext(capability: ContactsCapability): Promise<MerchantScopeContext | null> {
  if (capability !== "contacts_read" && capability !== "contacts_manage") return null;
  return (await getContactsAccess())?.[capability] ?? null;
}

export const getContactsAccess = cache(async function (
  request?: AuthenticatedMerchantRequest,
  proof?: CustomerScopeProof,
): Promise<Record<ReadOrManage, MerchantScopeContext | null> | null> {
  try {
    const session = request?.session ?? await getAuthenticatedSession();
    if (!contactsSiteEnabled(session?.activeLocationId)) return null;
    const access = await (proof ?? readCustomerScopeEvidence(request));
    if (!access) return null;
    const { context, snapshot } = access;
    if (!session || !scopeMatchesSession(context, session)) return null;
    if ((isContactsPilot(context.locationId) || isContactsRollout(context.locationId)) && snapshot.scopeLocationIds.some(id => id !== context.locationId)) return null;
    const allows = (capability: ReadOrManage) =>
      authorizeCustomerScopeSnapshot({ ...context, capability }, snapshot, true) ? context : null;
    return { contacts_read: allows("contacts_read"), contacts_manage: allows("contacts_manage") };
  } catch {
    return null;
  }
});
