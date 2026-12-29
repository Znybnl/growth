import { notFound } from "next/navigation";
import { ContactsView } from "@/components/merchant/contacts-view";
import { parseContactsQuery } from "@/lib/contacts-query.mjs";
import { listContacts } from "@/lib/contacts-repository";
import { resolveContactsContext } from "@/lib/customer-scope-server";

export const dynamic = "force-dynamic";

export default async function ContactsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) for (const item of Array.isArray(value) ? value : value === undefined ? [] : [value]) params.append(key, item);
  let query;
  try { query = parseContactsQuery(params); } catch { notFound(); }
  const data = await listContacts(query);
  if (!data) notFound();
  const canManage = Boolean(await resolveContactsContext("contacts_manage"));
  return <ContactsView data={data} canManage={canManage} canCreate={canManage} />;
}
