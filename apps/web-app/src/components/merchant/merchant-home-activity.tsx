"use client";

import { Suspense, use, useState, useSyncExternalStore } from "react";
import { CalendarDays } from "lucide-react";
import { useMerchantHomeContactsVisibility } from "./merchant-home-contacts-visibility";
import { FieldSelect } from "@/components/ui/field";
import type { ContactsHomeIndicators } from "@/lib/contacts-home-indicators-server";
import type { LoyaltyHomeIndicators } from "@/lib/loyalty-home-indicators-server";

type Kind = "games" | "contacts" | "cards" | "stamps";
type Row = { date: string; values: (number | null)[] };
type ChartProps = {
  games: Row[] | null;
  contacts: Promise<ContactsHomeIndicators | null>;
  loyalty: Promise<LoyaltyHomeIndicators | null>;
};
const tabs = { games: "Jeux", contacts: "Contacts", cards: "Cartes Fidélité", stamps: "Tampons" };
const series = {
  games: { title: "Scans et participations par jour", labels: ["Scans", "Participations"] },
  contacts: { title: "Nouveaux contacts par jour", labels: ["Nouveaux contacts"] },
  cards: { title: "Nouvelles cartes par jour", labels: ["Nouvelles cartes"] },
  stamps: { title: "Tampons attribués par jour", labels: ["Tampons attribués"] },
};
const locale = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" });
const short = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const number = new Intl.NumberFormat("fr-FR");
const parseDay = (day: string) => new Date(day + "T12:00:00Z");
const subscribeToHydration = () => () => {};
const clientReady = () => true;
const serverPending = () => false;
const colors = ["var(--color-aubergine)", "var(--color-ash)"];

export function MerchantHomeActivity({ games, contacts, loyalty }: ChartProps) {
  const interactive = useSyncExternalStore(subscribeToHydration, clientReady, serverPending);
  const [kind, setKind] = useState<Kind>("games");
  const [period, setPeriod] = useState(7);
  const seriesVisible = useMerchantHomeContactsVisibility()?.seriesVisible ?? true;
  const selectedKind = !seriesVisible && kind === "contacts" ? "games" : kind;
  const tab = (tabKind: Kind) => (
    <button type="button" disabled={!interactive} className={"min-h-11 border-b-2 px-2.5 text-sm focus-visible:outline-2 focus-visible:outline-aubergine " +
      (selectedKind === tabKind ? "border-aubergine font-semibold text-aubergine" : "border-transparent text-ash hover:text-aubergine")}
      aria-pressed={selectedKind === tabKind} onClick={() => setKind(tabKind)}>{tabs[tabKind]}</button>
  );
  return <section className="okado-card min-w-0 overflow-hidden p-0" aria-labelledby="merchant-home-activity">
    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-5">
      <h2 id="merchant-home-activity" className="okado-section-title">Activité récente</h2>
      <label className="relative flex items-center">
        <CalendarDays className="pointer-events-none absolute left-3 size-4 text-aubergine" aria-hidden="true" />
        <FieldSelect aria-label="Période d’analyse" disabled={!interactive} value={period} onChange={event => setPeriod(Number(event.target.value))}
          className="min-h-10 rounded-xl pl-9 text-sm">
          {[7, 14, 30].map(days => <option value={days} key={days}>{days} derniers jours</option>)}
        </FieldSelect>
      </label>
    </div>
    <div className="flex flex-wrap gap-x-1 border-b border-fog px-3 sm:px-4" role="group" aria-label="Type d’activité">
      {tab("games")}
      {interactive && <>{seriesVisible && <Suspense fallback={null}><WhenAvailable result={contacts}>{tab("contacts")}</WhenAvailable></Suspense>}
      <Suspense fallback={null}><WhenAvailable result={loyalty}>{tab("cards")}{tab("stamps")}</WhenAvailable></Suspense></>}
    </div>
    <Suspense fallback={<p role="status" className="p-5 text-sm text-ash">Chargement de l’activité…</p>}>
      <ActivityContent kind={selectedKind} period={period} games={games} contacts={contacts} loyalty={loyalty} />
    </Suspense>
  </section>;
}

function WhenAvailable<T extends { state: string }>({ result, children }: { result: Promise<T | null>; children: React.ReactNode }) {
  const data = use(result);
  return data && data.state !== "absent" ? children : null;
}

function ActivityContent({ kind, period, games, contacts, loyalty }: ChartProps & { kind: Kind; period: number }) {
  const contactData = kind === "contacts" ? use(contacts) : null;
  const loyaltyData = kind === "cards" || kind === "stamps" ? use(loyalty) : null;
  const points = kind === "games" ? games :
    kind === "contacts" ? contactData?.days.map(day => ({ date: day.date, values: [day.count] })) :
    loyaltyData?.state === "ready" ? loyaltyData.days.map(day => ({ date: day.date, values: [day[kind]] })) : null;
  const rows = points?.slice(-period) ?? [];
  const { title } = series[kind];
  const contactsScope = contactData?.seriesScope === "game" ? "Jeux"
    : contactData?.seriesScope === "standard" ? "Jeux et ajouts manuels" : null;
  const labels = contactsScope ? [contactsScope] : series[kind].labels;
  const known = rows.flatMap(row => row.values.flatMap(value => value === null ? [] : [value]));
  const partial = rows.some(row => row.values.includes(null));
  const highest = Math.max(1, ...known);
  const step = Math.max(1, Math.ceil(highest / 4));
  const maximum = step * 4;
  const x = (n: number) => 2 + n * 96 / Math.max(1, rows.length - 1);
  const y = (value: number) => 96 - 92 * value / maximum;
  const dayLabels = rows.length > 1 ? [rows[0], rows[rows.length - 1]] : rows;
  return <div className="min-w-0 p-4 sm:px-5">
    <div className="flex flex-wrap justify-between gap-2">
      <h3 className="text-sm font-semibold text-carbon">{title}</h3>
      {(known.length > 0 || contactsScope) && <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ash">
        {labels.map((label, index) => <span key={label} className="inline-flex items-center gap-1.5">
          <span className="w-4 border-t-2" style={{ borderColor: colors[index], borderStyle: index ? "dashed" : "solid" }} aria-hidden="true" />{label}
        </span>)}
      </div>}
    </div>
    {rows.length > 0 && <p className="mt-1 text-xs text-ash" aria-live="polite">
      {locale.formatRange(parseDay(rows[0].date), parseDay(rows[rows.length - 1].date))} · {contactsScope ? "Premières collectes des contacts visibles" : "Données par jour"}
    </p>}
    {loyaltyData?.state === "no_program" ? <p className="mt-4 text-sm text-ash">Aucun programme de fidélité pour cet établissement.</p> :
      known.length === 0 ? <p className="mt-4 text-sm text-ash">Données indisponibles pour cette période.</p> :
      <div className="mt-4">
        <div className="flex gap-2" aria-hidden="true">
          <div className="flex w-10 shrink-0 flex-col justify-between pb-3 pt-1 text-right text-xs tabular-nums text-ash">
            {[4,3,2,1,0].map(tick => <span key={tick}>{number.format(step * tick)}</span>)}
          </div>
          <div className="min-w-0 flex-1">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="block h-36 w-full sm:h-44">
              {[4,3,2,1,0].map(tick => <line key={tick} x1={0} x2={100} y1={y(step*tick)} y2={y(step*tick)}
                stroke="var(--color-fog)" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />)}
              {labels.map((label, column) => {
                let contiguous = false;
                const line = rows.map((row, i) => {
                  const value = row.values[column];
                  if (value === null) { contiguous = false; return ""; }
                  const command = contiguous ? "L" : "M";
                  contiguous = true;
                  return command + x(i) + " " + y(value);
                }).join(" ");
                return <g key={label} fill={colors[column]}>
                  <path d={line} fill="none" stroke={colors[column]} strokeWidth="2" strokeDasharray={column ? "5 4" : undefined} vectorEffect="non-scaling-stroke" />
                  {rows.map((row, i) => row.values[column] === null ? null : <path key={row.date}
                    d={"M " + x(i) + " " + y(row.values[column]) + " h .14"} stroke={colors[column]}
                    strokeWidth="5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />)}
                </g>;
              })}
            </svg>
            <div className="flex justify-between text-xs text-ash">{dayLabels.map(row =>
              <span key={row.date}>{short.format(parseDay(row.date))}</span>)}</div>
          </div>
        </div>
        {partial && <p className="mt-2 text-xs text-ash">Données partielles. Les jours indisponibles laissent une interruption dans le graphique.</p>}
        {known.every(value => value === 0) && !partial && <p className="mt-2 text-xs text-ash">Aucune activité sur cette période.</p>}
      </div>}
    {rows.length > 0 && <details className="mt-4 border-t border-fog pt-2">
      <summary className="cursor-pointer text-sm font-semibold text-aubergine">Consulter les valeurs par jour</summary>
      <table className="mt-2 w-full text-left text-xs">
        <thead><tr className="border-b border-fog"><th scope="col" className="py-2">Date</th>
          {labels.map(label => <th key={label} scope="col" className="py-2 pl-2">{label}</th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={row.date} className="border-b border-fog">
          <th scope="row" className="py-2 font-medium">{short.format(parseDay(row.date))}</th>
          {row.values.map((value, i) => <td key={labels[i]} className="py-2 pl-2">{value === null ? "Indisponible" : number.format(value)}</td>)}
        </tr>)}</tbody>
      </table>
    </details>}
  </div>;
}
