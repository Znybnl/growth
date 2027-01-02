"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ContactsAccessLost } from "./contacts-scroll-memory";
import { createContext, useContext, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { CircleCheck, Gamepad2, Mail, ShieldCheck, Stamp, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoadingSkeleton, SectionCard } from "@/components/ui/workspace";
import { historyFilters, type HistoryDisplayEvent, type HistoryFilter } from "@/lib/contacts-history-filters";

type Timeline = { history: HistoryDisplayEvent[]; total: number; partial: boolean };
type Choice = { event: HistoryFilter; page: number };
const detailAccess = createContext<(reason: "revoked" | "changed") => void>(() => undefined);

export function ContactDetailGuard({ children, returnHref }: { children: ReactNode; returnHref: string }) {
  const router = useRouter();
  const [reason, setReason] = useState<"revoked" | "changed" | null>(null);
  const [refreshing, startRefresh] = useTransition();
  return reason ? <SectionCard role="alert" className="space-y-3">
    {reason === "revoked" && <ContactsAccessLost />}
    <p>{reason === "revoked" ? "Cette fiche n’est plus accessible." : "Les informations accessibles ont changé."}</p>
    <div className="flex flex-wrap gap-2">
      {reason === "changed" && <Button size="sm" disabled={refreshing} onClick={() => startRefresh(() => router.refresh())}>
        {refreshing ? "Actualisation…" : "Actualiser la fiche"}
      </Button>}
      <Button asChild size="sm" variant="secondary"><Link href={returnHref} prefetch={false}>Retour aux contacts</Link></Button>
    </div>
  </SectionCard> : <detailAccess.Provider value={setReason}>{children}</detailAccess.Provider>;
}

const date=(value:string|null,withTime=false)=>value?new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",...(withTime?{timeStyle:"short" as const}:{}),timeZone:"Europe/Paris"}).format(new Date(value)):"—";
function eventLabel(event:HistoryDisplayEvent) {
  if(event.kind==="consent") return "E-mails marketing";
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
function EventName({event}:{event:HistoryDisplayEvent}) {
  const Icon=event.kind==="consent"?ShieldCheck:event.kind==="crm"?UserRound:event.kind==="email"?Mail:event.kind==="loyalty_stamp"?Stamp:event.kind==="loyalty_reward"||event.kind==="loyalty_redemption"?CircleCheck:Gamepad2;
  return <span className="inline-flex items-center gap-2"><Icon size={16} aria-hidden="true" />{eventLabel(event)}</span>;
}
function eventDetails(event:HistoryDisplayEvent) {
  const choice = event.kind === "consent"
    ? event.consentAction === "withdrawn" ? "S’est désinscrit des e-mails marketing"
      : event.consentAction === "refused" || event.consentAction === "opposed" ? "A refusé les e-mails marketing"
      : event.consentSource === "loyalty_card_signup" ? "A accepté les e-mails marketing en créant sa carte de fidélité"
      : "A choisi de recevoir les e-mails marketing"
    : event.kind === "legacy" && event.historicalMarketingChoice
      ? event.consentSource === "game" ? "A accepté les e-mails marketing lors de sa participation au jeu"
        : "Un choix pour les e-mails marketing a été enregistré lors du jeu"
      : null;
  return <div className="space-y-1">
    {event.firstName && <p>Prénom renseigné : {event.firstName}</p>}
    {event.campaignTitle && <p>Jeu : {event.campaignTitle}</p>}
    {choice && <p>{choice}{event.kind === "legacy" && event.historicalChoiceAt && ` · ${date(event.historicalChoiceAt)}`}</p>}
  </div>;
}
function result(event:HistoryDisplayEvent) {
  if(!event.prizeLabel) return "—";
  if(event.kind==="loyalty_reward" || event.kind==="loyalty_redemption") return <>Récompense : {event.prizeLabel}</>;
  return <>Gain : {event.prizeLabel}{event.status==="redeemed"?` · retiré${event.redeemedAt?` le ${date(event.redeemedAt)}`:""}`:event.status==="claimed"?" · à retirer":""}</>;
}
export function ContactsHistoryPanel({ history, total, partial, independentOnly, filters, event, page, perPage, hrefs, previous, next, endpoint, version }: Timeline & {
  independentOnly: boolean; filters: boolean; event: HistoryFilter; page: number; perPage: number;
  hrefs: Record<HistoryFilter,string>; previous: string; next: string; endpoint?: string; version?: string;
}) {
  const [choice, setChoice] = useState<Choice>({ event, page });
  const [timeline, setTimeline] = useState<Timeline>({ history, total, partial });
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const inflight = useRef<AbortController | null>(null);
  const conceal = useContext(detailAccess);

  useEffect(() => () => inflight.current?.abort(), []);

  async function load(nextChoice: Choice) {
    if (!endpoint) return;
    if (!failed && nextChoice.event === choice.event && nextChoice.page === choice.page) return;
    inflight.current?.abort();
    const controller = new AbortController();
    inflight.current = controller;
    setChoice(nextChoice);
    setPending(true);
    setFailed(false);
    const params = new URLSearchParams({ event: nextChoice.event, page: String(nextChoice.page) });
    try {
      const response = await fetch(endpoint + "?" + params, {
        credentials: "same-origin", cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]),
        referrerPolicy: "no-referrer",
      });
      if (inflight.current !== controller || controller.signal.aborted) return;
      if ([401, 403, 404].includes(response.status)) { conceal("revoked"); return; }
      if (!response.ok) throw new Error("Unavailable");
      const data = await response.json() as (Timeline & { version?: string }) | null;
      if (inflight.current !== controller || controller.signal.aborted) return;
      if (!data || !version || data.version !== version) { conceal("changed"); return; }
      if (!Array.isArray(data.history) || !Number.isSafeInteger(data.total) || data.total < 0 || typeof data.partial !== "boolean") {
        throw new Error("Unavailable");
      }
      setTimeline(data);
      const url = new URL(hrefs[nextChoice.event], window.location.origin);
      url.searchParams.set("page", String(nextChoice.page));
      window.history.replaceState(null, "", url.pathname + url.search);
    } catch {
      if (inflight.current === controller && !controller.signal.aborted) setFailed(true);
    } finally {
      if (inflight.current === controller && !controller.signal.aborted) setPending(false);
    }
  }

  const selected = endpoint ? choice.event : event;
  const currentPage = endpoint ? choice.page : page;
  const current = endpoint ? timeline : { history, total, partial };
  const pageCount = Math.max(1, Math.ceil(current.total / perPage));
  return <SectionCard className="space-y-4">
    <h2 className="okado-section-title">Historique</h2>
    {filters && <nav aria-label="Filtrer l’historique" className="flex flex-wrap gap-2">
      {(Object.entries(historyFilters) as [HistoryFilter,string][]).filter(([key]) => !independentOnly || key !== "game" || key === selected).map(([key,label]) =>
        endpoint ? <Button type="button" key={key} size="sm" variant={selected===key?"primary":"secondary"}
          aria-current={selected===key?"page":undefined} disabled={independentOnly && key === "game"} onClick={() => void load({ event: key, page: 1 })}>
          {label}
        </Button> : <Button asChild key={key} size="sm" variant={selected===key?"primary":"secondary"}>
          <Link href={hrefs[key]} prefetch={false} aria-current={selected===key?"page":undefined}>{label}{independentOnly && key==="game" ? " (indisponible)" : ""}</Link>
        </Button>)}
    </nav>}
    <div aria-busy={pending}>
      {pending ? <div role="status" className="space-y-3 text-sm text-ash">
        <p>Chargement de l’historique…</p>
        <LoadingSkeleton className="h-10 w-full motion-reduce:animate-none" />
        <LoadingSkeleton className="h-10 w-full motion-reduce:animate-none" />
      </div> : failed ? <div role="alert" className="flex flex-wrap items-center justify-between gap-3 text-sm">
        L’historique est momentanément indisponible.
        <Button type="button" size="sm" onClick={() => void load(choice)}>Réessayer</Button>
      </div> : current.history.length === 0 ? <p className="text-sm text-ash">
        {current.partial ? "Aucune activité accessible pour ce filtre." : selected === "all" ? "Aucune activité enregistrée." : "Aucune activité pour ce filtre."}
      </p> : <div className="sm:overflow-x-auto">
        <table className="block w-full text-left text-sm sm:table sm:min-w-[650px]">
          <thead className="hidden border-y border-fog bg-slate-50 text-xs text-ash sm:table-header-group">
            <tr><th className="p-3">Date et heure</th><th className="p-3">Événement</th><th className="p-3">Détail</th><th className="p-3">Résultat</th></tr>
          </thead>
          <tbody className="block sm:table-row-group">
            {current.history.map((item,index) => <tr key={index} className="block border-b border-fog py-3 sm:table-row sm:py-0">
              <td className="block text-ash sm:table-cell sm:p-3 sm:align-top">{date(item.createdAt,true)}</td>
              <td className="block py-1 font-medium sm:table-cell sm:p-3 sm:align-top"><EventName event={item} /></td>
              <td className="block sm:table-cell sm:p-3 sm:align-top">{eventDetails(item)}</td>
              <td className="block sm:table-cell sm:p-3 sm:align-top">{result(item)}</td>
            </tr>)}
          </tbody>
        </table>
      </div>}
    </div>
    {!pending && !failed && (pageCount > 1 || currentPage > 1) && <nav aria-label="Pagination de l’historique" className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-sm text-ash">Page {currentPage} sur {pageCount}</span>
      <div className="flex gap-2">
        {endpoint ? <Button type="button" disabled={currentPage<=1} onClick={() => void load({event:selected,page:currentPage-1})}>Précédent</Button> :
          currentPage>1 ? <Button asChild><Link href={previous} prefetch={false}>Précédent</Link></Button> : <Button disabled>Précédent</Button>}
        {endpoint ? <Button type="button" disabled={currentPage>=pageCount} onClick={() => void load({event:selected,page:currentPage+1})}>Suivant</Button> :
          currentPage<pageCount ? <Button asChild><Link href={next} prefetch={false}>Suivant</Link></Button> : <Button disabled>Suivant</Button>}
      </div>
    </nav>}
  </SectionCard>;
}
