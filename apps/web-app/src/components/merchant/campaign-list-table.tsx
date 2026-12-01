import Link from "next/link";
import { CampaignActionsMenu } from "@/components/merchant/campaign-actions-menu";
import { ConsumptionRateInfo } from "@/components/merchant/consumption-rate-info";
import { EmptyState } from "@/components/ui/workspace";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatPercent, gameTypeLabel } from "@/lib/format";
import { calculateCampaignConsumptionMetrics } from "@/lib/dashboard-metrics";
import type { CampaignListItem } from "@/lib/types";
import styles from "./campaign-list.module.css";

const countFormatter = new Intl.NumberFormat("fr-FR");

export function CampaignListTable({ campaigns, hasGames, allowAdminDuplicate = false }: {
  campaigns: CampaignListItem[];
  hasGames: boolean;
  allowAdminDuplicate?: boolean;
}) {
  return (
  <section className={styles.section} aria-label="Liste des jeux">
    {campaigns.length ? (
      <div role="table" aria-label="Jeux et indicateurs">
        <div role="rowgroup" className={styles.header}>
          <div role="row" className={`okado-table-header ${styles.row}`}>
            <span role="columnheader">Nom</span>
            <span role="columnheader" className={styles.numericHeader}>Participations</span>
            <span role="columnheader" className={styles.numericHeader}>Gagnants</span>
            <span role="columnheader" className={styles.numericHeader}>Lots retirés</span>
            <span role="columnheader" className={`${styles.consumption} ${styles.numericHeader}`}>
              Taux de consommation <ConsumptionRateInfo id="campaign-consumption-help" />
            </span>
            <span role="columnheader" className="sr-only">Actions</span>
          </div>
        </div>
        <div role="rowgroup">
          {campaigns.map((item) => {
            const { lotsUsed, consumptionRate } = calculateCampaignConsumptionMetrics(item.wins, item.redeemed);
            const metrics = [
              ["Participations", item.games],
              ["Gagnants", item.wins],
              ["Lots retirés", countFormatter.format(lotsUsed)],
              ["Taux de consommation", formatPercent(consumptionRate)],
            ] as const;
            return (
              <div key={item.id} role="row" className={`okado-table-row ${styles.row}`}>
                <div role="rowheader" className={styles.identity}>
                  <div className={styles.identityMain}>
                    <StatusBadge className={styles.statusBadge} tone={item.isActive ? "active" : "muted"}>
                      {item.isActive ? "Actif" : "En pause"}
                    </StatusBadge>
                    <p className={`${styles.title} font-semibold text-graphite`} title={item.title}>{item.title}</p>
                  </div>
                  <div className={styles.identityDetails}>
                    <span className={styles.gameType}>{gameTypeLabel(item.gameType)}</span>
                    {item.subtitle ? <>
                      <span className={styles.detailSeparator} aria-hidden="true">·</span>
                      <p className={styles.subtitle} title={item.subtitle}>{item.subtitle}</p>
                    </> : null}
                  </div>
                </div>
                {metrics.map(([label, value]) => (
                  <div role="cell" key={label} className={`${styles.metric} ${label === "Taux de consommation" ? styles.consumption : ""} ${label === "Lots retirés" ? styles.secondaryMetric : ""}`}>
                    <span className={styles.mobileLabel} aria-hidden={label === "Taux de consommation" ? undefined : true}>
                      {label}
                      {label === "Taux de consommation" ? <ConsumptionRateInfo id={`consumption-help-${item.id}`} /> : null}
                    </span>
                    <span className="tabular-nums font-semibold text-graphite">{value}</span>
                  </div>
                ))}
                <div role="cell" className={styles.actions}>
                  <CampaignActionsMenu
                    campaignId={item.id}
                    campaignTitle={item.title}
                    isActive={item.isActive}
                    hasParticipationsOrGains={item.games > 0 || item.wins > 0}
                    allowAdminDuplicate={allowAdminDuplicate}
                  >
                    <Link href={`/campaigns/${item.id}/edit/guided`} prefetch={false} className="okado-primary-action okado-compact-action px-3">
                      Modifier
                    </Link>
                  </CampaignActionsMenu>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    ) : (
      <EmptyState
        title={hasGames ? "Aucun jeu ne correspond à vos filtres" : "Aucun jeu créé"}
        description={hasGames ? "Modifiez votre recherche ou vos filtres." : "Créez un jeu pour le retrouver ici."}
      />
    )}
  </section>
  );
}
