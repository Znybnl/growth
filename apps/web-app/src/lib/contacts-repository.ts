import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase";
import { resolveContactsContext } from "@/lib/customer-scope-server";
import type { ContactListRow } from "@/components/merchant/contacts-view";

export type ContactsQuery = { q: string; source: string; marketing: string; page: number; perPage: number };

export async function listContacts(query: ContactsQuery, options: { manage?: boolean; contactId?: string } = {}) {
  const context = await resolveContactsContext(options.manage ? "contacts_manage" : "contacts_read");
  if (!context) return null;
  const { data, error } = await getSupabaseAdmin().rpc("list_crm_contacts_1044", {
    p_user: context.userId, p_workspace: context.workspaceId, p_location: context.locationId, p_scope: context.scopeId,
    p_query: query.q, p_source: query.source, p_marketing: query.marketing, p_page: query.page, p_limit: query.perPage,
    p_manage: Boolean(options.manage), p_contact: options.contactId ?? null,
  });
  if (error) throw new Error("Lecture des contacts indisponible.");
  const result = data as { authorized: boolean; total: number; rows: ContactListRow[] } | null;
  if (!result?.authorized) return null;
  return { rows: result.rows, total: result.total, ...query };
}
