import { notFound } from "next/navigation";
import { ContactsUnifiedView } from "@/components/merchant/contacts-unified-view";
import { parseContactsQuery } from "@/lib/contacts-query.mjs";
import { readHistoricalContacts } from "@/lib/contacts-history-server";
import { resolveContactsContext } from "@/lib/customer-scope-server";
import { getAuthenticatedSession } from "@/lib/auth";
import { contactsSiteEnabled, isContactsPilot } from "@/lib/contacts-pilot-server";
import { getMerchantBillingSummary } from "@/lib/billing";
import { makeContactsAnchors, readContactsSearch } from "@/lib/contacts-private-state-server";
import { after } from "next/server";
import { wakeContactsProjection } from "@/lib/contacts-projection-wake-server";

export const dynamic = "force-dynamic";

export default async function ContactsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const session = await getAuthenticatedSession();
  if (!contactsSiteEnabled(session?.activeLocationId)) notFound();
  const raw = await searchParams;
  if (raw.q !== undefined) notFound();
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) for (const item of Array.isArray(value) ? value : value === undefined ? [] : [value]) params.append(key, item);
  let query;
  try { query = parseContactsQuery(params); } catch { notFound(); }
  const search=await readContactsSearch();
  if (search === null) return <div role="alert" className="rounded border border-fog p-5 text-sm">La recherche précédente n’est plus disponible.<form action="/contacts/filter" method="post"><button type="submit" className="mt-3 underline">Commencer une nouvelle recherche</button></form></div>;
  query.q=search;
  let data;
  try { data = await readHistoricalContacts(query); }
  catch { return <div role="alert" className="rounded border border-fog p-5 text-sm">La lecture des contacts est momentanément indisponible. Réessayez dans quelques instants.</div>; }
  if (!data) notFound();
  try {
    const anchors=await makeContactsAnchors(data.rows.map(row=>row.id));
    data={...data,rows:data.rows.map((row,index)=>({...row,id:anchors[index]}))};
  } catch { return <div role="alert" className="rounded border border-fog p-5 text-sm">La lecture des contacts est momentanément indisponible.</div>; }
  const context = await resolveContactsContext("contacts_manage");
  if (!isContactsPilot() && process.env.OKADO_CONTACTS_PROJECTION_WAKE_ENABLED === "true" && session?.activeLocationId) {
    const locationId=session.activeLocationId;
    try { after(()=>wakeContactsProjection(locationId)); } catch { /* A later request can retry. */ }
  }
  const canManage=Boolean(context), billingActive=Boolean(session && !getMerchantBillingSummary(session.merchant).isBillingLocked);
  const canExport=Boolean(session && ["owner","admin"].includes(session.user.role ?? "") && billingActive);
  const editorAction=process.env.OKADO_CONTACTS_PROJECTED_READ_ENABLED === "true" ? "/contacts/create" : undefined;
  return <ContactsUnifiedView data={data} query={query} canManage={canManage} canExport={canExport} canLegacyExport={billingActive} editorAction={editorAction} />;
}
