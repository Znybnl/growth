import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader, SectionCard } from "@/components/ui/workspace";
import { listContacts } from "@/lib/contacts-repository";
import { readHistoricalContacts } from "@/lib/contacts-history-server";
import { ContactsUnifiedDetail } from "@/components/merchant/contacts-unified-detail";
import { resolveLoyaltyContext } from "@/lib/loyalty-scope-server";
import { readContactsAnchor } from "@/lib/contacts-private-state-server";
import { parseContactsQuery } from "@/lib/contacts-query.mjs";
import { readContactsLoyaltySummary } from "@/lib/contacts-loyalty-summary-server";
import { mergeContactsLoyaltyHistory } from "@/lib/contacts-loyalty-history";
import { ContactEditor } from "@/components/merchant/contact-editor";
import { readManualEditor } from "@/lib/contacts-manual-reader-b2";
import { readAuthorizedLoyaltyCard } from "@/lib/contacts-loyalty-card-server-b2";
import { readHistoryFilter } from "@/lib/contacts-history-filters";
import { resolveContactsContext } from "@/lib/customer-scope-server";
import { getAuthenticatedSession } from "@/lib/auth";
import { contactsSiteEnabled, isContactsPilot } from "@/lib/contacts-pilot-server";

export const dynamic = "force-dynamic";
export default async function ContactDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{page?:string;source?:string;marketing?:string;sort?:string;back_page?:string;per_page?:string;saved?:string;event?:string;back_row?:string}> }) {
  const session = await getAuthenticatedSession();
  if (!contactsSiteEnabled(session?.activeLocationId)) notFound();
  const pilot = isContactsPilot();
  const { id } = await params;
  if (id.startsWith("p1_")) {
    const anchor=await readContactsAnchor(id);
    if (!anchor || !(pilot ? ["crm:","loyalty:"] : ["legacy:","crm:","loyalty:"]).some(prefix=>anchor.startsWith(prefix))) notFound();
    const rawParams=await searchParams;
    const raw=rawParams.page ?? "1",event=readHistoryFilter(rawParams.event),returnRow=rawParams.back_row;
    if (!/^[1-9]\d{0,4}$/.test(raw) || !event || (returnRow!==undefined && (typeof returnRow!=="string" || !/^[1-9]\d{0,2}$/.test(returnRow)))) notFound();
    let returnParams="";
    try {
      const allowed=new Set(['page','source','marketing','sort','back_page','per_page','saved','event','back_row']);
      if (Object.keys(rawParams).some(key=>!allowed.has(key)) || (rawParams.saved !== undefined && rawParams.saved !== "1")) notFound();
      const back=new URLSearchParams();
      for (const key of ['source','marketing','sort','per_page'] as const) if (rawParams[key] !== undefined) back.set(key,rawParams[key]);
      if (rawParams.back_page !== undefined) back.set('page',rawParams.back_page);
      parseContactsQuery(back);
      returnParams=back.toString();
    } catch { notFound(); }
    const page=Number(raw), perPage=25;
    if (anchor.startsWith("loyalty:")) {
      const contacts = pilot ? await resolveContactsContext("contacts_read") : null;
      if (pilot && !contacts) notFound();
      const context=await resolveLoyaltyContext("loyalty_card_read");
      if (contacts && (!context || context.scopeId !== contacts.scopeId || context.userId !== contacts.userId ||
        context.workspaceId !== contacts.workspaceId || context.locationId !== contacts.locationId)) notFound();
      const card=await readAuthorizedLoyaltyCard(anchor,context,page,perPage).catch(()=>null);
      if (!card?.cardOnly) notFound();
      const matching=event==="all" || event==="loyalty";
      const cardData={...card.data,detailFilters:true,...(pilot && {independentOnly:true}),...(!matching && {history:[],historyTotal:0})};
      return <ContactsUnifiedDetail data={cardData} id={id} page={page} perPage={perPage} event={event}
        canUseCheckout={!pilot && process.env.OKADO_LOYALTY_CHECKOUT_ENABLED === "true"} returnParams={returnParams} returnRow={returnRow} />;
    }
    let data;
    try { data=await readHistoricalContacts({q:"",page,perPage,anchor,event}); }
    catch { return <div role="alert" className="rounded border border-fog p-5 text-sm">La fiche est momentanément indisponible.</div>; }
    if (!data) notFound();
    if (!data.rows[0]) {
      if (data.partial) return <div role="status" className="rounded border border-amber-300 bg-amber-50 p-5 text-sm">Certaines données ne sont pas accessibles. Réessayez plus tard.</div>;
      notFound();
    }
    const loyaltyContext=(process.env.OKADO_LOYALTY_CHECKOUT_ENABLED === "true" || process.env.OKADO_CONTACTS_LOYALTY_SUMMARY_ENABLED === "true") ? await resolveLoyaltyContext("loyalty_card_read") : null;
    const canUseCheckout=!pilot && process.env.OKADO_LOYALTY_CHECKOUT_ENABLED === "true" && Boolean(loyaltyContext);
    // A visual email group may represent different people. Until a dedicated
    // per-identity presentation exists, show loyalty only for one source.
    const loyaltyEligible=!data.detailFilters && data.rows[0].sources===1 && loyaltyContext && process.env.OKADO_CONTACTS_LOYALTY_SUMMARY_ENABLED === "true";
    let fullHistory=null;
    if (loyaltyEligible && data.historyTotal<=100) {
      try { fullHistory=await readHistoricalContacts({q:"",page:1,perPage:100,anchor}); } catch { /* Leave the detail partial. */ }
    }
    const loyalty=loyaltyEligible ? await readContactsLoyaltySummary(anchor,loyaltyContext) : null;
    if (loyalty) {
      const merged=fullHistory?.rows[0]?.id===data.rows[0].id && fullHistory.rows[0].sources===1
        ? mergeContactsLoyaltyHistory(fullHistory,loyalty,page,perPage) : null;
      data=merged ? {...merged,partial:data.partial || merged.partial} : {...data,partial:true};
    }
    const manualAnchors = data.manualAnchors ?? data.history.filter(event => event.kind === "crm" && event.source === "manual").map(event => event.id);
    const manualAnchor = anchor.startsWith("crm:") ? anchor : manualAnchors.length === 1 ? manualAnchors[0] : null;
    const mixed=data.rows[0].sources>1 || data.rows[0].sourceTypes.includes("loyalty");
    const editor = manualAnchor ? await readManualEditor(manualAnchor,mixed).catch(() => null) : null;
    const returnToList = new URLSearchParams(returnParams);
    if (returnToList.has("page")) { returnToList.set("back_page",returnToList.get("page")!);returnToList.delete("page"); }
    if (returnRow) returnToList.set("back_row",returnRow);
    const addManual=!editor && manualAnchors.length===0 && data.rows[0].sourceTypes.includes("game") &&
      process.env.OKADO_CONTACTS_PROJECTED_READ_ENABLED === "true" && await resolveContactsContext("contacts_manage");
    const action=editor ? <ContactEditor action="/contacts/create" basePath="/contacts" target={editor} returnParams={returnToList.toString()} />
      : addManual ? <><span className="text-sm text-ash">Lecture seule</span><ContactEditor action="/contacts/create" basePath="/contacts"
        prefillEmail={data.rows[0].email??undefined} returnParams={returnToList.toString()} /></> : undefined;
    return <ContactsUnifiedDetail data={data} id={id} page={page} perPage={perPage} canUseCheckout={canUseCheckout} loyalty={loyalty} returnParams={returnParams}
      returnRow={returnRow} event={event} saved={rawParams.saved === "1"} editor={action} />;
  }
  if (pilot || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound();
  const data = await listContacts({ q: "", source: "all", marketing: "all", page: 1, perPage: 25 }, { contactId: id });
  const row = data?.rows[0];
  if (!row) notFound();
  const sources: Record<string, string> = { game: "Jeu", loyalty: "Non renseignée", import: "Import", manual: "Ajout manuel", unknown: "Non renseignée" };
  const states: Record<string, string> = { unknown: "Non renseigné", not_allowed: "Non autorisé", opposed: "Opposition" };
  return <div className="space-y-6 ph-no-capture" data-replay-private><Link className="text-sm text-primary hover:underline" href="/contacts">← Retour aux contacts</Link><PageHeader title="Fiche contact" description="Informations disponibles pour ce contact." /><SectionCard><dl className="grid gap-6 sm:grid-cols-2"><div><dt className="text-sm text-ash">Adresse e-mail</dt><dd className="mt-1 break-all font-medium">{row.email || "Non renseignée"}</dd></div><div><dt className="text-sm text-ash">Source</dt><dd className="mt-1">{sources[row.source] ?? "Non renseignée"}</dd></div><div><dt className="text-sm text-ash">État marketing</dt><dd className="mt-1">{states[row.marketing] ?? "Non renseigné"}</dd></div><div><dt className="text-sm text-ash">Date de création</dt><dd className="mt-1">{new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "Europe/Paris" }).format(new Date(row.createdAt))}</dd></div></dl><p className="mt-6 text-sm text-ash">L’absence de preuve ne signifie pas que le contact a accepté de recevoir des messages marketing.</p></SectionCard></div>;
}
