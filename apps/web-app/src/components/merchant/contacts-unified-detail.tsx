import { randomUUID } from "node:crypto";
import { CashierPolicyLink } from "./cashier-policy-link";
import type { ReactNode } from "react";
import { ContactDetailGuard, ContactsHistoryPanel } from "./contacts-history-panel";
import { ContactsReturnLink } from "./contacts-scroll-memory";
import { PageHeader,SectionCard } from "@/components/ui/workspace";
import type { HistoryResult } from "@/lib/contacts-history-server";
import type { ContactsLoyaltySummary } from "@/lib/contacts-loyalty-summary-server";
import { contactsHistoryPresentation, historyFilters,type HistoryFilter } from "@/lib/contacts-history-filters";
import { ContactMarketingBadge, ContactSourceTags } from "./contacts-display";
import { contactMarketingOrigin } from "@/lib/contacts-marketing.mjs";

const date=(value:string|null,withTime=false)=>value?new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",...(withTime?{timeStyle:"short" as const}:{}),timeZone:"Europe/Paris"}).format(new Date(value)):"—";
export function ContactsUnifiedDetail({data,id,page,perPage=25,basePath="/contacts",canUseCheckout=false,loyalty=null,returnParams="",returnRow,editor,saved=false,event="all",historyVersion}:{data:HistoryResult;id:string;page:number;perPage?:number;basePath?:string;canUseCheckout?:boolean;loyalty?:ContactsLoyaltySummary|null;returnParams?:string;returnRow?:string;editor?:ReactNode;saved?:boolean;event?:HistoryFilter;historyVersion?:string}) {
  const row=data.rows[0];
  const detailReturn=new URLSearchParams(returnParams);
  if (detailReturn.has("page")) { detailReturn.set("back_page",detailReturn.get("page")!); detailReturn.delete("page"); }
  if (returnRow) detailReturn.set("back_row",returnRow);
  const detailHref=(targetPage:number,filter=event)=>{
    const params=new URLSearchParams(detailReturn);
    params.set("page",String(targetPage));
    if(filter!=="all") params.set("event",filter);
    return `${basePath}/${encodeURIComponent(id)}?${params}`;
  };
  if (!row) return null;
  const historyLinks = Object.fromEntries((Object.keys(historyFilters) as HistoryFilter[]).map(filter => [filter, detailHref(1, filter)])) as Record<HistoryFilter, string>;
  const cards=row.loyaltyPrograms ?? (loyalty ? [loyalty.programs] : []);
  const returnHref = basePath + (returnParams ? "?" + returnParams : "") + (returnRow ? "#contact-" + returnRow : "");
  // A fresh server render reopens the guard even when the authorized data is identical.
  return <ContactDetailGuard key={randomUUID()} returnHref={returnHref}><div className="space-y-5 ph-no-capture" data-replay-private>
    <ContactsReturnLink href={returnHref} />
    <PageHeader title={<span className="break-all">{row.firstName || row.email || "Fiche contact"}</span>} description={row.firstName ? <span className="break-all">{row.email ?? "Adresse non renseignée"}</span> : undefined} descriptionOnMobile
      actions={editor ?? <span className="text-sm text-ash">Lecture seule</span>} />
    <ContactSourceTags sources={row.sourceTypes} />
    {saved && <p role="status" className="text-sm text-primary">Contact enregistré.</p>}
    {data.partial&&<p role="status" className="rounded border border-amber-300 bg-amber-50 p-4 text-sm">Certaines données ne sont pas accessibles. Cet historique est partiel.</p>}
    <div className="grid gap-4 lg:grid-cols-2">
      <SectionCard>
        <h2 className="okado-section-title">Informations du contact</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><dt className="text-sm text-ash">{row.crmCreatedAt?"Création du contact":"Première activité connue"}</dt><dd className="font-medium">{date(row.crmCreatedAt ?? row.firstSourceAt)}</dd></div>
          <div><dt className="text-sm text-ash">E-mails marketing</dt><dd className="mt-1 space-y-1">
            <ContactMarketingBadge value={row.marketing} />
            {(row.marketingAt || row.marketingSource) && <p className="text-xs text-ash">
              {row.marketingAt && <time dateTime={row.marketingAt}>{date(row.marketingAt)}</time>}
              {row.marketingAt && row.marketingSource && " · "}
              {contactMarketingOrigin(row.marketingSource)}
            </p>}
          </dd></div>
          {!data.independentOnly && <>
            <div><dt className="text-sm text-ash">Participations aux jeux</dt><dd>{row.participations}</dd></div>
            <div><dt className="text-sm text-ash">Gains</dt><dd>{row.prizeSources}</dd></div>
          </>}
        </dl>
        {row.sources>1 && <p className="mt-4 text-xs text-ash">Les sources qui partagent cette adresse conservent leurs données et leurs droits respectifs.</p>}
      </SectionCard>
      <SectionCard>
        <h2 className="okado-section-title">{cards.length>1 ? "Cartes de fidélité" : "Carte de fidélité"}</h2>
        {cards.length>0 ? cards.map((programs,index)=><div key={index} className="mt-4 space-y-3">
          {cards.length>1 && <h3 className="text-sm font-semibold">Carte {index+1}</h3>}
          {programs.length>0 ? <ul className="divide-y divide-fog">{programs.map((program,programIndex)=><li key={programIndex} className="space-y-2 py-3 text-sm first:pt-0">
            <div className="flex items-center justify-between gap-2"><p className="font-medium">{program.active?"Programme actif":"Programme inactif"}</p><span className="font-semibold tabular-nums text-primary">{program.stamps} / {program.threshold}</span></div>
            <progress aria-label="Progression du cycle" max={program.threshold} value={program.stamps}
              className="h-2 w-full appearance-none overflow-hidden rounded-full bg-purple-haze
                [&::-webkit-progress-bar]:bg-purple-haze [&::-webkit-progress-value]:bg-primary [&::-moz-progress-bar]:bg-primary" />
            {program.reward && <p>{program.reward}</p>}
            <p className="text-ash">{program.availableRewards} récompense{program.availableRewards!==1?"s":""} disponible{program.availableRewards!==1?"s":""}</p>
          </li>)}</ul> : <p className="text-sm text-ash">Aucun programme accessible pour cette carte.</p>}
        </div>) : <p className="mt-4 text-sm text-ash">{data.loyaltyAvailable?"Aucune carte accessible pour ce contact.":"Informations de fidélité indisponibles dans cette vue."}</p>}
        {canUseCheckout&&<CashierPolicyLink href="/caisse/fidelite" className="mt-4 inline-block text-sm text-primary underline">Consulter à la caisse avec la carte du client</CashierPolicyLink>}
      </SectionCard>
    </div>
    <ContactsHistoryPanel history={contactsHistoryPresentation(data.history)}
      total={data.historyTotal} partial={Boolean(data.partial)} independentOnly={Boolean(data.independentOnly)}
      filters={Boolean(data.detailFilters)} event={event} page={page} perPage={perPage}
      hrefs={historyLinks} previous={detailHref(page - 1)} next={detailHref(page + 1)}
      endpoint={historyVersion ? basePath + "/" + encodeURIComponent(id) + "/history" : undefined} version={historyVersion} />
  </div></ContactDetailGuard>;
}
