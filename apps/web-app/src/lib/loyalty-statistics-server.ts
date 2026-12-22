import "server-only";
import { resolveLoyaltyContext } from "@/lib/loyalty-scope-server";
import { getSupabaseAdmin } from "@/lib/supabase";

export type LoyaltyStatistics = {
  stamps: number; activeClients: number; newClients: number;
  completedCycles: number | null; ongoingCycles: number | null; awardedRewards: number | null;
  stampsPerActiveClient: number | null; multipleActionClients: number;
  restartedCycleClients: number | null; recurrentClientShare: number | null;
};
export type LoyaltyStatisticsFilter = { start: string; end: string; programId: string | null; locationIds: string[] | null };
export type LoyaltyDashboard = {
  totals: LoyaltyStatistics; timeZone: string; from: string; until: string; bucketDays: number;
  series: { date: string; stamps: number; clients: number; rewards: number | null }[];
  sites: { id: string; name: string; stamps: number; clients: number }[];
  locations: { id: string; name: string }[];
  programs: { id: string; active: boolean }[];
};
export type LoyaltyDashboardFilter = { period: "today" | "7d" | "30d" | "month" | "custom"; from: string | null; until: string | null; program: string | null; site: string | null };

/** No selectors for workspace, scope, user or active location come from the caller. */
export async function readLoyaltyStatistics(filter: LoyaltyStatisticsFilter): Promise<LoyaltyStatistics | null> {
  const context = await resolveLoyaltyContext("statistics_aggregate_read");
  if (!context) return null;
  const { data, error } = await getSupabaseAdmin().rpc("loyalty_statistics_1063", {
    p_user: context.userId, p_workspace: context.workspaceId, p_location: context.locationId, p_scope: context.scopeId,
    p_start: filter.start, p_end: filter.end, p_program: filter.programId, p_sites: filter.locationIds,
  });
  if (error) throw new Error("Lecture des statistiques de fidélité indisponible.");
  return data as LoyaltyStatistics | null;
}

export async function readLoyaltyDashboard(filter: LoyaltyDashboardFilter): Promise<LoyaltyDashboard | null> {
  const context = await resolveLoyaltyContext("statistics_aggregate_read");
  if (!context) return null;
  const { data, error } = await getSupabaseAdmin().rpc("loyalty_dashboard_1063", {
    p_user: context.userId, p_workspace: context.workspaceId, p_location: context.locationId, p_scope: context.scopeId,
    p_from: filter.from, p_until: filter.until, p_program: filter.program, p_site: filter.site, p_period: filter.period,
  });
  if (error) throw new Error("Lecture du tableau de bord indisponible.");
  return data as LoyaltyDashboard | null;
}
