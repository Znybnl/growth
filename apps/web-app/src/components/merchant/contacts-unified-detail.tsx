import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageHeader,SectionCard } from "@/components/ui/workspace";
import type { HistoryResult } from "@/lib/contacts-history-server";

export function ContactsUnifiedDetail({data,id,page,perPage=25,basePath="/contacts",canUseCheckout=false,returnParams=""}:{data:HistoryResult;id:string;page:number;perPage?:number;basePath?:string;canUseCheckout?:boolean;returnParams?:string}) {
  const row=data.rows[0],pages=Math.max(1,Math.ceil(data.historyTotal/perPage));
  const detailReturn=new URLSearchParams(returnParams);
  if (detailReturn.has('page')) { detailReturn.set('back_page',detailReturn.get('page')!); detailReturn.delete('page'); }
  const detailQuery=detailReturn.toString();
  if (!row) return null;
  const date=(value:string|null)=>value?new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",timeZone:"Europe/Paris"}).format(new Date(value)):"—";
  return <div className="space-y-6 ph-no-capture" data-replay-private>
    <Link href={`${basePath}${returnParams ? `?${returnParams}` : ""}`} className="text-sm text-primary hover:underline">← Retour aux contacts</Link>
    <PageHeader title={row.firstName || "Fiche contact"} description="Historique des informations disponibles pour cette adresse." />
    {data.partial&&<p role="status" className="rounded border border-amber-300 bg-amber-50 p-4 text-sm">Certaines données ne sont pas accessibles. Cet historique est partiel.</p>}
    <SectionCard><dl className="grid gap-5 sm:grid-cols-2"><div><dt className="text-sm text-ash">Adresse e-mail</dt><dd className="break-all font-medium">{row.email || "Non renseignée"}</dd></div><div><dt className="text-sm text-ash">Participations liées</dt><dd>{row.participations}</dd></div><div><dt className="text-sm text-ash">Première participation</dt><dd>{date(row.firstParticipationAt)}</dd></div><div><dt className="text-sm text-ash">Fidélité</dt><dd>{canUseCheckout?<Link href="/caisse/fidelite" className="text-primary underline">Consulter à la caisse avec la carte du client</Link>:"Aucune information Fidélité accessible dans cette vue."}</dd></div></dl><p className="mt-4 text-xs text-ash">Le regroupement par adresse ne prouve pas l’identité et ne transfère aucun droit.</p></SectionCard>
    <SectionCard className="space-y-4"><h2 className="okado-section-title">Historique</h2>{data.history.length===0?<p className="text-sm text-ash">Aucune information disponible.</p>:<ol className="divide-y divide-fog">{data.history.map(event=><li key={event.id} className="space-y-1 py-4 text-sm"><p className="font-medium">{date(event.createdAt)} · {event.kind==="consent"?"Préférence marketing":event.kind==="crm"?"Contact CRM":event.contactPending?"Coordonnées collectées":"Participation enregistrée"}</p>{event.firstName&&<p>Prénom renseigné : {event.firstName}</p>}{event.campaignTitle&&<p>Jeu : {event.campaignTitle}</p>}{event.prizeLabel&&<p>Gain : {event.prizeLabel}{event.status==="redeemed"?` · retiré${event.redeemedAt?` le ${date(event.redeemedAt)}`:""}`:event.status==="claimed"?" · à retirer":""}</p>}{event.kind==="consent"&&<p>Choix enregistré : {event.consentAction==="opposed"?"opposition":event.consentAction==="withdrawn"?"retrait":event.consentAction==="refused"?"refus":"accord déclaré"} · source : {event.consentSource || "non renseignée"}</p>}{event.kind==="legacy"&&event.historicalMarketingChoice!==null&&<p>Choix historique : {event.historicalMarketingChoice?"accord déclaré, preuve à vérifier":"non accepté ou non renseigné"}{event.historicalChoiceAt?` · ${date(event.historicalChoiceAt)}`:""}</p>}</li>)}</ol>}
      <nav aria-label="Pagination de l’historique" className="flex items-center justify-between gap-3"><span className="text-sm text-ash">Page {page} sur {pages}</span><div className="flex gap-2">{page>1?<Button asChild><Link href={`${basePath}/${encodeURIComponent(id)}?page=${page-1}${detailQuery ? `&${detailQuery}` : ""}`}>Précédent</Link></Button>:<Button disabled>Précédent</Button>}{page<pages?<Button asChild><Link href={`${basePath}/${encodeURIComponent(id)}?page=${page+1}${detailQuery ? `&${detailQuery}` : ""}`}>Suivant</Link></Button>:<Button disabled>Suivant</Button>}</div></nav>
    </SectionCard>
  </div>;
}
