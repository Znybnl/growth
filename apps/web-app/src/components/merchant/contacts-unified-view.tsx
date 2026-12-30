import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ContactEditor } from "./contact-editor";
import { Button } from "@/components/ui/button";
import { PageHeader, SectionCard } from "@/components/ui/workspace";
import type { HistoryQuery, HistoryResult, HistoryRow } from "@/lib/contacts-history-server";
import { ContactsRowLink,ContactsScrollMemory } from "./contacts-scroll-memory";
import { ContactsSecondaryFilters } from "./contacts-secondary-filters";

const sources: Record<string,string> = { game:"Jeu", loyalty:"Carte de fidélité", import:"Import", manual:"Ajout manuel", unknown:"Non renseignée" };
const preferences: Record<string,string> = { unknown:"Non renseigné", not_allowed:"Refus ou retrait sur une source", opposed:"Opposition sur une source" };
const contactLabel = (row:HistoryRow) => row.firstName || row.email || "Contact sans nom";
const displayDate = (value:string|null) => value ? new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",timeZone:"Europe/Paris"}).format(new Date(value)) : "—";


function LoyaltyProgress({row,available}:{row:HistoryRow;available?:boolean}) {
  if (!available) return <span className="text-ash">Indisponible</span>;
  if (!row.sourceTypes.includes("loyalty")) return <span className="text-ash">Sans carte</span>;
  const cards=row.loyaltyPrograms ?? [];
  if (!cards.some(programs=>programs.length>0)) return <span className="text-ash">Indisponible</span>;
  return <ul aria-label="Progression des cartes" className="space-y-0.5">
    {cards.flatMap((programs,index)=>programs.map((program,programIndex)=><li className="whitespace-nowrap font-medium tabular-nums text-primary" key={`${index}-${programIndex}`}>
      {program.stamps} / {program.threshold} <span className="text-xs font-normal text-ash">tampons</span>
    </li>))}
  </ul>;
}

export function ContactsUnifiedView({data,query,canManage,canExport,canLegacyExport,basePath="/contacts",detailHref,filterAction,addPath,exportPath,privateSearch=false,canCrmExport=true,editorAction,synthetic=false}:{data:HistoryResult;query:HistoryQuery;canManage:boolean;canExport:boolean;canLegacyExport:boolean;basePath?:string;detailHref?:(row:HistoryRow)=>string;filterAction?:string;addPath?:string;exportPath?:string;privateSearch?:boolean;canCrmExport?:boolean;editorAction?:string;synthetic?:boolean}) {
  const pages=Math.max(1,Math.ceil(data.total/query.perPage));
  const source=query.source ?? "all", marketing=query.marketing ?? "all", sort=query.sort ?? "recent";
  const params=(page:number)=>new URLSearchParams({...(basePath !== "/contacts" && !privateSearch ? {q:query.q} : {}),source,marketing,sort,page:String(page),per_page:String(query.perPage)});
  const returnParams=new URLSearchParams({source,marketing,sort,back_page:String(query.page),per_page:String(query.perPage)}).toString();
  const detail=(row:HistoryRow,position:number)=>detailHref?.(row) ?? `${basePath}/${encodeURIComponent(row.id)}?${returnParams}&back_row=${position}`;
  const filterPath=filterAction ?? (basePath === "/contacts" ? "/contacts/filter" : basePath);
  const filteredCrm=new URLSearchParams({source,marketing});
  const filteredAll=new URLSearchParams({source,marketing,sort});
  const emptyDescription=data.partial ? "Aucun contact accessible ne correspond à votre recherche. Certaines données sont indisponibles."
    : query.q || source!=="all" || marketing!=="all" ? "Aucun contact ne correspond à votre recherche." : "Aucun contact enregistré.";
  const summary=`${data.total} contact${data.total!==1?"s":""} · ${data.uniqueAddresses} adresse${data.uniqueAddresses>1?"s":""} unique${data.uniqueAddresses>1?"s":""} · ${data.participations} participation${data.participations>1?"s":""} liée${data.participations>1?"s":""}${data.partial ? " · données partielles" : ""}`;
  return <div className="space-y-6 ph-no-capture" data-replay-private>
    <ContactsScrollMemory />
    <PageHeader title="Contacts" description={summary} actions={<>{canExport && !data.partial?<Button asChild><Link href={`${exportPath ?? "/contacts/export-unified"}?${filteredAll}`}>Exporter</Link></Button>:null}{canManage ? editorAction ? <ContactEditor action={editorAction} basePath={basePath} synthetic={synthetic} returnParams={returnParams} /> : <Button asChild variant="primary"><Link href={addPath ?? "/contacts/new"}>Ajouter un contact</Link></Button> : null}</>} />
    <p className="text-sm text-ash md:hidden">{summary}</p>
    {data.partial && <div role="status" className="rounded border border-amber-300 bg-amber-50 p-4 text-sm">Certaines données ne sont pas accessibles. Les résultats affichés sont partiels.</div>}
    <SectionCard className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><h2 className="okado-section-title">{data.partial ? "Contacts accessibles (liste partielle)" : "Tous les contacts"}</h2><div className="flex flex-wrap gap-2">{canLegacyExport && !data.partial?<Button asChild><Link href="/api/merchant/leads?format=csv">Exporter les contacts des jeux</Link></Button>:null}{canCrmExport && canManage && data.crmAvailable && !query.q?<Button asChild><Link href={`/contacts/export?${filteredCrm}`}>Exporter les contacts CRM</Link></Button>:null}</div></div>
      <form className="grid gap-3 xl:grid-cols-[minmax(12rem,1.6fr)_minmax(8rem,1fr)_1fr_1fr_auto]" action={filterPath} method={filterAction || basePath === "/contacts" ? "post" : "get"}>
        <label className="space-y-1 text-sm font-medium">Recherche<input name="q" defaultValue={query.q} maxLength={100} placeholder="Nom, ancien prénom ou e-mail" className="h-11 w-full rounded-xl border border-fog bg-white px-3 text-sm font-normal" /></label>
        <ContactsSecondaryFilters active={source!=="all" || marketing!=="all" || sort!=="recent"}>
        <label className="space-y-1 text-sm font-medium">Source<select aria-label="Source" name="source" defaultValue={source} className="h-11 w-full rounded-xl border border-fog bg-white px-3 text-sm font-normal"><option value="all">Toutes les sources</option>{Object.entries(sources).filter(([id])=>id!=="unknown").map(([id,label])=><option key={id} value={id} disabled={id==="loyalty" && !data.loyaltyAvailable}>{label}{id==="loyalty" && !data.loyaltyAvailable?" (indisponible)":""}</option>)}</select></label>
        <label className="space-y-1 text-sm font-medium">Préférences<select aria-label="Préférences" name="marketing" defaultValue={marketing} className="h-11 w-full rounded-xl border border-fog bg-white px-3 text-sm font-normal"><option value="all">Tous les états</option>{Object.entries(preferences).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
        <label className="space-y-1 text-sm font-medium">Trier par<select aria-label="Trier par" name="sort" defaultValue={sort} className="h-11 w-full rounded-xl border border-fog bg-white px-3 text-sm font-normal"><option value="recent">Activité récente</option><option value="first">Première participation</option><option value="participations">Participations</option><option value="gains">Gains</option><option value="name">Nom</option></select></label>
        </ContactsSecondaryFilters>
        <Button type="submit" className="self-end">Filtrer</Button>
      </form>
      {(query.q || source!=="all" || marketing!=="all" || sort!=="recent") && (filterAction || basePath==="/contacts") &&
        <form action={filterPath} method="post"><input name="q" type="hidden" value="" /><button type="submit" className="text-sm font-medium text-primary hover:underline">Réinitialiser les filtres</button></form>}
      <p className="text-xs text-ash">Un regroupement par adresse ne prouve pas l’identité d’une personne. Les préférences affichées ne constituent pas une autorisation d’envoi.</p>
      {data.rows.length===0?<p className="rounded border border-fog p-5 text-sm text-ash">{emptyDescription}</p>:<><ul className="divide-y divide-fog lg:hidden">{data.rows.map((row,index)=><li key={row.id} className="relative space-y-2 py-4 text-sm focus-within:bg-purple-haze/30"><ContactsRowLink position={index+1} href={detail(row,index+1)} className="break-all font-medium text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 after:absolute after:inset-0">{contactLabel(row)}</ContactsRowLink>{row.firstName && row.email && <p className="break-all text-ash">{row.email}</p>}<p>Sources : {row.sourceTypes.length ? row.sourceTypes.map(s=>sources[s]??sources.unknown).join(", ") : "Non renseignée"}</p><LoyaltyProgress row={row} available={data.loyaltyAvailable} /><p>{row.participations} participation{row.participations>1?"s":""} · {row.prizeSources} gain{row.prizeSources>1?"s":""}</p><p>Dernière activité : {displayDate(row.lastParticipationAt && row.lastParticipationAt>row.lastSourceAt?row.lastParticipationAt:row.lastSourceAt)}</p><p>{preferences[row.marketing]}</p></li>)}</ul><div className="hidden overflow-x-auto lg:block"><table className="w-full min-w-[790px] text-left text-sm"><thead className="border-y border-fog bg-slate-50 text-xs text-ash"><tr><th className="p-3">Contact</th><th className="p-3">Sources</th><th className="p-3">Fidélité</th><th className="p-3">Jeux</th><th className="p-3">Dernière activité</th><th className="p-3">Préférence e-mail</th><th aria-label="Ouvrir" className="w-9" /></tr></thead><tbody>{data.rows.map((row,index)=><tr key={row.id} className="relative border-b border-fog last:border-0 hover:bg-purple-haze/30 focus-within:bg-purple-haze/30"><td className="p-3"><ContactsRowLink position={index+1} className="break-all font-medium text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 after:absolute after:inset-0" href={detail(row,index+1)}>{contactLabel(row)}</ContactsRowLink>{row.firstName && row.email && <div className="break-all text-xs text-ash">{row.email}</div>}</td><td className="p-3"><span className="flex flex-wrap gap-1">{row.sourceTypes.length ? row.sourceTypes.map(s=><span key={s} className="rounded bg-purple-haze px-2 py-1 text-xs text-primary">{sources[s]??sources.unknown}</span>) : "Non renseignée"}</span></td><td className="p-3"><LoyaltyProgress row={row} available={data.loyaltyAvailable} /></td><td className="p-3">{row.participations} participation{row.participations>1?"s":""}<div className="text-xs text-ash">{row.prizeSources} gain{row.prizeSources>1?"s":""}</div></td><td className="p-3">{displayDate(row.lastParticipationAt && row.lastParticipationAt>row.lastSourceAt?row.lastParticipationAt:row.lastSourceAt)}</td><td className="p-3">{preferences[row.marketing]}</td><td className="pr-3 text-ash"><ChevronRight size={16} aria-hidden="true" /></td></tr>)}</tbody></table></div></>}
      <nav aria-label="Pagination des contacts" className="flex flex-wrap items-center justify-between gap-3"><span className="text-sm text-ash">Page {query.page} sur {pages}{data.rows.length>0 && <span className="ml-2">· {(query.page-1)*query.perPage+1}–{(query.page-1)*query.perPage+data.rows.length} sur {data.total}</span>}</span><div className="flex gap-2">{query.page>1?<Button asChild><Link href={`${basePath}?${params(query.page-1)}`}>Précédent</Link></Button>:<Button disabled>Précédent</Button>}{query.page<pages?<Button asChild><Link href={`${basePath}?${params(query.page+1)}`}>Suivant</Link></Button>:<Button disabled>Suivant</Button>}</div></nav>
    </SectionCard>
  </div>;
}
