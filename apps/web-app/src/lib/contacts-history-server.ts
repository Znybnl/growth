import "server-only";
import { getAuthenticatedSession } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { createAppRouterSupabaseServerClient } from "@/lib/supabase-server";
import { getVerifiedTeamMerchantUserId } from "@/lib/team-identity-server";

type HistoryQuery = { q: string; page: number; perPage: number };
type HistoryRow = { id: string; email: string | null; firstName: string | null; sources: number; sourceTypes: string[]; prizeSources: number; firstSourceAt: string; lastSourceAt: string };
type HistoryResult = { authorized: boolean; total: number; sources: number; rows: HistoryRow[] };

/** Experimental private reader; no route calls it until the unified contract is complete. */
export async function readHistoricalContacts(query: HistoryQuery): Promise<HistoryResult | null> {
  if (process.env.OKADO_CRM_UI_ENABLED !== "true") return null;
  if (typeof query.q !== "string" || query.q.length > 100 || !Number.isInteger(query.page) || query.page < 1 || query.page > 99999 || !Number.isInteger(query.perPage) || query.perPage < 1 || query.perPage > 100) return null;
  const session = await getAuthenticatedSession();
  const workspaceId = session?.workspace?.id, locationId = session?.activeLocationId, userId = session?.user.id;
  if (!workspaceId || !locationId || !userId) return null;
  const auth = await (await createAppRouterSupabaseServerClient()).auth.getUser();
  if (auth.error || !auth.data.user) return null;
  const linkedId = auth.data.user.app_metadata?.merchant_user_id ??
    (process.env.OKADO_TEAMS_ENABLED === "true" ? await getVerifiedTeamMerchantUserId(auth.data.user) : null);
  const crmVerified = linkedId === userId;
  // The existing 1.0 session resolver can find an account by the verified
  // Auth user's email when no explicit link exists. Keep that legacy read
  // available, but never extend this fallback to CRM or loyalty data.
  const legacyEmail = typeof auth.data.user.email === "string" && typeof session?.user.email === "string" &&
    auth.data.user.email.trim().toLowerCase() === session.user.email.trim().toLowerCase();
  if (!crmVerified && (linkedId != null || !legacyEmail)) return null;
  const { data, error } = await getSupabaseAdmin().rpc("contacts_history_list_1091", {
    p_user: userId, p_workspace: workspaceId, p_location: locationId,
    p_query: query.q, p_page: query.page, p_limit: query.perPage, p_crm_verified: crmVerified,
  });
  if (error) throw new Error("Lecture des contacts historiques indisponible.");
  const result = data as HistoryResult | null;
  if (!result?.authorized || !Array.isArray(result.rows) || !Number.isSafeInteger(result.total) || !Number.isSafeInteger(result.sources)) return null;
  return result;
}
