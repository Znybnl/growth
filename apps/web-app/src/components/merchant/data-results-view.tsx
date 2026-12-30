import { Suspense, type ReactNode } from "react";
import Link from "next/link";

import { DataCampaignSelector, type DataCampaignOption } from "@/components/merchant/data-campaign-selector";
import { ResultsContactsSkeleton, ResultsTimelineSkeleton } from "@/components/merchant/results-skeleton";
import { DataSearchForm } from "@/components/merchant/data-search-form";
import { ConsumptionRateInfo } from "@/components/merchant/consumption-rate-info";
import { FileDownloadButton } from "@/components/merchant/download-feedback";
import { LeadPrizeActions } from "@/components/merchant/lead-prize-actions";
import { RewardEmailActions } from "@/components/merchant/reward-email-actions";
import { EmailErrorDetail } from "@/components/merchant/email-error-detail";
import { PrizeStockActions } from "@/components/merchant/prize-stock-actions";
import { MetricCard, PageHeader, ResponsiveTable, StatusNotice } from "@/components/ui/workspace";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  formatCurrency,
  formatDateTime,
  formatPercent,
  leadStatusLabel,
  rewardEmailStatusLabel,
} from "@/lib/format";
import {
  buildActionVolumes,
  getResultsBarWidth,
  getResultsCountMaximum,
  type ActionVolume,
} from "@/lib/data-results-presentation";
import type {
  CampaignEvent,
  CampaignKpi,
  CampaignResultContacts,
  CampaignResults,
  MerchantLeadRow,
  RewardEmailDeliveryStatus,
} from "@/lib/types";

const utcShortDateFormatter = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "short",
  timeZone: "UTC",
});

export function DataResultsPageView({
  campaigns,
  selectedCampaign,
  query,
  emailStatus,
  kpis,
  children,
}: {
  campaigns: DataCampaignOption[];
  selectedCampaign: DataCampaignOption;
  query: string;
  emailStatus?: "attention";
  kpis: CampaignKpi | null;
  children: ReactNode;
}) {
  return (
    <div className="space-y-6">
      <section className="px-1 py-1">
        <PageHeader
          title="Résultats"
          description="Suivez les performances de vos jeux, vos contacts et vos gains."
          className="[&_.okado-page-title]:mt-0"
          actions={
            <Link
              href={`/campaigns/${selectedCampaign.id}/edit/guided`}
              prefetch={false}
              className="okado-filled-action px-5"
            >
              Modifier le jeu
            </Link>
          }
        />

        <div className="mt-4 max-w-2xl">
          <DataCampaignSelector
            campaigns={campaigns}
            selectedCampaignId={selectedCampaign.id}
            query={query}
            emailStatus={emailStatus}
          />
        </div>
        <a
          href="#results-contacts"
          className="mt-3 inline-flex min-h-10 items-center text-sm font-medium text-aubergine underline decoration-aubergine/30 underline-offset-4 hover:decoration-aubergine focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aubergine/40"
        >
          Voir les contacts et gains
        </a>
      </section>

      {kpis ? <ResultsKpis kpis={kpis} /> : null}

      {children}
    </div>
  );
}

export function ResultsCampaignView({
  campaignId,
  dataView,
  query,
  emailStatus,
}: {
  campaignId: string;
  dataView: CampaignResults;
  query: string;
  emailStatus?: "attention";
}) {
  const kpis = dataView.performance.kpis;
  const engagementMaximum = getResultsCountMaximum(
    kpis.scans,
    kpis.games,
    kpis.contacts,
    kpis.optIns,
    kpis.redeemed,
  );
  const actionVolumes = buildActionVolumes(dataView.actionVolumes, dataView.performance.campaign.actions);
  const actionVolumeMaximum = getResultsCountMaximum(...actionVolumes.map((item) => item.value));
  const chartColor = resultChartColor(dataView.performance.campaign.accent.signal);

  return (
    <>
      <section className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <Histogram
          eyebrow="Participations"
          title="Participations par jour"
          bars={dataView.dailyStats.map((item) => ({ label: item.label, value: item.participations }))}
          color={chartColor}
          emptyMessage={kpis.games > 0
            ? "Aucune participation enregistrée sur ces 7 jours."
            : "Aucune participation enregistrée sur cette période."}
          emptyFollowup={kpis.games > 0
            ? `${kpis.games.toLocaleString("fr-FR")} participations figurent dans les résultats cumulés du jeu.`
            : "Les participations apparaîtront ici dès qu’elles seront enregistrées."}
        />
        <Histogram
          eyebrow="Retraits"
          title="Lots retirés par jour"
          bars={dataView.dailyStats.map((item) => ({ label: item.label, value: item.redeemed }))}
          color="var(--color-deep-plum)"
          emptyMessage={kpis.redeemed > 0
            ? "Aucun retrait enregistré sur ces 7 jours."
            : "Aucun retrait enregistré sur cette période."}
          emptyFollowup={kpis.redeemed > 0
            ? `${kpis.redeemed.toLocaleString("fr-FR")} retraits figurent dans les résultats cumulés du jeu.`
            : "Les retraits apparaîtront ici dès qu’ils seront enregistrés."}
        />
      </section>

      {Boolean(dataView.undatedRedemptions) ? (
        <StatusNotice tone="warning">
          {dataView.undatedRedemptions} retrait(s) historique(s) sans date vérifiable : inclus dans le total,
          mais non répartis par jour. Aucune date n’a été estimée.
        </StatusNotice>
      ) : null}

      <section className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <EngagementSummary kpis={kpis} maximum={engagementMaximum} color={chartColor} />
        {actionVolumes.length > 0 ? (
          <MarketingActionsChart items={actionVolumes} maximum={actionVolumeMaximum} color={chartColor} />
        ) : null}
      </section>

      <PrizeInventory prizes={dataView.performance.prizes} />

      <section
        id="results-contacts"
        aria-labelledby="results-contacts-title"
        className="okado-card min-w-0 p-4 sm:p-5"
      >
        <div className="grid gap-4 md:grid-cols-[minmax(0,0.85fr)_minmax(18rem,1.15fr)] md:items-end">
          <div className="min-w-0">
            <h2 id="results-contacts-title" className="okado-section-title">Contacts et gains</h2>
            <p className="mt-2 text-sm leading-5 text-ash">
              Recherchez dans les contacts et gains de ce jeu.
            </p>
          </div>
          <DataSearchForm campaignId={campaignId} initialValue={query} />
        </div>

        {emailStatus === "attention" ? (
          <div className="mt-4">
            <StatusNotice tone="warning">
              Cette vue affiche les e-mails en échec pour un gain attribué et encore à retirer. Consultez les détails dans la colonne E-mail gain.
            </StatusNotice>
          </div>
        ) : null}

        <div className="mt-4">
          <Suspense fallback={<ResultsContactsSkeleton />}>
            <ResultsContacts
              campaignId={campaignId}
              contacts={dataView.contacts}
              purchaseRequiredPrizes={new Set(dataView.performance.prizes.filter((prize) => prize.purchaseRequired).map((prize) => prize.id))}
              query={query}
              emailStatus={emailStatus}
            />
          </Suspense>
        </div>
      </section>

      <Suspense fallback={<ResultsTimelineSkeleton />}>
        <ResultsTimeline
          events={dataView.events}
          contacts={dataView.contacts}
          color={dataView.performance.campaign.accent.signal}
        />
      </Suspense>
    </>
  );
}

function ResultsKpis({ kpis }: { kpis: CampaignKpi }) {
  const items: Array<{ label: string; value: string; labelAction?: ReactNode }> = [
    { label: "Scans", value: String(kpis.scans) },
    {
      label: "Participations",
      value: String(kpis.games),
      labelAction: (
        <ConsumptionRateInfo
          id="results-participations-help"
          label="À propos des participations"
          description="Les participations comptent les parties commencées, y compris celles des joueurs anonymes."
          align="right"
        />
      ),
    },
    {
      label: "Taux de conversion",
      value: formatPercent(kpis.conversionRate),
      labelAction: (
        <ConsumptionRateInfo
          id="results-conversion-help"
          label="À propos du taux de conversion"
          description="Calcul : participations ÷ scans × 100."
        />
      ),
    },
    { label: "Consentements marketing", value: String(kpis.optIns) },
    { label: "Lots retirés", value: String(kpis.redeemed) },
    {
      label: "Coût estimé / participation",
      value: formatCurrency(kpis.games ? kpis.estimatedSpend / kpis.games : 0),
      labelAction: (
        <ConsumptionRateInfo
          id="results-cost-help"
          label="À propos du coût estimé par participation"
          description="Calcul : coût estimé des lots ÷ participations."
          align="right"
        />
      ),
    },
  ];

  return (
    <section aria-labelledby="results-kpis-title" data-testid="results-kpis">
      <h2 id="results-kpis-title" className="okado-section-title mb-4">
        Résultats cumulés du jeu
      </h2>
      <div className="grid grid-cols-2 gap-x-3 gap-y-4 md:grid-cols-3 md:gap-x-5 xl:grid-cols-6">
        {items.map(({ label, value, labelAction }) => (
          <MetricCard
            key={label}
            label={label}
            value={value}
            labelAction={labelAction}
            className="flex h-full min-h-[88px] flex-col !p-3 [&_.okado-label]:!normal-case [&_.okado-label]:!tracking-normal [&_.okado-label]:!leading-tight [&_.okado-label:has(>span)]:relative [&_.okado-label:has(>span)]:pr-7 [&_.okado-label>span]:absolute [&_.okado-label>span]:top-0 [&_.okado-label>span]:right-0 [&>div+p]:!mt-auto [&>div+p]:pt-2 [&>div+p]:tabular-nums sm:!p-3"
          />
        ))}
      </div>
    </section>
  );
}

function Histogram({
  eyebrow,
  title,
  bars,
  color,
  emptyMessage,
  emptyFollowup,
}: {
  eyebrow: string;
  title: string;
  bars: Array<{ label: string; value: number }>;
  color: string;
  emptyMessage: string;
  emptyFollowup: string;
}) {
  const maximum = getResultsCountMaximum(...bars.map((bar) => bar.value));
  const hasActivity = bars.some((bar) => bar.value > 0);

  return (
    <section className="okado-card min-w-0 p-4 sm:p-5" aria-label={`${title}, 7 jours en UTC`}>
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
        <div className="min-w-0">
          <p className="okado-label">{eyebrow}</p>
          <h2 className="okado-section-title mt-2">{title}</h2>
        </div>
        <span className="shrink-0 text-xs font-medium text-ash">7 jours · UTC</span>
      </div>

      {hasActivity ? (
        <div className="mt-4">
          <div role="img" aria-label={`${title}, valeurs quotidiennes`}>
            <div className="grid h-40 grid-cols-7 gap-2 sm:h-44 sm:gap-3" aria-hidden="true">
              {bars.map((bar) => {
                const date = utcShortDateFormatter.format(new Date(`${bar.label}T00:00:00.000Z`));
                const ratio = getResultsBarWidth(bar.value, maximum);

                return (
                  <div key={bar.label} className="flex min-w-0 flex-col items-center justify-end gap-2">
                    <span className="text-xs font-semibold tabular-nums text-graphite">
                      {bar.value.toLocaleString("fr-FR")}
                    </span>
                    <div className="flex h-full w-full items-end border-b border-border">
                      {bar.value > 0 ? (
                        <div
                          className="w-full rounded-t-[3px]"
                          style={{ height: `${ratio}%`, backgroundColor: color }}
                        />
                      ) : null}
                    </div>
                    <span className="whitespace-nowrap text-[11px] leading-tight text-ash">{date}</span>
                  </div>
                );
              })}
            </div>
          </div>
          <ul className="sr-only">
            {bars.map((bar) => (
              <li key={bar.label}>
                {bar.label} UTC : {bar.value.toLocaleString("fr-FR")}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="mt-4 rounded-[var(--okado-radius-control)] border border-border bg-linen-canvas px-4 py-4">
          <p className="text-sm font-semibold text-graphite">{emptyMessage}</p>
          <p className="mt-1 text-sm leading-5 text-ash">{emptyFollowup}</p>
        </div>
      )}
    </section>
  );
}

function EngagementSummary({
  kpis,
  maximum,
  color,
}: {
  kpis: CampaignKpi;
  maximum: number;
  color: string;
}) {
  const groups = [
    {
      label: "Activité du jeu",
      metrics: [
        { label: "Scans", value: kpis.scans },
        { label: "Participations", value: kpis.games },
      ],
    },
    {
      label: "Collecte de contacts",
      metrics: [
        { label: "Contacts collectés", value: kpis.contacts },
        { label: "Consentements marketing", value: kpis.optIns },
      ],
    },
    {
      label: "Utilisation des gains",
      metrics: [{ label: "Lots retirés", value: kpis.redeemed }],
    },
  ];

  return (
    <section className="okado-card min-w-0 p-5 sm:p-6" aria-labelledby="results-engagement-title">
      <p className="okado-label">Performance</p>
      <h2 id="results-engagement-title" className="okado-section-title mt-2">Activité et engagement</h2>

      <div className="mt-5 grid gap-5 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-5">
        {groups.map((group) => (
          <div key={group.label} className="min-w-0">
            <h3 className="text-xs font-semibold uppercase tracking-[0.05em] text-slate">{group.label}</h3>
            <div className="mt-3 space-y-3">
              {group.metrics.map((metric) => (
                <div key={metric.label}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-sm text-slate">
                    <span className="min-w-0">{metric.label}</span>
                    <span className="shrink-0 font-semibold tabular-nums text-graphite">
                      {metric.value.toLocaleString("fr-FR")}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-sky-wash" aria-hidden="true">
                    {metric.value > 0 ? (
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${getResultsBarWidth(metric.value, maximum)}%`,
                          backgroundColor: color,
                        }}
                      />
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function PrizeInventory({
  prizes,
}: {
  prizes: CampaignResults["performance"]["prizes"];
}) {
  return (
    <section className="okado-card min-w-0 p-5 sm:p-6" aria-labelledby="results-prizes-title">
      <h2 id="results-prizes-title" className="okado-section-title">Lots et stock disponible</h2>

      {prizes.length ? (
        <ul className="mt-4 divide-y divide-border">
          {prizes.map((prize) => (
            <li key={prize.id} className="py-4 first:pt-0 last:pb-0">
              <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-3 sm:gap-4">
                <div className="min-w-0">
                  <h3 className="break-words font-semibold text-graphite">{prize.label}</h3>
                  <p className="mt-1 text-sm leading-5 text-ash">
                    Probabilité {prize.probability}% · coût estimé {formatCurrency(prize.estimatedUnitCost)}
                  </p>
                </div>
                <div className="min-w-[76px] text-right">
                  <p className="text-xs leading-4 text-ash">Stock disponible</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums text-graphite">
                    {prize.remainingQuantity ?? "Illimité"}
                  </p>
                </div>
              </div>
              <PrizeStockActions
                prizeId={prize.id}
                remainingQuantity={prize.remainingQuantity}
                totalQuantity={prize.totalQuantity}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-ash">Aucun lot configuré pour ce jeu.</p>
      )}
    </section>
  );
}

function MarketingActionsChart({
  items,
  maximum,
  color,
}: {
  items: ActionVolume[];
  maximum: number;
  color: string;
}) {
  return (
    <section className="okado-card min-w-0 p-5 sm:p-6" aria-labelledby="results-actions-title">
      <p className="okado-label">Actions marketing</p>
      <h2 id="results-actions-title" className="okado-section-title mt-2">
        Clics sur les actions marketing
      </h2>

      <div className="mt-5 space-y-4">
        {items.map((item) => (
          <div key={item.id}>
            <div className="mb-2 flex items-start justify-between gap-3 text-sm">
              <div className="min-w-0">
                <p className="break-words font-semibold text-graphite">{item.label}</p>
                {item.detail ? <p className="mt-0.5 break-words text-xs leading-4 text-ash">{item.detail}</p> : null}
              </div>
              <span className="shrink-0 font-semibold tabular-nums text-graphite">
                {item.value.toLocaleString("fr-FR")}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-sky-wash" aria-hidden="true">
              {item.value > 0 ? (
                <div
                  className="h-full rounded-full"
                  style={{ width: `${getResultsBarWidth(item.value, maximum)}%`, backgroundColor: color }}
                />
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function LeadsExportSection({
  campaignId,
  leads,
  purchaseRequiredPrizes,
  total,
  offset,
  limit,
  query,
  emailStatus,
}: {
  campaignId: string;
  leads: MerchantLeadRow[];
  purchaseRequiredPrizes: ReadonlySet<string>;
  total: number;
  offset: number;
  limit: number;
  query: string;
  emailStatus?: "attention";
}) {
  const currentPage = Math.floor(offset / limit) + 1;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const pageHref = (page: number) => {
    const params = new URLSearchParams({ campaign: campaignId, page: String(page) });
    if (query) params.set("q", query);
    if (emailStatus) params.set("emailStatus", emailStatus);
    return `/data?${params.toString()}`;
  };

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs leading-5 text-ash">L’export comprend tous les contacts du jeu.</p>
        <FileDownloadButton
          href={`/api/merchant/leads?format=csv&campaign=${campaignId}`}
          fileName="merchant-leads.csv"
          title="Exporter tous les contacts du jeu au format CSV"
          className="okado-primary-action cursor-pointer px-4"
        >
          <span className="flex items-center gap-2">
            Exporter les contacts
            <span className="text-xs font-medium opacity-75">CSV</span>
          </span>
        </FileDownloadButton>
      </div>

      <ResponsiveTable>
        <table className="okado-data-table w-full text-left text-sm">
          <thead className="okado-table-header">
            <tr>
              <th className="px-3 py-3">Participant</th>
              <th className="px-3 py-3">Statut</th>
              <th className="px-3 py-3">Lot</th>
              <th className="w-[150px] max-w-[150px] px-3 py-3">Email gain</th>
              <th className="px-3 py-3">Retrait</th>
              <th className="px-3 py-3">Consentement</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => (
              <tr key={lead.id}>
                <td data-label="Participant" className="border-b border-[#eef2f7] px-3 py-4">
                  <div className="break-words font-semibold text-graphite">{lead.firstName}</div>
                  <div className="break-all text-ash">{lead.email}</div>
                </td>
                <td data-label="Statut" className="border-b border-[#eef2f7] px-3 py-4 text-slate">
                  {!lead.contactPending && lead.status ? <StatusBadge tone={leadStatusTone(lead.status)}>{leadStatusLabel(lead.status)}</StatusBadge> : null}
                </td>
                <td data-label="Lot" className="border-b border-[#eef2f7] px-3 py-4 text-slate">
                  {lead.prizeLabel}
                  {lead.redemptionCode ? (
                    <div className="mt-1 break-all font-mono text-xs text-ash">{lead.redemptionCode}</div>
                  ) : null}
                  {lead.prizeUsageConditions ? (
                    <div className="mt-2 max-w-[280px] whitespace-pre-line rounded-[4px] bg-purple-haze px-3 py-2 text-xs leading-5 text-charcoal">
                      {lead.prizeUsageConditions}
                    </div>
                  ) : null}
                </td>
                <td data-label="E-mail gain" className="border-b border-[#eef2f7] px-3 py-4 align-top text-slate md:w-[150px] md:max-w-[150px]">
                  {!lead.contactPending ? (
                  <div className="w-[140px] max-w-full overflow-hidden">
                    <StatusBadge
                      tone={rewardEmailTone(lead.emailDeliveryStatus)}
                      className="max-w-full truncate"
                      title={rewardEmailStatusLabel(lead.emailDeliveryStatus)}
                    >
                      {rewardEmailStatusLabel(lead.emailDeliveryStatus)}
                    </StatusBadge>
                  </div>
                  ) : null}
                  {lead.emailDeliveredAt ? (
                    <div className="mt-1 truncate text-xs text-ash">Distribué le {formatDateTime(lead.emailDeliveredAt)}</div>
                  ) : lead.emailSentAt ? (
                    <div className="mt-1 truncate text-xs text-ash">Envoyé le {formatDateTime(lead.emailSentAt)}</div>
                  ) : null}
                  {lead.emailErrorMessage ? <EmailErrorDetail message={lead.emailErrorMessage} /> : null}
                  {lead.prizeId && !lead.contactPending && lead.status ? (
                    <RewardEmailActions
                      leadId={lead.id}
                      status={lead.status}
                      deliveryStatus={lead.emailDeliveryStatus}
                      permanentBounce={Boolean(lead.emailPermanentBounce)}
                    />
                  ) : null}
                </td>
                <td data-label="Retrait" className="border-b border-[#eef2f7] px-3 py-4 text-slate">
                  <LeadPrizeActions
                    leadId={lead.id}
                    status={lead.status}
                    hasPrize={Boolean(lead.prizeId)}
                    purchaseRequired={Boolean(lead.prizeId && purchaseRequiredPrizes.has(lead.prizeId))}
                    isExpired={isRewardExpired(lead.status, lead.rewardExpiresAt)}
                    contactPending={lead.contactPending}
                  />
                </td>
                <td data-label="Consentement" className="border-b border-[#eef2f7] px-3 py-4 text-slate">
                  {lead.marketingConsent && lead.consentTimestamp ? formatDateTime(lead.consentTimestamp) : "Non"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </ResponsiveTable>

      {total > limit ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5 text-sm">
          <p className="text-ash">
            {offset + 1}-{Math.min(offset + leads.length, total)} sur {total} saisies
          </p>
          <div className="flex items-center gap-2">
            {currentPage > 1 ? (
              <Link href={pageHref(currentPage - 1)} prefetch={false} className="okado-secondary-action okado-compact-action px-3">
                Précédent
              </Link>
            ) : null}
            <span className="rounded-[8px] bg-linen-canvas px-3 py-2 font-semibold text-graphite">
              Page {currentPage} / {totalPages}
            </span>
            {currentPage < totalPages ? (
              <Link href={pageHref(currentPage + 1)} prefetch={false} className="okado-secondary-action okado-compact-action px-3">
                Suivant
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

async function ResultsContacts({
  campaignId,
  contacts,
  purchaseRequiredPrizes,
  query,
  emailStatus,
}: {
  campaignId: string;
  contacts: Promise<CampaignResultContacts>;
  purchaseRequiredPrizes: ReadonlySet<string>;
  query: string;
  emailStatus?: "attention";
}) {
  const result = await contacts.catch(() => null);
  if (!result) {
    return (
      <StatusNotice tone="warning">
        Impossible de charger les contacts et les e-mails. Rechargez la page pour réessayer.
      </StatusNotice>
    );
  }

  return (
    <div className="space-y-3">
      {emailStatus === "attention" && result.leadTotal === 0 ? (
        <StatusNotice tone="success">Aucun e-mail à traiter pour ce jeu.</StatusNotice>
      ) : query && result.leadTotal === 0 ? (
        <StatusNotice tone="info">Aucun contact ni gain ne correspond à cette recherche.</StatusNotice>
      ) : !query && !emailStatus && result.leadTotal === 0 ? (
        <StatusNotice tone="info">
          Aucun contact n’a été enregistré pour ce jeu. Les participations anonymes restent comprises dans les indicateurs.
        </StatusNotice>
      ) : null}

      <LeadsExportSection
        campaignId={campaignId}
        leads={result.leads}
        purchaseRequiredPrizes={purchaseRequiredPrizes}
        total={result.leadTotal}
        offset={result.leadOffset}
        limit={result.leadLimit}
        query={query}
        emailStatus={emailStatus}
      />
    </div>
  );
}

async function ResultsTimeline({
  events,
  contacts,
  color,
}: {
  events: CampaignEvent[];
  contacts: Promise<CampaignResultContacts>;
  color: string;
}) {
  const result = events.some((event) => event.leadId) ? await contacts.catch(() => null) : null;
  const leadById = new Map(result?.leads.map((lead) => [lead.id, lead]));

  return (
    <section className="okado-card min-w-0 p-5 sm:p-6" aria-labelledby="results-timeline-title">
      <p className="okado-label">Chronologie</p>
      <h2 id="results-timeline-title" className="okado-section-title mt-2">Derniers événements</h2>

      {events.length ? (
        <ol className="mt-4 space-y-2">
          {events.slice(0, 8).map((event) => {
            const lead = event.leadId ? leadById.get(event.leadId) : undefined;

            return (
              <li
                key={event.id}
                className="flex min-w-0 items-center gap-3 rounded-[8px] border border-border bg-linen-canvas px-3 py-3 sm:px-4"
              >
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
                <p className="min-w-0 flex-1 break-words text-sm text-slate">
                  <span className="font-semibold text-graphite">{eventLabel(event.eventType)}</span>
                  {lead ? ` · ${lead.firstName}` : ""}
                </p>
                <time dateTime={event.createdAt} className="shrink-0 text-right text-xs text-ash">
                  {formatDateTime(event.createdAt)}
                </time>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="mt-4 text-sm text-ash">Aucun événement récent à afficher.</p>
      )}
    </section>
  );
}

function eventLabel(eventType: CampaignEvent["eventType"]) {
  switch (eventType) {
    case "scan":
      return "Scan";
    case "form_validated":
      return "Formulaire validé";
    case "form_started":
      return "Formulaire démarré";
    case "lead_created":
      return "Contact enregistré";
    case "review_clicked":
      return "Avis Google ouvert";
    case "review_confirmed":
      return "Avis confirmé";
    case "social_clicked":
      return "Action marketing ouverte";
    case "game_played":
      return "Partie lancée";
    case "prize_won":
      return "Lot gagné";
    case "prize_redeemed":
      return "Lot récupéré";
    case "prize_expired":
      return "Lot expiré";
    case "prize_reset":
      return "Lot réinitialisé";
    default:
      return String(eventType).replaceAll("_", " ");
  }
}

function isRewardExpired(status: string | null, rewardExpiresAt?: string) {
  return status === "expired" || (rewardExpiresAt ? new Date(rewardExpiresAt).getTime() < Date.now() : false);
}

function leadStatusTone(status: MerchantLeadRow["status"]) {
  switch (status) {
    case "redeemed":
      return "active" as const;
    case "claimed":
      return "info" as const;
    case "lost":
      return "muted" as const;
    case "expired":
      return "warning" as const;
    default:
      return "muted" as const;
  }
}

function rewardEmailTone(status?: RewardEmailDeliveryStatus) {
  switch (status) {
    case "delivered":
      return "active" as const;
    case "sent":
      return "info" as const;
    case "queued":
      return "warning" as const;
    case "failed":
    case "bounced":
    case "complained":
    case "suppressed":
      return "danger" as const;
    default:
      return "muted" as const;
  }
}

function resultChartColor(color: string) {
  return `color-mix(in srgb, ${color} 62%, var(--color-aubergine))`;
}
