import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase";

/** Input must be the user returned by a verified Supabase Auth getUser call. */
export async function getVerifiedTeamMerchantUserId(user: { id: string; app_metadata?: Record<string, unknown> }): Promise<string | null> {
  const linked = user.app_metadata?.merchant_user_id;
  if (typeof linked === "string" && linked.length > 0) return linked;
  if (process.env.OKADO_TEAMS_ENABLED !== "true" || !user.id) return null;
  const { data, error } = await getSupabaseAdmin().from("merchant_team_auth_links")
    .select("merchant_user_id").eq("auth_user_id", user.id).maybeSingle<{ merchant_user_id: string }>();
  if (error) throw new Error("Identity unavailable");
  return typeof data?.merchant_user_id === "string" && data.merchant_user_id ? data.merchant_user_id : null;
}
