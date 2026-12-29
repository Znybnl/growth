import { notFound } from "next/navigation";
import { ContactsUnifiedView } from "@/components/merchant/contacts-unified-view";
import { parseContactsQuery } from "@/lib/contacts-query.mjs";
import { readHistoricalContacts } from "@/lib/contacts-history-server";
import { resolveContactsContext } from "@/lib/customer-scope-server";
import { getAuthenticatedSession } from "@/lib/auth";
import { getMerchantBillingSummary } from "@/lib/billing";

export const dynamic = "force-dynamic";

export default async function ContactsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) for (const item of Array.isArray(value) ? value : value === undefined ? [] : [value]) params.append(key, item);
  let query;
  try { query = parseContactsQuery(params); } catch { notFound(); }
  let data;
  try { data = await readHistoricalContacts(query); }
  catch { return <div role="alert" className="rounded border border-fog p-5 text-sm">La lecture des contacts est momentanément indisponible. Réessayez dans quelques instants.</div>; }
  if (!data) notFound();
  const [context,session] = await Promise.all([resolveContactsContext("contacts_manage"),getAuthenticatedSession()]);
  const canManage=Boolean(context), billingActive=Boolean(session && !getMerchantBillingSummary(session.merchant).isBillingLocked);
  const canExport=Boolean(session && ["owner","admin"].includes(session.user.role ?? "") && billingActive);
  return <ContactsUnifiedView data={data} query={query} canManage={canManage} canExport={canExport} canLegacyExport={billingActive} />;
}
