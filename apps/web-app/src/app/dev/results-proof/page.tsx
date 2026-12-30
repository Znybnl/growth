import { Suspense } from "react";
import DataLoading from "@/app/(merchant)/data/loading";
import { ResultsDetailsSkeleton } from "@/components/merchant/results-skeleton";
import { DelayedProof } from "../delayed-proof";
import { PerformanceProof } from "../page-performance/proof";
import { notFound } from "next/navigation";

import { DataResultsPageView, ResultsCampaignView } from "@/components/merchant/data-results-view";
import { DataCampaignSelector, type DataCampaignOption } from "@/components/merchant/data-campaign-selector";
import { MetricCard, PageHeader } from "@/components/ui/workspace";
import { formatCurrency, formatPercent } from "@/lib/format";
import { parseCampaignSetupInput } from "@/lib/merchant-input";
import type {
  Campaign,
  CampaignEvent,
  CampaignKpi,
  CampaignPerformance,
  CampaignResultContacts,
  CampaignResults,
  LeadStatus,
  Merchant,
  MerchantLeadRow,
  Prize,
} from "@/lib/types";

export const metadata = { robots: { index: false, follow: false } };

type Scenario = "activity" | "no-activity" | "historical" | "many-contacts" | "contacts-error";

const merchant: Merchant = {
  id: "results-proof-merchant",
  companyName: "Maison Botanique",
  logoText: "Maison Botanique",
  industry: "Beauté",
  onboardingCompleted: true,
  createdAt: "2026-10-15T00:00:00.000Z",
};

const campaignId = "results-proof-campaign";
const campaignTitle = "Jeu de bienvenue — Les rendez-vous de novembre";
const demoCampaignOptions: DataCampaignOption[] = [
  { id: campaignId, title: campaignTitle, scans: 384, participations: 112, isActive: true },
  { id: "results-proof-paused", title: "Lancement des fêtes", scans: 76, participations: 19, isActive: false },
];

export default async function ResultsProofPage({ searchParams }: {
  searchParams: Promise<{ scenario?: string; layout?: string; q?: string; code?: string; emailStatus?: string; page?: string; slow?: string; shell?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") notFound();

  const params = await searchParams;
  const scenario = params.scenario ?? "activity";
  const layout = params.layout ?? "after";
  const query = params.q?.trim() ?? params.code?.trim() ?? "";
  const emailStatus = params.emailStatus === "attention" ? "attention" : undefined;
  const requestedPage = Number.parseInt(params.page ?? "1", 10);
  const page = Number.isFinite(requestedPage) ? Math.max(requestedPage, 1) : 1;
  if (!(["activity", "no-activity", "historical", "many-contacts", "contacts-error"] as string[]).includes(scenario)) notFound();
  if (layout !== "before" && layout !== "after") notFound();

  const dataView = makeFixture(scenario as Scenario, query, emailStatus, page);

  const details = <ResultsCampaignView campaignId={campaignId} dataView={dataView} query={query} emailStatus={emailStatus} />;
  const content = layout === "before" ? (
    <BeforeResultsView dataView={dataView} />
  ) : (
    <DataResultsPageView
      campaigns={demoCampaignOptions}
      selectedCampaign={demoCampaignOptions[0]}
      query={query}
      emailStatus={emailStatus}
      kpis={dataView.performance.kpis}
    >
      {params.slow === "details" ? (
        <Suspense fallback={<ResultsDetailsSkeleton />}><DelayedProof>{details}</DelayedProof></Suspense>
      ) : details}
    </DataResultsPageView>
  );

  if (params.shell === "1") return <PerformanceProof>{content}</PerformanceProof>;

  if (params.slow === "1" || params.slow === "details") {
    return (
      <PerformanceProof>
        {params.slow === "1" ? (
          <Suspense fallback={<DataLoading />}><DelayedProof>{content}</DelayedProof></Suspense>
        ) : content}
      </PerformanceProof>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-[1440px] bg-soft-white px-4 py-6 text-carbon sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">{content}</div>
    </main>
  );
}

function makeFixture(scenario: Scenario, query: string, emailStatus?: "attention", page = 1): CampaignResults {
  const noActivity = scenario === "no-activity";
  const manyContacts = scenario === "many-contacts";
  const campaignInput = parseCampaignSetupInput({
    id: campaignId,
    title: campaignTitle,
    subtitle: "Une surprise vous attend",
    creationMode: "wizard",
    gameType: "wheel",
    isActive: true,
    accent: {},
    rewardRules: {},
    presentation: {
      logo: {}, background: {}, heading: {}, button: {}, layout: {}, wheel: {},
      poster: { wheel: {} }, email: {},
    },
    prizes: [
      { id: `${campaignId}-prize-1`, label: "Soin botanique découverte", probability: 60,
        totalQuantity: 100, remainingQuantity: 34, estimatedUnitCost: 12 },
      { id: `${campaignId}-prize-2`, label: "Massage éclat visage — 30 minutes", probability: 30,
        totalQuantity: 40, remainingQuantity: 0, estimatedUnitCost: 28, purchaseRequired: true },
      { id: `${campaignId}-prize-3`, label: "Conseil personnalisé en boutique", probability: 10,
        totalQuantity: null, remainingQuantity: null, estimatedUnitCost: 0 },
    ],
    actions: [
      { id: `${campaignId}-google`, kind: "google", label: "Laisser un avis", url: "https://example.test/avis" },
      { id: `${campaignId}-custom`, kind: "custom", label: "Prendre rendez-vous", url: "https://example.test/rdv" },
    ],
  }, merchant.id);

  const campaign: Campaign = {
    ...campaignInput,
    id: campaignId,
    title: campaignTitle,
    createdAt: "2026-11-01T10:00:00.000Z",
  };
  const prizes: Prize[] = campaignInput.prizes.map((prize, index) => ({
    ...prize,
    id: prize.id || `${campaignId}-prize-${index + 1}`,
    campaignId,
    label: prize.label,
    totalQuantity: prize.totalQuantity ?? null,
    remainingQuantity: prize.remainingQuantity ?? null,
    estimatedUnitCost: prize.estimatedUnitCost ?? 0,
    purchaseRequired: prize.purchaseRequired ?? false,
    probability: prize.probability,
    sortOrder: index,
    createdAt: "2026-11-01T10:00:00.000Z",
  }));

  const kpis: CampaignKpi = noActivity
    ? {
        scans: 0, contacts: 0, optIns: 0, leads: 0, actions: 0, games: 0, wins: 0, redeemed: 0,
        conversionRate: 0, actionRate: 0, redemptionRate: 0, estimatedSpend: 0, costPerLead: 0, costPerRedeemed: 0,
      }
    : {
        scans: 384, contacts: manyContacts ? 51 : 86, optIns: 61, leads: manyContacts ? 51 : 86, actions: 34, games: 112, wins: 45, redeemed: 18,
        conversionRate: 29, actionRate: 0, redemptionRate: 40, estimatedSpend: 720, costPerLead: 8.37, costPerRedeemed: 40,
      };
  const performance: CampaignPerformance = { campaign, merchant, prizes, kpis };

  const normalizedQuery = query.toLocaleLowerCase("fr-FR");
  const allLeads = noActivity
    ? []
    : manyContacts
      ? makeManyLeads()
      : makeLeads(scenario === "historical");
  const filteredLeads = allLeads.filter((lead) => {
    const matchesQuery = !normalizedQuery || lead.email.toLocaleLowerCase("fr-FR").includes(normalizedQuery)
      || lead.redemptionCode?.toLocaleLowerCase("fr-FR").includes(normalizedQuery);
    const matchesEmailStatus = !emailStatus || (
      lead.status === "claimed" && ["failed", "bounced", "complained", "suppressed"].includes(lead.emailDeliveryStatus ?? "")
    );
    return matchesQuery && matchesEmailStatus;
  });
  const leadOffset = (page - 1) * 50;
  const leads = filteredLeads.slice(leadOffset, leadOffset + 50);
  const contactsData: CampaignResultContacts = {
    leads,
    leadTotal: filteredLeads.length,
    leadOffset,
    leadLimit: 50,
  };
  const dailyValues = scenario === "historical"
    ? [0, 0, 0, 0, 0, 0, 0]
    : [12, 0, 17, 24, 9, 31, 19];
  const dailyStats = dailyValues.map((participations, index) => ({
    label: new Date(Date.UTC(2026, 10, 24 + index)).toISOString().slice(0, 10),
    participations: noActivity ? 0 : participations,
    redeemed: noActivity || scenario === "historical" ? 0 : [0, 1, 0, 3, 2, 5, 7][index],
  }));
  const eventDate = scenario === "historical" ? "2026-10-30" : "2026-11-30";
  const events: CampaignEvent[] = noActivity ? [] : [
    { id: "results-event-1", campaignId, leadId: "results-lead-1", eventType: "prize_redeemed", createdAt: `${eventDate}T15:12:00.000Z` },
    { id: "results-event-2", campaignId, leadId: "results-lead-2", eventType: "lead_created", createdAt: `${eventDate}T14:38:00.000Z` },
    { id: "results-event-3", campaignId, eventType: "social_clicked", metadata: { actionId: `${campaignId}-google` }, createdAt: `${eventDate}T13:52:00.000Z` },
  ];
  const contacts: Promise<CampaignResultContacts> = scenario === "contacts-error"
    ? Promise.reject(new Error("Synthetic contacts loading failure"))
    : manyContacts
      ? new Promise((resolve) => setTimeout(() => resolve(contactsData), 4_000))
      : Promise.resolve(contactsData);
  if (scenario === "contacts-error") void contacts.catch(() => undefined);

  return {
    performance,
    contacts,
    events,
    dailyStats,
    actionVolumes: noActivity
      ? []
      : [
          { actionIndex: 0, actionId: `${campaignId}-google`, value: 22 },
          { actionIndex: 1, actionId: `${campaignId}-custom`, value: 12 },
          ...(scenario === "historical" ? [{ actionIndex: 4, actionId: null, value: 7 }] : []),
        ],
    undatedRedemptions: scenario === "historical" ? 2 : 0,
  };
}

function makeLeads(historical = false): MerchantLeadRow[] {
  const leadRows: Array<{
    id: string;
    firstName: string;
    email: string;
    status: LeadStatus;
    prizeLabel: string;
    prizeId: string;
    redemptionCode: string;
    marketingConsent: boolean;
    createdAt: string;
    emailDeliveryStatus?: MerchantLeadRow["emailDeliveryStatus"];
    emailErrorMessage?: string;
    consentTimestamp?: string;
    redeemedAt?: string;
  }> = [
    { id: "results-lead-1", firstName: "Camille", email: "camille@example.test", status: "redeemed",
      prizeLabel: "Soin botanique découverte", prizeId: `${campaignId}-prize-1`, redemptionCode: "OK-4F7A2",
      marketingConsent: true, consentTimestamp: "2026-11-30T12:00:00.000Z", redeemedAt: "2026-11-30T15:12:00.000Z",
      emailDeliveryStatus: "delivered", createdAt: "2026-11-30T12:00:00.000Z" },
    { id: "results-lead-2", firstName: "Alexandre", email: "alexandre@example.test", status: "claimed",
      prizeLabel: "Massage éclat visage — 30 minutes", prizeId: `${campaignId}-prize-2`, redemptionCode: "OK-6B8C1",
      marketingConsent: true, consentTimestamp: "2026-11-30T11:26:00.000Z", emailDeliveryStatus: "failed",
      emailErrorMessage: "Adresse de démonstration indisponible.", createdAt: "2026-11-30T11:26:00.000Z" },
    { id: "results-lead-3", firstName: "Morgan", email: "morgan@example.test", status: "expired",
      prizeLabel: "Soin botanique découverte", prizeId: `${campaignId}-prize-1`, redemptionCode: "OK-3D5E9",
      marketingConsent: false, createdAt: "2026-11-29T17:42:00.000Z" },
    { id: "results-lead-4", firstName: "Sam", email: "sam@example.test", status: "lost",
      prizeLabel: "Conseil personnalisé en boutique", prizeId: `${campaignId}-prize-3`, redemptionCode: "OK-8A2C4",
      marketingConsent: false, createdAt: "2026-11-29T16:03:00.000Z" },
  ];

  const dateInFixturePeriod = (value?: string) => historical && value
    ? value.replace("2026-11-30", "2026-10-30").replace("2026-11-29", "2026-10-29")
    : value;

  return leadRows.map((lead) => ({
    ...lead,
    createdAt: dateInFixturePeriod(lead.createdAt) ?? lead.createdAt,
    consentTimestamp: dateInFixturePeriod(lead.consentTimestamp),
    redeemedAt: dateInFixturePeriod(lead.redeemedAt),
    campaignId,
    campaignTitle,
    goalType: null,
    actionConfirmed: false,
    prizeUsageConditions: "Présentez ce code à l’accueil. Valable selon les disponibilités.",
  }));
}

function makeManyLeads(): MerchantLeadRow[] {
  const templates = makeLeads();
  return Array.from({ length: 51 }, (_, index) => {
    const number = String(index + 1).padStart(3, "0");
    const template = templates[index % templates.length];
    return {
      ...template,
      id: `results-many-lead-${number}`,
      firstName: `Contact ${number}`,
      email: `contact-${number}@example.test`,
      redemptionCode: `OK-${number}A2C4`,
      createdAt: new Date(Date.UTC(2026, 10, 30 - (index % 28), 12)).toISOString(),
    };
  });
}

function BeforeResultsView({ dataView }: { dataView: CampaignResults }) {
  const kpis = dataView.performance.kpis;
  return (
    <div className="space-y-6" data-testid="results-before">
      <section className="px-1 py-2">
        <PageHeader
          eyebrow="Données de campagne"
          title={campaignTitle}
          description="Visualisez les indicateurs clés, le stock de dotation et les données de saisie exportables pour chaque campagne."
          actions={<a href="#details" className="okado-filled-action px-5">Modifier la campagne</a>}
        />
        <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-end">
          <DataCampaignSelector campaigns={demoCampaignOptions} selectedCampaignId={campaignId} />
          <LegacySearchField />
        </div>
      </section>

      <section className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6" data-testid="results-kpis-before">
        {[
          ["Scans", String(kpis.scans)],
          ["Participations", String(kpis.games)],
          ["Opt-ins", String(kpis.optIns)],
          ["Conversion", formatPercent(kpis.conversionRate)],
          ["Lots retirés", String(kpis.redeemed)],
          ["Coût / participation", formatCurrency(kpis.games ? kpis.estimatedSpend / kpis.games : 0)],
        ].map(([label, value]) => <MetricCard key={label} label={label} value={value} />)}
      </section>

      <section id="details" className="grid gap-4 sm:grid-cols-2">
        <LegacyHistogram title="Participations par jour" eyebrow="Participations" bars={dataView.dailyStats.map((point) => ({ label: point.label, value: point.participations }))} />
        <LegacyHistogram title="Lots retirés par jour" eyebrow="Retraits" bars={dataView.dailyStats.map((point) => ({ label: point.label, value: point.redeemed }))} />
      </section>

      <section className="okado-card p-5 sm:p-6">
        <p className="okado-label">Saisies et export</p>
        <h2 className="okado-section-title mt-2">Contacts, statuts et consentements</h2>
        <p className="mt-3 text-sm leading-5 text-ash">Le champ de recherche reste en haut de la page, à côté de la campagne analysée.</p>
      </section>
    </div>
  );
}

function LegacySearchField() {
  return (
    <div className="w-full min-w-0 flex-1">
      <input
        aria-label="E-mail ou code de retrait"
        placeholder="Rechercher un e-mail ou un code de retrait"
        className="w-full rounded-[var(--okado-radius-control)] border border-border bg-white px-3 py-3 text-sm text-carbon outline-none sm:px-4"
      />
    </div>
  );
}

function LegacyHistogram({ title, eyebrow, bars }: {
  title: string;
  eyebrow: string;
  bars: Array<{ label: string; value: number }>;
}) {
  const maximum = Math.max(...bars.map((bar) => bar.value), 1);
  return (
    <section className="okado-card p-5 sm:p-6" aria-label={title}>
      <p className="okado-label">{eyebrow}</p>
      <h2 className="okado-section-title mt-2">{title}</h2>
      <div className="mt-6 grid h-[240px] grid-cols-7 gap-2 sm:gap-3">
        {bars.map((bar) => (
          <div key={bar.label} className="flex min-w-0 flex-col items-center justify-end gap-3">
            <span className="text-xs font-semibold text-graphite sm:text-sm">{bar.value}</span>
            <div className="flex h-full w-full items-end rounded-[4px] bg-purple-haze p-1">
              <div className="w-full rounded-[4px] bg-aubergine" style={{ height: `${Math.max(10, (bar.value / maximum) * 100)}%` }} />
            </div>
            <span className="whitespace-nowrap text-[11px] text-ash">{bar.label.slice(-2)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
