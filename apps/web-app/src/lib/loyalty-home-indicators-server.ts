import "server-only";
import type { MerchantScopeContext } from "@/lib/customer-scope-evidence-server";
import { getSupabaseAdmin } from "@/lib/supabase";

export type LoyaltyHomeIndicators =
  | { state: "no_program" | "unavailable" }
  | { state: "ready"; cards: number; stamps: number; rewards: number; shared: boolean;
      days: { date: string; cards: number; stamps: number }[] };

const count = (value: unknown) => Number.isSafeInteger(value) && Number(value) >= 0;

export async function readLoyaltyHomeIndicators(context: MerchantScopeContext): Promise<LoyaltyHomeIndicators> {
  try {
    const { data, error } = await getSupabaseAdmin().rpc("loyalty_home_indicators_r10", {
      p_user: context.userId, p_workspace: context.workspaceId, p_location: context.locationId, p_scope: context.scopeId,
    }).abortSignal(AbortSignal.timeout(1500));
    if (error || !data) return { state: "unavailable" };
    if (data.state === "no_program") return { state: "no_program" };
    if (data.state !== "ready" || !count(data.cards) || !count(data.stamps) || !count(data.rewards) ||
        typeof data.shared !== "boolean" || !Array.isArray(data.days) || data.days.length !== 30 ||
        !data.days.every((day: { date: string; cards: unknown; stamps: unknown }) =>
          /^\d{4}-\d{2}-\d{2}$/.test(day.date) && count(day.cards) && count(day.stamps))) return { state: "unavailable" };
    return data;
  } catch { return { state: "unavailable" }; }
}
