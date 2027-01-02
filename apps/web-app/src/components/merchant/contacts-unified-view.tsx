import Link from "next/link";
import { ChevronRight, Download, Search, UserRound, UserRoundPlus } from "lucide-react";
import { ContactEditor } from "./contact-editor";
import { Button } from "@/components/ui/button";
import { LoadingSkeleton, PageHeader, SectionCard } from "@/components/ui/workspace";
import type { HistoryQuery, HistoryResult, HistoryRow } from "@/lib/contacts-history-server";
import { ContactsRowLink, ContactsScrollMemory } from "./contacts-scroll-memory";
import { ContactsSecondaryFilters } from "./contacts-secondary-filters";
import { ContactMarketingBadge, ContactSourceTags, contactSources } from "./contacts-display";
import { contactMarketingLabels, contactMarketingStatus } from "@/lib/contacts-marketing.mjs";

type ListControls = {
  draft: HistoryQuery;
  pending: boolean;
  error: string;
  notice?: string;
  change: (key: "q" | "source" | "marketing" | "sort", value: string) => void;
  submit: () => void;
  reset: () => void;
  page: (page: number) => void;
};

const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "Europe/Paris" });
const fieldStyle = "h-11 w-full min-w-0 rounded-xl border border-fog bg-white px-2 text-[13px] focus-visible:outline-2 focus-visible:outline-primary @min-[840px]:px-2.5 @min-[840px]:text-sm";
const contactLinkStyle = "block wrap-anywhere font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary after:absolute after:inset-0";
const activityLabels = {
  participation: "Participation au jeu",
  manual: "Ajout manuel",
  consent: "Choix e-mails marketing",
  loyalty_card: "Carte créée",
  loyalty_stamp: "Tampon ajouté",
  loyalty_reward: "Récompense obtenue",
  loyalty_redemption: "Récompense utilisée",
};

function ContactName({ row, position, href }: { row: HistoryRow; position: number; href: string }) {
  const initials = row.firstName?.trim().split(/\s+/u).slice(0, 2).map(name => Array.from(name)[0]).join("").toUpperCase();
  return <div className="flex min-w-0 items-center gap-2.5">
    <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-purple-haze text-xs font-semibold text-primary @min-[700px]:hidden @min-[890px]:grid">
      {initials || <UserRound size={16} />}
    </span>
    <div className="min-w-0">
      <ContactsRowLink position={position} href={href} className={contactLinkStyle}>
        {row.firstName || row.email || "Contact sans nom"}
      </ContactsRowLink>
      {row.email && <span className="mt-0.5 block wrap-anywhere text-xs text-ash">{row.firstName ? row.email : "Nom à compléter"}</span>}
    </div>
  </div>;
}

function LoyaltyProgress({ row, available }: { row: HistoryRow; available?: boolean }) {
  if (!available) return <span className="text-ash">Indisponible</span>;
  if (!row.sourceTypes.includes("loyalty")) return <span className="text-ash">Sans carte</span>;
  const cards = row.loyaltyPrograms ?? [];
  if (!cards.some(programs => programs.length > 0)) return <span className="text-ash">Indisponible</span>;
  return <ul aria-label="Progression des cartes" className="space-y-2">
    {cards.flatMap((programs, index) => programs.map((program, programIndex) =>
      <li key={`${index}-${programIndex}`} className="min-w-0">
        <p className="text-xs text-ash"><strong className="text-sm font-semibold whitespace-nowrap tabular-nums text-foreground">
          {program.stamps} / {program.threshold}
        </strong> tampons</p>
        <progress value={program.stamps} max={program.threshold} aria-label="Progression des tampons"
          className="mt-1.5 block h-1.5 w-24 max-w-full appearance-none overflow-hidden rounded-full bg-purple-haze [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-purple-haze [&::-webkit-progress-value]:bg-primary" />
      </li>))}
  </ul>;
}

function GameCounts({ row }: { row: HistoryRow }) {
  return <>{row.participations} participation{row.participations > 1 ? "s" : ""}
    <span className="block text-xs text-ash">{row.prizeSources} gain{row.prizeSources > 1 ? "s" : ""}</span>
  </>;
}

function LastActivity({ row, mobile = false }: { row: HistoryRow; mobile?: boolean }) {
  const latest = row.lastParticipationAt && row.lastParticipationAt > row.lastSourceAt ? row.lastParticipationAt : row.lastSourceAt;
  const kind = row.lastActivityKind ?? (latest === row.lastParticipationAt ? "participation" : undefined);
  const label = kind ? activityLabels[kind] : null;
  return <>
    {mobile && <span>Dernière activité · </span>}
    {latest ? <time dateTime={latest}>{dateFormat.format(new Date(latest))}</time> : "—"}
    {label && (mobile ? <span> · {label}</span> : <span className="mt-0.5 block text-xs text-ash">{label}</span>)}
  </>;
}

export function ContactsUnifiedView({ data, query, canManage, canExport, canLegacyExport, basePath = "/contacts", detailHref, filterAction, addPath, exportPath, exportSelection, privateSearch = false, canCrmExport = true, editorAction, synthetic = false, controls }: {
  data: HistoryResult; query: HistoryQuery; canManage: boolean; canExport: boolean; canLegacyExport: boolean;
  basePath?: string; detailHref?: (row: HistoryRow) => string; filterAction?: string; addPath?: string; exportPath?: string;
  exportSelection?: string | null; privateSearch?: boolean; canCrmExport?: boolean; editorAction?: string; synthetic?: boolean; controls?: ListControls;
}) {
  const pages = Math.max(1, Math.ceil(data.total / query.perPage));
  const source = query.source ?? "all", marketing = query.marketing ?? "all", sort = query.sort ?? "recent";
  const sourceUnavailable = (id: string) => (id === "loyalty" && !data.loyaltyAvailable) ||
    Boolean(data.standardOnly && id === "import") ||
    Boolean(data.independentOnly && (id === "game" || id === "import"));
  const current = controls?.draft ?? query;
  const activeFilters = (current.source ?? "all") !== "all" || (current.marketing ?? "all") !== "all" || (current.sort ?? "recent") !== "recent";
  const hideResults = Boolean(controls?.pending || controls?.error);
  const params = (page: number) => new URLSearchParams({ ...(basePath !== "/contacts" && !privateSearch ? { q: query.q } : {}), source, marketing, sort, page: String(page), per_page: String(query.perPage) });
  const returnParams = new URLSearchParams({ source, marketing, sort, back_page: String(query.page), per_page: String(query.perPage),
    ...(synthetic && controls && { live: "1" }) }).toString();
  const detail = (row: HistoryRow, position: number) => detailHref?.(row) ?? `${basePath}/${encodeURIComponent(row.id)}?${returnParams}&back_row=${position}`;
  const filterPath = filterAction ?? (basePath === "/contacts" ? "/contacts/filter" : basePath);
  const filteredCrm = new URLSearchParams({ source, marketing });
  const filteredAll = new URLSearchParams({ source, marketing, sort });
  const emptyDescription = data.partial ? "Aucun contact accessible ne correspond à votre recherche. Certaines données sont indisponibles."
    : query.q || source !== "all" || marketing !== "all" ? "Aucun contact ne correspond à votre recherche." : "Aucun contact enregistré.";
  const visibleCounts = `${data.total} contact${data.total !== 1 ? "s" : ""} · ${data.uniqueAddresses} adresse${data.uniqueAddresses > 1 ? "s uniques" : " unique"}`;

  return <div className="@container space-y-4 ph-no-capture" data-replay-private>
    <ContactsScrollMemory />
    <PageHeader title="Contacts" description={hideResults ? <span aria-hidden="true">&nbsp;</span> : data.independentOnly ? visibleCounts : `${visibleCounts} · ${data.participations} participation${data.participations > 1 ? "s liées" : " liée"}${data.partial ? " · données partielles" : ""}`} descriptionOnMobile className="!px-0 [&_h1]:mt-0" actions={<>
      {canExport && !hideResults && (exportSelection
        ? <form action="/contacts/export-unified" method="post">
          <input type="hidden" name="selection" value={exportSelection} />
          <Button type="submit"><Download aria-hidden="true" />Exporter en CSV</Button>
        </form>
        : exportPath && !data.partial && <Button asChild><Link href={`${exportPath}?${filteredAll}`}><Download aria-hidden="true" />Exporter en CSV</Link></Button>)}
      {canManage && (editorAction
        ? <ContactEditor action={editorAction} basePath={basePath} synthetic={synthetic} returnParams={returnParams} />
        : <Button asChild variant="primary"><Link href={addPath ?? "/contacts/new"}><UserRoundPlus aria-hidden="true" />Ajouter un contact</Link></Button>)}
    </>} />
    {data.partial && <div role="status" className="space-y-1 rounded border border-amber-300 bg-amber-50 p-4 text-sm">
      <h2 className="font-semibold">Contacts accessibles (liste partielle)</h2>
      {data.independentOnly && sourceUnavailable(source) && <p>La source sélectionnée est indisponible.</p>}
      <p>{data.independentOnly ? "Les totaux portent sur les contacts accessibles. L’historique des jeux reste disponible dans Résultats." : "Certaines données ne sont pas accessibles. Les résultats affichés sont partiels."}</p>
    </div>}
    {!hideResults && ((canLegacyExport && !data.partial) || (!data.standardOnly && canCrmExport && canManage && data.crmAvailable && !query.q)) && <div className="flex flex-wrap gap-2">
      {canLegacyExport && !data.partial && <Button asChild size="sm"><Link href="/api/merchant/leads?format=csv">Exporter les contacts des jeux</Link></Button>}
      {!data.standardOnly && canCrmExport && canManage && data.crmAvailable && !query.q && <Button asChild size="sm"><Link href={`/contacts/export?${filteredCrm}`}>Exporter les contacts CRM</Link></Button>}
    </div>}
    <SectionCard className="overflow-hidden !p-0" aria-label="Liste des contacts">
      <form className="grid grid-cols-1 gap-2 px-3 py-3 @min-[840px]:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] @min-[840px]:gap-3 @min-[840px]:px-4 @min-[840px]:py-4"
        action={filterPath} method={filterAction || basePath === "/contacts" ? "post" : "get"}
        onSubmit={controls ? event => { event.preventDefault(); controls.submit(); } : undefined}>
        <div className="flex h-11 min-w-0 items-center gap-2 rounded-xl border border-fog bg-white pl-3 focus-within:ring-2 focus-within:ring-primary/40">
          <Search size={17} aria-hidden="true" className="shrink-0 text-ash" />
          <input aria-label="Recherche" name="q" type="search" maxLength={100}
            {...(controls ? { value: current.q, onChange: event => controls.change("q", event.target.value) } : { defaultValue: query.q })}
            placeholder={data.independentOnly ? "Nom ou e-mail" : "Nom, ancien prénom ou e-mail"} className="h-full min-w-0 flex-1 !rounded-none !border-0 !bg-transparent !p-0 text-sm !shadow-none !ring-0 !outline-none placeholder:text-ash" />
          {!controls && <Button type="submit" variant="ghost" size="sm" className="mr-0.5 h-9 text-primary">Filtrer</Button>}
        </div>
        <ContactsSecondaryFilters active={activeFilters}>
          <select aria-label="Source" name="source" className={fieldStyle}
            {...(controls ? { value: current.source ?? "all", onChange: event => controls.change("source", event.target.value) } : { defaultValue: source })}>
            <option value="all">{data.independentOnly ? "Toutes les sources accessibles" : "Toutes les sources"}</option>
            {Object.entries(contactSources).filter(([id]) => id !== "unknown" && (!data.standardOnly || id === "game" || id === "manual" || id === source) && (!data.independentOnly || id === "manual" || id === "loyalty" || id === source)).map(([id,label]) =>
              <option key={id} value={id} disabled={sourceUnavailable(id)}>{label}{sourceUnavailable(id) ? " (indisponible)" : ""}</option>)}
          </select>
          <select aria-label="Trier par" name="sort" className={`${fieldStyle}`}
            {...(controls ? { value: current.sort ?? "recent", onChange: event => controls.change("sort", event.target.value) } : { defaultValue: sort })}>
            <option value="recent">Activité récente</option>
            <option value="name">Nom de A à Z</option>
            {(!data.independentOnly || !["recent","name"].includes(sort)) && <>
              <option value="first" disabled={data.independentOnly}>Première participation</option>
              <option value="participations" disabled={data.independentOnly}>Participations</option>
              <option value="gains" disabled={data.independentOnly}>Gains</option>
            </>}
          </select>
          <fieldset className="col-span-full min-w-0">
            <legend className="px-0.5 text-xs font-medium text-ash">E-mails marketing</legend>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {[["all", "Tous"], ...Object.entries(contactMarketingLabels)].map(([id, label]) => {
                const selected = (current.marketing === "all" || !current.marketing
                  ? "all" : contactMarketingStatus(current.marketing)) === id;
                return <label key={id} className="cursor-pointer">
                  <input type="radio" name="marketing" value={id} aria-label={label} className="peer sr-only"
                    {...(controls ? { checked: selected, onChange: () => controls.change("marketing", id) } : { defaultChecked: selected })} />
                  <span className="inline-flex min-h-9 items-center rounded-md border border-fog px-1.5 text-xs font-medium
                    peer-checked:border-primary peer-checked:bg-purple-haze peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary">
                    {id === "all" ? <span className="px-2">Tous</span> : <ContactMarketingBadge value={id} />}
                  </span>
                </label>;
              })}
            </div>
          </fieldset>
        </ContactsSecondaryFilters>
      </form>
      {controls && (current.q || activeFilters || controls.error || controls.notice) && <div className="px-3 pb-3 @min-[840px]:px-4">
        <button type="button" onClick={controls.reset} className="text-sm font-medium text-primary hover:underline">Réinitialiser les filtres</button>
      </div>}
      {!controls && (query.q || activeFilters) && (filterAction || basePath === "/contacts") &&
        <form action={filterPath} method="post" className="px-3 pb-3 @min-[840px]:px-4">
          <input name="q" type="hidden" value="" />
          <button type="submit" className="text-sm font-medium text-primary hover:underline">Réinitialiser les filtres</button>
        </form>}
      {controls?.notice && <p role="status" className="px-4 pb-3 text-sm text-ash">{controls.notice}</p>}
      {controls?.pending ? <div role="status" className="space-y-3 border-t border-fog p-4 text-sm text-ash">
        <p>Recherche en cours…</p>
        <LoadingSkeleton className="h-8 w-full motion-reduce:animate-none" />
      </div> : controls?.error ? <div role="alert" className="flex flex-wrap items-center justify-between gap-2 border-t border-fog p-4 text-sm">
        <p>{controls.error}</p><Button type="button" size="sm" onClick={controls.submit}>Réessayer</Button>
      </div> : data.rows.length === 0 ? <p className="border-t border-fog px-4 py-8 text-center text-sm text-ash">{emptyDescription}</p> : <>
        <ul className="divide-y divide-fog border-t border-fog @min-[700px]:hidden">
          {data.rows.map((row, index) => <li key={row.id} className="relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2.5 px-4 py-4 text-sm focus-within:bg-purple-haze/30">
            <ContactName row={row} position={index + 1} href={detail(row, index + 1)} />
            <ChevronRight className="justify-self-end text-ash" size={16} aria-hidden="true" />
            <div className="col-span-full"><ContactSourceTags sources={row.sourceTypes} /></div>
            <LoyaltyProgress row={row} available={data.loyaltyAvailable} />
            {!data.independentOnly && <div className="text-right"><GameCounts row={row} /></div>}
            <p className="col-span-full text-xs text-ash"><LastActivity row={row} mobile /></p>
            <p className="col-span-full flex items-center gap-2 text-xs text-ash">E-mails marketing <ContactMarketingBadge value={row.marketing} /></p>
          </li>)}
        </ul>
        <table className="hidden w-full table-fixed border-collapse text-left text-[13px] @min-[700px]:table">
          <colgroup>
            <col className="w-[26%]" /><col className="w-[19%]" /><col className="w-[12%]" /><col className="w-[11%]" />
            <col className="w-[15%]" /><col className="w-[14%]" /><col className="w-[3%]" />
          </colgroup>
          <thead className="border-y border-fog bg-[#faf6fc] text-xs text-ash">
            <tr>
              <th scope="col" className="py-3 pr-2 pl-4">Contact</th>
              <th scope="col" className="px-2 py-3">Sources</th>
              <th scope="col" className="px-2 py-3">Fidélité</th>
              <th scope="col" className="px-2 py-3">Jeux</th>
              <th scope="col" className="px-2 py-3">Dernière activité</th>
              <th scope="col" className="px-2 py-3">E-mails marketing</th>
              <th scope="col" aria-label="Ouvrir" className="w-8" />
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, index) => <tr key={row.id} className="relative cursor-pointer border-b border-fog last:border-0 hover:bg-purple-haze/30 focus-within:bg-purple-haze/30">
              <td className="max-w-56 py-3 pr-2 pl-4"><ContactName row={row} position={index + 1} href={detail(row, index + 1)} /></td>
              <td className="px-2 py-3"><ContactSourceTags sources={row.sourceTypes} /></td>
              <td className="px-2 py-3"><LoyaltyProgress row={row} available={data.loyaltyAvailable} /></td>
              <td className="px-2 py-3">{data.independentOnly ? "Indisponible" : <GameCounts row={row} />}</td>
              <td className="px-2 py-3"><LastActivity row={row} /></td>
              <td className="px-2 py-3 text-xs text-ash"><ContactMarketingBadge value={row.marketing} /></td>
              <td className="pr-3 text-ash"><ChevronRight size={16} aria-hidden="true" /></td>
            </tr>)}
          </tbody>
        </table>
      </>}
      {!hideResults && <nav aria-label="Pagination des contacts" className="flex flex-wrap items-center justify-between gap-3 border-t border-fog px-4 py-3">
        <span className="text-sm text-ash">Page {query.page} sur {pages}{data.rows.length > 0 && <span className="ml-2">· {(query.page - 1) * query.perPage + 1}–{(query.page - 1) * query.perPage + data.rows.length} sur {data.total}</span>}</span>
        <div className="flex gap-2">
          {controls ? <Button type="button" disabled={query.page <= 1} onClick={() => controls.page(query.page - 1)}>Précédent</Button> :
            query.page > 1 ? <Button asChild><Link href={`${basePath}?${params(query.page - 1)}`}>Précédent</Link></Button> : <Button disabled>Précédent</Button>}
          {controls ? <Button type="button" disabled={query.page >= pages} onClick={() => controls.page(query.page + 1)}>Suivant</Button> :
            query.page < pages ? <Button asChild><Link href={`${basePath}?${params(query.page + 1)}`}>Suivant</Link></Button> : <Button disabled>Suivant</Button>}
        </div>
      </nav>}
    </SectionCard>
    <p className="text-xs text-ash">Un regroupement par adresse ne prouve pas l’identité d’une personne. Les préférences affichées ne constituent pas une autorisation d’envoi.</p>
  </div>;
}
