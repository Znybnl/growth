"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { loyaltyStatisticsDescription, loyaltyStatisticsTitle } from "@/components/merchant/loyalty-page-skeleton";
import { PageHeader, SectionCard } from "@/components/ui/workspace";
import { Button } from "@/components/ui/button";
import type { LoyaltyDashboard } from "@/lib/loyalty-statistics-server";

type Filters = { period: string; from: string; until: string; program: string; site: string };
const initial: Filters = { period: "30d", from: "", until: "", program: "", site: "" };
const number = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
const field = "mt-1.5 w-full rounded border border-fog bg-white px-3 py-2 text-sm text-carbon";
function day(value: string) { return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${value}T12:00:00Z`)); }
function fullDay(value: string) { return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T12:00:00Z`)); }
function Metric({ label, value, note, suffix = "" }: { label: string; value: number | null; note?: string; suffix?: string }) {
  return <div className="min-w-0 rounded-lg border border-fog bg-white p-4"><dt className="text-sm font-medium text-ash">{label}</dt><dd className="mt-2 text-2xl font-semibold tracking-tight text-carbon">{value === null ? <span className="text-sm font-medium text-ash">Non disponible</span> : `${number.format(value)}${suffix}`}</dd>{note && <p className="mt-1 text-xs text-ash">{note}</p>}</div>;
}
export function LoyaltyDashboardView() {
  const [form, setForm] = useState(initial);
  const [filters, setFilters] = useState(initial);
  const [data, setData] = useState<LoyaltyDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ period: filters.period });
    if (filters.period === "custom") { query.set("from", filters.from); query.set("until", filters.until); }
    if (filters.program) query.set("program", filters.program);
    if (filters.site) query.set("site", filters.site);
    fetch(`/api/loyalty/statistics?${query}`, { signal: controller.signal, cache: "no-store" })
      .then(async response => { if (!response.ok) throw new Error(); return await response.json() as LoyaltyDashboard; })
      .then(result => setData(result))
      .catch(() => { if (!controller.signal.aborted) setError("Les statistiques sont momentanément indisponibles. Réessayez."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [filters, attempt]);
  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (form.period === "custom" && (!form.from || !form.until || form.from > form.until || (Date.parse(form.until) - Date.parse(form.from)) / 86400000 > 365)) { setError("Choisissez une période valide de 366 jours maximum."); return; }
    setLoading(true); setError(""); setFilters({ ...form });
  }
  const totals = data?.totals;
  return <div className="okado-loyalty-page space-y-6 font-inter">
    <PageHeader title={loyaltyStatisticsTitle} description={loyaltyStatisticsDescription} />
    <SectionCard>
      <form className="grid items-end gap-3 md:grid-cols-2 xl:grid-cols-4" onSubmit={apply}>
        <label className="text-sm font-medium">Période<select className={field} value={form.period} onChange={event => setForm({ ...form, period: event.target.value })}><option value="today">Aujourd’hui</option><option value="7d">7 derniers jours</option><option value="30d">30 derniers jours</option><option value="month">Mois en cours</option><option value="custom">Période personnalisée</option></select></label>
        {form.period === "custom" && <><label className="text-sm font-medium">Du<input className={field} type="date" required value={form.from} onChange={event => setForm({ ...form, from: event.target.value })} /></label><label className="text-sm font-medium">Au<input className={field} type="date" required value={form.until} onChange={event => setForm({ ...form, until: event.target.value })} /></label></>}
        <label className="text-sm font-medium">Programme<select className={field} value={form.program} onChange={event => setForm({ ...form, program: event.target.value })}><option value="">Tous les programmes</option>{data?.programs.map(program => <option key={program.id} value={program.id}>{program.reward}{program.active ? "" : " (inactif)"}</option>)}</select></label>
        <label className="text-sm font-medium">Établissement<select className={field} value={form.site} onChange={event => setForm({ ...form, site: event.target.value })}><option value="">Tous les établissements</option>{data?.locations.map(site => <option key={site.id} value={site.id}>{site.name}</option>)}</select></label>
        <Button type="submit" variant="primary" disabled={loading}>Appliquer</Button>
      </form>
      {data && <p className="mt-3 text-xs text-ash">Du {fullDay(data.from)} au {fullDay(data.until)} · Fuseau : {data.timeZone}. Les dates incluent toute la journée.</p>}
    </SectionCard>
    {loading ? <SectionCard><p role="status" className="text-sm text-ash">Chargement des statistiques…</p></SectionCard> : error ? <SectionCard><p role="alert" className="text-sm text-red-700">{error}</p><Button className="mt-3" onClick={() => { setLoading(true); setError(""); setAttempt(value => value + 1); }}>Réessayer</Button></SectionCard> : totals && data ? <>
      {totals.stamps === 0 && <p className="rounded-lg border border-fog bg-white p-4 text-sm text-ash">Aucun tampon attribué pour cette période et ces filtres.</p>}
      <section aria-label="Indicateurs principaux"><dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Clients actifs" value={totals.activeClients} /><Metric label="Nouveaux clients" value={totals.newClients} /><Metric label="Tampons attribués" value={totals.stamps} /><Metric label="Récompenses obtenues" value={totals.awardedRewards} note={totals.awardedRewards === null ? "Non disponible pour cet établissement." : undefined} /></dl></section>
      <SectionCard className="space-y-4"><div><h2 className="okado-section-title">Évolution de l’activité</h2><p className="mt-1 text-sm text-ash">{data.bucketDays === 1 ? "Par jour" : `Par période de ${data.bucketDays} jours`} · Les clients actifs sont distincts dans chaque période.</p></div><div className="h-64 min-w-0" aria-label="Évolution des tampons, clients actifs et récompenses"><ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 500, height: 256 }}><LineChart data={data.series} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="date" tickFormatter={day} minTickGap={30} fontSize={11} /><YAxis allowDecimals={false} fontSize={11} /><Tooltip labelFormatter={value => day(String(value))} /><Legend /><Line type="monotone" dataKey="stamps" name="Tampons" stroke="#8053a3" strokeWidth={2} dot={false} isAnimationActive={false} /><Line type="monotone" dataKey="clients" name="Clients actifs" stroke="#16867e" strokeWidth={2} dot={false} isAnimationActive={false} />{data.series.some(row => row.rewards !== null) && <Line type="monotone" dataKey="rewards" name="Récompenses obtenues" stroke="#d18336" strokeWidth={2} dot={false} isAnimationActive={false} />}<Line type="monotone" dataKey="usedRewards" name="Récompenses utilisées" stroke="#3362b3" strokeWidth={2} dot={false} isAnimationActive={false} /></LineChart></ResponsiveContainer></div>{totals.awardedRewards === null && <p className="text-xs text-ash">Les récompenses ne sont pas attribuables à un établissement.</p>}</SectionCard>
      <section className="space-y-3"><div><h2 className="okado-section-title">Récompenses</h2><p className="mt-1 text-sm text-ash">Les utilisations sont comptées sur la période ; les récompenses disponibles et leur taux sont établis à la date du relevé.</p></div><dl className="grid gap-3 sm:grid-cols-3"><Metric label="Récompenses utilisées" value={totals.usedRewards} note="Sur la période sélectionnée" /><Metric label="Récompenses disponibles" value={totals.availableRewards} note={totals.availableRewards === null ? "Non disponible pour cet établissement." : "Obtenues et non utilisées à ce jour"} /><Metric label="Taux d’utilisation" value={totals.rewardUsageRate === null ? null : totals.rewardUsageRate * 100} suffix=" %" note={totals.rewardUsageRate === null ? (filters.site ? "Non disponible pour cet établissement." : "Aucune récompense obtenue à ce jour.") : "des récompenses obtenues à ce jour"} /></dl></section>
      <section className="space-y-3"><div><h2 className="okado-section-title">Fidélisation</h2><p className="mt-1 text-sm text-ash">Les tampons correspondent à des actions de fidélité, pas nécessairement à des achats ou visites.</p></div><dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"><Metric label="Cycles en cours" value={totals.ongoingCycles} note={totals.ongoingCycles === null ? "Non disponible pour cet établissement." : "Stock à la date du relevé"} /><Metric label="Cycles terminés" value={totals.completedCycles} /><Metric label="Tampons par client actif" value={totals.stampsPerActiveClient} note={totals.stampsPerActiveClient === null ? "Aucun client actif sur la période." : undefined} /><Metric label="Clients récurrents" value={totals.multipleActionClients} note="Au moins deux tampons sur la période" /><Metric label="Part des clients récurrents" value={totals.recurrentClientShare === null ? null : totals.recurrentClientShare * 100} suffix=" %" note={totals.recurrentClientShare === null ? "Aucun client actif sur la période." : "des clients actifs"} /><Metric label="Clients ayant repris un cycle" value={totals.restartedCycleClients} /></dl>{filters.site && <p className="text-xs text-ash">Les cycles ne sont pas attribuables à un établissement.</p>}</section>
      {data.sites.length > 1 && <SectionCard className="space-y-3"><div><h2 className="okado-section-title">Activité par établissement</h2><p className="mt-1 text-sm text-ash">Un client présent dans plusieurs établissements est compté une fois dans le total, mais apparaît dans chaque établissement concerné.</p></div><ul className="divide-y divide-fog">{data.sites.map(site => <li key={site.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><span className="font-medium">{site.name}</span><span className="text-ash">{number.format(site.stamps)} tampons · {number.format(site.clients)} clients actifs · {number.format(site.usedRewards)} récompenses utilisées</span></li>)}</ul></SectionCard>}
    </> : null}
  </div>;
}
