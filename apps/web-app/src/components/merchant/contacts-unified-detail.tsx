import Link from "next/link";
import type { ReactNode } from "react";
import { CircleCheck, Gamepad2, Mail, ShieldCheck, Stamp, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader,SectionCard } from "@/components/ui/workspace";
import type { HistoryEvent, HistoryResult } from "@/lib/contacts-history-server";
import type { ContactsLoyaltySummary } from "@/lib/contacts-loyalty-summary-server";
import { historyFilters,type HistoryFilter } from "@/lib/contacts-history-filters";

const sources:Record<string,string>={game:"Jeu",loyalty:"Carte de fidélité",manual:"Ajout manuel",import:"Import",unknown:"Non renseignée"};
const preferences:Record<string,string>={unknown:"Non renseigné",not_allowed:"Refus ou retrait sur une source",opposed:"Opposition sur une source"};
const date=(value:string|null,withTime=false)=>value?new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",...(withTime?{timeStyle:"short" as const}:{}),timeZone:"Europe/Paris"}).format(new Date(value)):"—";
function eventLabel(event:HistoryEvent) {
  if(event.kind==="consent") return "Préférence marketing";
  if(event.kind==="crm") return "Contact CRM";
  if(event.kind==="email") return event.status==="delivered" ? "E-mail de gain distribué" :
    event.status==="failed" ? "Échec de distribution" : "E-mail de gain envoyé";
  if(event.kind==="game_redemption") return "Gain retiré";
  if(event.kind==="loyalty_card") return "Carte créée";
  if(event.kind==="loyalty_stamp") return "Tampon ajouté";
  if(event.kind==="loyalty_reward") return "Récompense obtenue";
  if(event.kind==="loyalty_redemption") return "Récompense utilisée";
  return event.contactPending?"Coordonnées collectées":"Participation enregistrée";
}
function EventName({event}:{event:HistoryEvent}) {
  const Icon=event.kind==="consent"?ShieldCheck:event.kind==="crm"?UserRound:event.kind==="email"?Mail:event.kind==="loyalty_stamp"?Stamp:event.kind==="loyalty_reward"||event.kind==="loyalty_redemption"?CircleCheck:Gamepad2;
  return <span className="inline-flex items-center gap-2"><Icon size={16} aria-hidden="true" />{eventLabel(event)}</span>;
}
function eventDetails(event:HistoryEvent) {
  return <div className="space-y-1">{event.firstName&&<p>Prénom renseigné : {event.firstName}</p>}{event.campaignTitle&&<p>Jeu : {event.campaignTitle}</p>}{event.kind==="consent"&&<p>Choix enregistré : {event.consentAction==="opposed"?"opposition":event.consentAction==="withdrawn"?"retrait":event.consentAction==="refused"?"refus":"accord déclaré"} · source : {event.consentSource || "non renseignée"}</p>}{event.kind==="legacy"&&event.historicalMarketingChoice!==null&&<p>Choix historique : {event.historicalMarketingChoice?"accord déclaré, preuve à vérifier":"non accepté ou non renseigné"}{event.historicalChoiceAt?` · ${date(event.historicalChoiceAt)}`:""}</p>}</div>;
}
function result(event:HistoryEvent) {
  if(!event.prizeLabel) return "—";
  if(event.kind==="loyalty_reward" || event.kind==="loyalty_redemption") return <>Récompense : {event.prizeLabel}</>;
  return <>Gain : {event.prizeLabel}{event.status==="redeemed"?` · retiré${event.redeemedAt?` le ${date(event.redeemedAt)}`:""}`:event.status==="claimed"?" · à retirer":""}</>;
}
export function ContactsUnifiedDetail({data,id,page,perPage=25,basePath="/contacts",canUseCheckout=false,loyalty=null,returnParams="",returnRow,editor,saved=false,event="all"}:{data:HistoryResult;id:string;page:number;perPage?:number;basePath?:string;canUseCheckout?:boolean;loyalty?:ContactsLoyaltySummary|null;returnParams?:string;returnRow?:string;editor?:ReactNode;saved?:boolean;event?:HistoryFilter}) {
  const row=data.rows[0],pages=Math.max(1,Math.ceil(data.historyTotal/perPage));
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
  const cards=row.loyaltyPrograms ?? (loyalty ? [loyalty.programs] : []);
  return <div className="space-y-5 ph-no-capture" data-replay-private>
    <Link href={`${basePath}${returnParams ? `?${returnParams}` : ""}${returnRow?`#contact-${returnRow}`:""}`} scroll={false} className="text-sm text-primary hover:underline">← Retour aux contacts</Link>
    <PageHeader title={<span className="break-all">{row.firstName || row.email || "Fiche contact"}</span>} description={row.firstName ? <span className="break-all">{row.email ?? "Adresse non renseignée"}</span> : undefined}
      actions={editor ?? <span className="text-sm text-ash">Lecture seule</span>} />
    {row.firstName && row.email && <p className="break-all text-sm text-ash md:hidden">{row.email}</p>}
    <div className="flex flex-wrap gap-2">{row.sourceTypes.map(source=><span key={source} className="rounded-md bg-purple-haze px-2 py-1 text-xs text-primary">{sources[source]??sources.unknown}</span>)}</div>
    {saved && <p role="status" className="text-sm text-primary">Contact enregistré.</p>}
    {data.partial&&<p role="status" className="rounded border border-amber-300 bg-amber-50 p-4 text-sm">Certaines données ne sont pas accessibles. Cet historique est partiel.</p>}
    <div className="grid gap-4 lg:grid-cols-2">
      <SectionCard>
        <h2 className="okado-section-title">Informations du contact</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><dt className="text-sm text-ash">{row.crmCreatedAt?"Création du contact CRM":"Première activité connue"}</dt><dd className="font-medium">{date(row.crmCreatedAt ?? row.firstSourceAt)}</dd></div>
          <div><dt className="text-sm text-ash">Préférence e-mail</dt><dd>{preferences[row.marketing]}</dd></div>
          <div><dt className="text-sm text-ash">Participations aux jeux</dt><dd>{row.participations}</dd></div>
          <div><dt className="text-sm text-ash">Gains</dt><dd>{row.prizeSources}</dd></div>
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
        {canUseCheckout&&<Link href="/caisse/fidelite" className="mt-4 inline-block text-sm text-primary underline">Consulter à la caisse avec la carte du client</Link>}
      </SectionCard>
    </div>
    <SectionCard className="space-y-4"><h2 className="okado-section-title">Historique</h2>
      {data.detailFilters && <nav aria-label="Filtrer l’historique" className="flex flex-wrap gap-2">
        {(Object.entries(historyFilters) as [HistoryFilter,string][]).map(([key,label])=><Button asChild key={key} size="sm" variant={event===key?"primary":"secondary"}>
          <Link href={detailHref(1,key)} aria-current={event===key?"page":undefined}>{label}</Link>
        </Button>)}
      </nav>}
      {data.history.length===0?<p className="text-sm text-ash">{data.partial?"Historique indisponible ou incomplet.":event==="all"?"Aucune activité enregistrée.":"Aucune activité pour ce filtre."}</p>:<div className="sm:overflow-x-auto"><table className="block w-full text-left text-sm sm:table sm:min-w-[650px]"><thead className="hidden border-y border-fog bg-slate-50 text-xs text-ash sm:table-header-group"><tr><th className="p-3">Date et heure</th><th className="p-3">Événement</th><th className="p-3">Détail</th><th className="p-3">Résultat</th></tr></thead><tbody className="block sm:table-row-group">{data.history.map((event,index)=><tr key={index} className="block border-b border-fog py-3 sm:table-row sm:py-0"><td className="block text-ash sm:table-cell sm:p-3 sm:align-top">{date(event.createdAt,true)}</td><td className="block py-1 font-medium sm:table-cell sm:p-3 sm:align-top"><EventName event={event} /></td><td className="block sm:table-cell sm:p-3 sm:align-top">{eventDetails(event)}</td><td className="block sm:table-cell sm:p-3 sm:align-top">{result(event)}</td></tr>)}</tbody></table></div>}
      {pages>1 && <nav aria-label="Pagination de l’historique" className="flex items-center justify-between gap-3"><span className="text-sm text-ash">Page {page} sur {pages}</span><div className="flex gap-2">{page>1?<Button asChild><Link href={detailHref(page-1)}>Précédent</Link></Button>:<Button disabled>Précédent</Button>}{page<pages?<Button asChild><Link href={detailHref(page+1)}>Suivant</Link></Button>:<Button disabled>Suivant</Button>}</div></nav>}
    </SectionCard>
  </div>;
}
