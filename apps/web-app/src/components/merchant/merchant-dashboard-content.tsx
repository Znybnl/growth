import Link from "next/link";
import { ArrowRight, BarChart3, Gamepad2, Gift, PackageCheck, PackageX, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

import { DashboardQrAction } from "@/components/merchant/dashboard-qr-action";
import { DashboardRecentContacts } from "@/components/merchant/dashboard-recent-contacts";
import { DashboardActivityChart } from "@/components/merchant/dashboard-activity-chart";
import tableStyles from "@/components/merchant/dashboard-recent-campaigns.module.css";
import { DashboardRecentCampaigns } from "@/components/merchant/dashboard-recent-campaigns";
import { ConsumptionRateInfo } from "@/components/merchant/consumption-rate-info";
import { DashboardOperationalAlerts } from "@/components/merchant/dashboard-operational-alerts";
import { OnboardingWelcomeDialog } from "@/components/merchant/onboarding-welcome-dialog";
import { DashboardHeader } from "@/components/merchant/dashboard-header";
import { EmptyState, MetricCard } from "@/components/ui/workspace";
import { formatPercent } from "@/lib/format";
import { getMerchantBillingSummary } from "@/lib/billing";
import { calculateCampaignConsumptionMetrics } from "@/lib/dashboard-metrics";
import { stockState as getStockState } from "@/lib/metric-rules";
import type { MerchantDashboardData, MerchantRecentContact } from "@/lib/types";
import styles from "./merchant-dashboard-content.module.css";

type MerchantDashboardContentProps = {
  dashboard: MerchantDashboardData;
  contacts: Promise<MerchantRecentContact[] | null>;
  query: string;
  welcomeOpen?: boolean;
  isWorkspaceView?: boolean;
  home?: { header: ReactNode; overview: ReactNode; activity: ReactNode; canWrite: boolean };
};

export function MerchantDashboardContent({
  dashboard,
  contacts,
  query,
  welcomeOpen = false,
  isWorkspaceView = false,
  home,
}: MerchantDashboardContentProps) {
  const filteredCampaigns = query
    ? dashboard.campaigns.filter((item) =>
        `${item.campaign.title} ${item.campaign.subtitle}`.toLowerCase().includes(query),
      )
    : dashboard.campaigns;

  const merchantCampaignIds = new Set(filteredCampaigns.map((item) => item.campaign.id));

  const activeCampaigns = filteredCampaigns.filter((item) => item.campaign.isActive);
  const hasNoCampaigns = dashboard.campaigns.length === 0 && query.length === 0;
  const showFirstGameGuidance = hasNoCampaigns;
  const activeCampaignIds = new Set(activeCampaigns.map((item) => item.campaign.id));
  const campaignWins = filteredCampaigns.reduce((total, item) => total + item.kpis.wins, 0);
  const redeemedLots = filteredCampaigns.reduce((total, item) => total + item.kpis.redeemed, 0);
  const consumption = calculateCampaignConsumptionMetrics(campaignWins, redeemedLots);
  const participationCount = filteredCampaigns.reduce(
    (total, item) => total + item.kpis.games,
    0,
  );
  const showFirstParticipationGuidance = !isWorkspaceView && query.length === 0 && participationCount === 1;
  const showCreateAction = !showFirstGameGuidance && !showFirstParticipationGuidance;
  const isMerchantBillingLocked = !dashboard.merchant.workspaceId &&
    getMerchantBillingSummary(dashboard.merchant).isBillingLocked;
  const showDiffusionGuidance = !isWorkspaceView && query.length === 0 && activeCampaigns.length > 0 && participationCount === 0 && !isMerchantBillingLocked;
  const singleActiveCampaign = activeCampaigns.length === 1 ? activeCampaigns[0] : null;
  const activePrizeInventory = dashboard.prizeInventory.filter((item) =>
    activeCampaignIds.has(item.campaignId),
  );
  const campaignsForTable = [...filteredCampaigns].sort((a, b) =>
    b.campaign.createdAt.localeCompare(a.campaign.createdAt),
  );
  const stockState = (item: (typeof dashboard.prizeInventory)[number]) => {
    if (item.remainingQuantity === 0) {
      return { label: "Épuisé", tone: "danger", icon: PackageX } as const;
    }

    if (getStockState(item.remainingQuantity, item.totalQuantity) === "low") {
      return { label: "Stock faible", tone: "warning", icon: TriangleAlert } as const;
    }

    return { label: "Disponible", tone: "success", icon: PackageCheck } as const;
  };
  const activityPoints = dashboard.activityPoints;

  return (
    <div className="min-w-0 space-y-5 overflow-x-hidden">
      <OnboardingWelcomeDialog open={welcomeOpen} />
      {home?.header ?? <DashboardHeader
        actions={!isWorkspaceView || showCreateAction ? (
          <>
            {!isWorkspaceView ? (
              <Link href="/caisse" prefetch={false} className="okado-secondary-action gap-2 px-4">
                <PackageCheck className="size-4" aria-hidden="true" /> Valider un retrait
              </Link>
            ) : null}
            {showCreateAction ? (
              <Link href="/campaigns/new/guided" prefetch={false}
                className={`${showDiffusionGuidance ? "okado-secondary-action" : "okado-filled-action"} px-5`}>
                Créer un jeu
              </Link>
            ) : null}
          </>
        ) : undefined}
      />}

      <DashboardOperationalAlerts />

      {home?.canWrite === false ? null : showFirstGameGuidance ? (
        <DashboardGuidance
          title="Créez votre premier jeu"
          description="Choisissez un modèle, personnalisez votre jeu et offrez à vos clients une bonne raison de revenir."
          icon={<Gamepad2 className="size-5" aria-hidden="true" />}
          action={
            <Link href="/campaigns/new/guided" prefetch={false} className="okado-filled-action w-full justify-center gap-2 px-4 sm:w-auto">
              Créer mon premier jeu <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          }
        />
      ) : showFirstParticipationGuidance ? (
        <DashboardGuidance
          title="Votre première participation est enregistrée"
          description="Consultez les résultats disponibles pour suivre les participations de vos jeux."
          icon={<BarChart3 className="size-5" aria-hidden="true" />}
          action={
            <Link href="/data" prefetch={false} className="okado-filled-action w-full justify-center gap-2 px-4 sm:w-auto">
              Voir mes résultats <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          }
        />
      ) : showDiffusionGuidance ? (
        <DashboardGuidance
          title={singleActiveCampaign ? "Votre jeu est prêt !" : "Vos jeux sont prêts à être diffusés"}
          description="Affichez le QR code de diffusion dans votre établissement pour permettre à vos clients de participer."
          icon={<Gamepad2 className="size-5" aria-hidden="true" />}
          action={singleActiveCampaign ? (
            <div className="grid gap-2 sm:grid-cols-2">
              <DashboardQrAction key={singleActiveCampaign.campaign.id} campaignId={singleActiveCampaign.campaign.id} />
              <Link
                href={`/campaigns/${encodeURIComponent(singleActiveCampaign.campaign.id)}/visuals`}
                prefetch={false}
                className={`okado-secondary-action px-4 ${styles.posterAction}`}
              >
                Personnaliser l’affiche
              </Link>
            </div>
          ) : (
            <Link href="/campaigns" prefetch={false} className="okado-filled-action w-full justify-center gap-2 px-4 sm:w-auto">
              Voir mes jeux <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          )}
        />
      ) : null}

      {home?.overview ?? <section className={`grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4 ${styles.kpis}`} data-testid="dashboard-kpis" aria-label="Indicateurs clés">
        <MetricCard label="Jeux actifs" value={String(activeCampaigns.length)} />
        <MetricCard label="Participations" value={String(participationCount)} />
        <MetricCard label="Lots retirés" value={String(consumption.lotsUsed)} />
        <MetricCard
          label="Taux de consommation"
          labelAction={<ConsumptionRateInfo id="dashboard-consumption-help" />}
          className="[&_.okado-label]:inline-flex [&_.okado-label]:items-center [&_.okado-label]:gap-1"
          value={formatPercent(consumption.consumptionRate)}
        />
      </section>}

      <section className="min-w-0 space-y-6">
        {home?.activity ?? <DashboardActivityChart
          eyebrow="Activité récente"
          title="Scans et participations par jour"
          points={activityPoints}
        />}

        <DashboardRecentCampaigns campaigns={campaignsForTable} />
      </section>

      <DashboardRecentContacts contacts={contacts} campaignIds={merchantCampaignIds} />

      <section className={`okado-card min-w-0 p-5 md:p-6 ${tableStyles.section}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="okado-label">Stocks et retraits</p>
            <h2 id="dashboard-stock-title" className="okado-section-title mt-2">
              Lots à remettre et stock disponible
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-ash">
              Retrouvez les gains qui attendent un retrait et le stock restant pour chaque lot.
            </p>
          </div>
          <Link href="/caisse" prefetch={false} className="okado-link inline-flex items-center gap-2 text-sm">
            Voir les retraits <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        {activePrizeInventory.length ? (
          <div className="mt-6">
            <table role="table" className={tableStyles.table} aria-labelledby="dashboard-stock-title">
              <colgroup>
                <col /><col className={tableStyles.stockCampaignColumn} />
                <col className={tableStyles.stockCountColumn} /><col className={tableStyles.stockRemainingColumn} />
                <col className={tableStyles.stockStatusColumn} />
              </colgroup>
              <thead role="rowgroup">
                <tr role="row" className="okado-table-header">
                  <th role="columnheader" scope="col">Lot</th>
                  <th role="columnheader" scope="col">Jeu</th>
                  <th role="columnheader" scope="col" data-align="right">À retirer</th>
                  <th role="columnheader" scope="col" data-align="right">Stock restant</th>
                  <th role="columnheader" scope="col">État</th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {activePrizeInventory.map((item) => {
                  const state = stockState(item);
                  const StateIcon = state.icon;
                  return (
                    <tr role="row" key={item.prizeId}>
                      <th role="rowheader" scope="row" className={tableStyles.name}>
                        <div className="flex min-w-0 items-center gap-3">
                          <Gift className="size-4 shrink-0 text-aubergine" aria-hidden="true" />
                          <span className="truncate font-semibold text-carbon" title={item.prizeLabel}>{item.prizeLabel}</span>
                        </div>
                      </th>
                      <td role="cell" className={tableStyles.detail}>
                        <span className="block truncate" title={item.campaignTitle}>{item.campaignTitle}</span>
                      </td>
                      <td role="cell" data-align="right">
                        <span className={tableStyles.mobileLabel} aria-hidden="true">À retirer</span>
                        {item.pendingRedemptions}
                      </td>
                      <td role="cell" data-align="right">
                        <span className={tableStyles.mobileLabel} aria-hidden="true">Stock restant</span>
                        {item.remainingQuantity === null
                          ? "Illimité"
                          : `${item.remainingQuantity}${item.totalQuantity === null ? "" : ` / ${item.totalQuantity}`}`}
                      </td>
                      <td role="cell" className={tableStyles.stockStatus}>
                        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${state.tone === "danger" ? "text-coral-alert" : state.tone === "warning" ? "text-amber-700" : "text-emerald-700"}`}>
                          <StateIcon className="size-4 shrink-0" aria-hidden="true" />{state.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-6">
            <EmptyState
              title="Aucun lot dans les jeux actifs"
              description="Les lots des jeux actifs apparaîtront ici dès qu’un jeu en contient."
            />
          </div>
        )}
      </section>
    </div>
  );
}

function DashboardGuidance({ title, description, icon, action }: {
  title: string;
  description: string;
  icon: ReactNode;
  action: ReactNode;
}) {
  return (
    <section className="okado-card flex min-w-0 flex-col gap-4 border-l-[3px] border-l-aubergine p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 md:p-5"
      aria-labelledby="dashboard-guidance-title" data-testid="dashboard-guidance">
      <div className="flex min-w-0 items-start gap-3 sm:gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-purple-haze text-aubergine">
          {icon}
        </span>
        <div className="min-w-0">
          <p className="okado-label">À faire maintenant</p>
          <h2 id="dashboard-guidance-title" className="okado-section-title mt-2">{title}</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-ash">{description}</p>
        </div>
      </div>
      <div className="shrink-0 sm:pl-2">{action}</div>
    </section>
  );
}
