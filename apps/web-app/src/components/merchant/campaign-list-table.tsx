import Link from "next/link";

import { CampaignActionsMenu } from "@/components/merchant/campaign-actions-menu";
import { ConsumptionRateInfo } from "@/components/merchant/consumption-rate-info";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/workspace";
import { calculateCampaignConsumptionMetrics } from "@/lib/dashboard-metrics";
import { formatPercent, gameTypeLabel } from "@/lib/format";
import type { CampaignListItem } from "@/lib/types";
import styles from "./campaign-list.module.css";

const countFormatter = new Intl.NumberFormat("fr-FR");

export function CampaignListTable({ campaigns, hasGames, allowAdminDuplicate = false }: {
  campaigns: CampaignListItem[];
  hasGames: boolean;
  allowAdminDuplicate?: boolean;
}) {
  if (!campaigns.length) return (
    <EmptyState
      className="border-t border-fog"
      title={hasGames ? "Aucun jeu ne correspond à vos filtres" : "Aucun jeu créé"}
      description={hasGames ? "Modifiez votre recherche ou vos filtres." : "Créez un jeu pour le retrouver ici."}
    />
  );

  return (
    <div role="table" aria-label="Jeux et indicateurs">
      <div role="rowgroup" className={styles.header}>
        <div role="row" className={styles.row}>
          <span role="columnheader">Jeu</span>
          <span role="columnheader">Statut</span>
          <span role="columnheader" className={styles.metric}>Participations</span>
          <span role="columnheader" className={styles.metric}>Gagnants</span>
          <span role="columnheader" className={styles.metric}>Lots retirés</span>
          <span role="columnheader" className={styles.metric}>
            Taux de consommation <ConsumptionRateInfo id="campaign-consumption-help" />
          </span>
          <span role="columnheader">Actions</span>
        </div>
      </div>
      <div role="rowgroup" className={styles.body}>
        {campaigns.map((item) => {
          const { lotsUsed, consumptionRate } = calculateCampaignConsumptionMetrics(item.wins, item.redeemed);
          const metrics = [
            ["Participations", countFormatter.format(item.games)],
            ["Gagnants", countFormatter.format(item.wins)],
            ["Lots retirés", countFormatter.format(lotsUsed)],
            ["Taux", formatPercent(consumptionRate)],
          ] as const;
          return (
            <div key={item.id} role="row" className={styles.row}>
              <div role="rowheader" className={styles.identity}>
                <p className={styles.title} title={item.title}>{item.title}</p>
                <div className={styles.identityDetails}>
                  <span>{gameTypeLabel(item.gameType)}</span>
                  {item.subtitle && <>
                    <span className={styles.detailSeparator} aria-hidden="true">·</span>
                    <p className={styles.subtitle} title={item.subtitle}>{item.subtitle}</p>
                  </>}
                </div>
              </div>
              <div role="cell" className={styles.status}>
                <StatusBadge tone={item.isActive ? "active" : "muted"}>
                  {item.isActive ? "Actif" : "En pause"}
                </StatusBadge>
              </div>
              {metrics.map(([label, value]) => (
                <div role="cell" key={label} className={styles.metric}>
                  <span className={styles.mobileLabel} aria-hidden="true">{label}</span>
                  <span className="font-semibold tabular-nums text-graphite">{value}</span>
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
                  <Link href={`/campaigns/${item.id}/edit/guided`} prefetch={false}
                    className="okado-secondary-action okado-compact-action px-3 text-xs">
                    Modifier
                  </Link>
                </CampaignActionsMenu>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
