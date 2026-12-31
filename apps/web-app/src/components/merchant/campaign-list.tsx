import type { CampaignListItem } from "@/lib/types";
import { SectionCard } from "@/components/ui/workspace";
import { CampaignListFilters } from "./campaign-list-filters";
import { CampaignListHeader } from "./campaign-list-header";
import { CAMPAIGN_LIST_PAGE_SIZE, CampaignListPagination } from "./campaign-list-pagination";
import { CampaignListTable } from "./campaign-list-table";
import styles from "./campaign-list.module.css";

type CampaignListParams = { q?: string; status?: string; type?: string; page?: string };

export function CampaignList({ campaigns, params, action = "/campaigns", allowAdminDuplicate }: {
  campaigns: CampaignListItem[];
  params: CampaignListParams;
  action?: string;
  allowAdminDuplicate?: boolean;
}) {
  const query = typeof params.q === "string" ? params.q.trim() : "";
  const search = query.toLowerCase();
  const status = params.status === "active" || params.status === "paused" ? params.status : "all";
  const gameType = params.type === "wheel" || params.type === "scratch" ? params.type : "";
  const matching = campaigns.filter(item =>
    (!gameType || item.gameType === gameType) &&
    (!search || `${item.title} ${item.subtitle}`.toLowerCase().includes(search))
  );
  const active = matching.filter(item => item.isActive).length;
  const counts = { all: matching.length, active, paused: matching.length - active };
  const filtered = status === "all" ? matching : matching.filter(item => item.isActive === (status === "active"));
  const pageCount = Math.max(1, Math.ceil(filtered.length / CAMPAIGN_LIST_PAGE_SIZE));
  const requestedPage = Number.parseInt(params.page ?? "1", 10);
  const page = Number.isFinite(requestedPage) ? Math.min(Math.max(1, requestedPage), pageCount) : 1;
  const offset = (page - 1) * CAMPAIGN_LIST_PAGE_SIZE;
  const filters = { action, query, status, gameType } as const;

  return (
    <div className={styles.page}>
      <CampaignListHeader />
      <SectionCard className={styles.section} aria-label="Liste des jeux">
        <CampaignListFilters {...filters} counts={counts} />
        <CampaignListTable
          campaigns={filtered.slice(offset, offset + CAMPAIGN_LIST_PAGE_SIZE)}
          hasGames={campaigns.length > 0}
          allowAdminDuplicate={allowAdminDuplicate}
        />
        <CampaignListPagination {...filters} page={page} total={filtered.length} />
      </SectionCard>
    </div>
  );
}
