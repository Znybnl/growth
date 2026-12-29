import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase";
import { resolveLoyaltyContext } from "@/lib/loyalty-scope-server";
import type { LoyaltyProgramInput } from "@/lib/loyalty-program";
import type { LoyaltyLocation } from "@/components/merchant/loyalty-program-form";

export type LoyaltyOverview = { locations: LoyaltyLocation[]; programs: Array<LoyaltyProgramInput & { id: string; active: boolean }> };

export async function loyaltyOverview(): Promise<{ overview: LoyaltyOverview; context: NonNullable<Awaited<ReturnType<typeof resolveLoyaltyContext>>> } | null> {
  const context = await resolveLoyaltyContext();
  if (!context) return null;
  const { data, error } = await getSupabaseAdmin().rpc("loyalty_overview_1054", {
    p_user: context.userId, p_workspace: context.workspaceId, p_location: context.locationId, p_scope: context.scopeId,
  });
  if (error) throw new Error("Lecture du programme indisponible.");
  return data ? { overview: data as LoyaltyOverview, context } : null;
}

export async function saveLoyaltyProgram(input: LoyaltyProgramInput, programId: string | null): Promise<string | null> {
  const context = await resolveLoyaltyContext();
  if (!context) return null;
  const { data, error } = await getSupabaseAdmin().rpc("loyalty_save_1054", {
    p_user: context.userId, p_workspace: context.workspaceId, p_location: context.locationId, p_scope: context.scopeId,
    p_program: programId, p_threshold: input.threshold, p_reward: input.reward, p_conditions: input.conditions, p_sites: input.locationIds,
  });
  if (error) throw new Error("Enregistrement du programme indisponible.");
  return typeof data === "string" ? data : null;
}

export async function transitionLoyaltyProgram(programId: string, activate: boolean): Promise<string | null> {
  const context = await resolveLoyaltyContext();
  if (!context) return null;
  const { data, error } = await getSupabaseAdmin().rpc("loyalty_program_transition_1066", {
    p_user: context.userId, p_workspace: context.workspaceId, p_location: context.locationId,
    p_scope: context.scopeId, p_program: programId, p_activate: activate,
  });
  if (error) throw new Error("Modification indisponible.");
  return typeof data === "string" ? data : null;
}
