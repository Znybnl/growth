import "server-only";
import { resolveLoyaltyContext } from "@/lib/loyalty-scope-server";
import { getSupabaseAdmin } from "@/lib/supabase";

export type LoyaltyStatistics = {
  stamps: number; activeClients: number; newClients: number;
  completedCycles: number | null; ongoingCycles: number | null; awardedRewards: number | null;
  stampsPerActiveClient: number | null; multipleActionClients: number;
  restartedCycleClients: number | null; recurrentClientShare: number | null;
  usedRewards: number; availableRewards: number | null; rewardUsageRate: number | null;
};
export type LoyaltyStatisticsFilter = { start: string; end: string; programId: string | null; locationIds: string[] | null };
export type LoyaltyDashboard = {
  totals: LoyaltyStatistics; timeZone: string; from: string; until: string; bucketDays: number;
  series: { date: string; stamps: number; clients: number; rewards: number | null; usedRewards: number }[];
  sites: { id: string; name: string; stamps: number; clients: number; usedRewards: number }[];
  locations: { id: string; name: string }[];
  programs: { id: string; active: boolean; reward: string }[];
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
  const db = getSupabaseAdmin();
  const [{ data, error }, programNames] = await Promise.all([
    db.rpc("loyalty_dashboard_1063", {
      p_user: context.userId, p_workspace: context.workspaceId, p_location: context.locationId, p_scope: context.scopeId,
      p_from: filter.from, p_until: filter.until, p_program: filter.program, p_site: filter.site, p_period: filter.period,
    }),
    db.from("loyalty_programs_1051").select("id,reward:reward_terms->>reward")
      .eq("workspace_id", context.workspaceId).eq("scope_id", context.scopeId),
  ]);
  if (error) throw new Error("Lecture du tableau de bord indisponible.");
  if (data === null) return null;
  if (programNames.error || !Array.isArray(data?.programs) || typeof data?.totals?.usedRewards !== "number" ||
      !(data.totals.availableRewards === null || typeof data.totals.availableRewards === "number") ||
      !(data.totals.rewardUsageRate === null || typeof data.totals.rewardUsageRate === "number") ||
      !Array.isArray(data.series) || data.series.some((row: { usedRewards?: unknown }) => typeof row.usedRewards !== "number") ||
      !Array.isArray(data.sites) || data.sites.some((row: { usedRewards?: unknown }) => typeof row.usedRewards !== "number")) {
    throw new Error("Lecture du tableau de bord indisponible.");
  }
  const namesById = new Map(programNames.data?.map(({ id, reward }) => [id, reward]));
  // Only return programs authorized by the statistics RPC. Keep existing ids and order.
  const programs = (data.programs as Omit<LoyaltyDashboard["programs"][number], "reward">[]).map(({ id, active }) => ({
    id, active, reward: namesById.get(id) || "Récompense non renseignée",
  }));
  return { ...data, programs } as LoyaltyDashboard;
}
