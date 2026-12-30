import "server-only";
import { getAuthenticatedSession } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { createAppRouterSupabaseServerClient } from "@/lib/supabase-server";
import { getVerifiedTeamMerchantUserId } from "@/lib/team-identity-server";
import { assertMerchantBillingAccess } from "@/lib/billing";

export type HistoryQuery = { q: string; page: number; perPage: number; anchor?: string | null; source?: string; marketing?: string; sort?: string };
export type HistoryRow = { id: string; email: string | null; firstName: string | null; sources: number; sourceTypes: string[]; marketing: "unknown" | "not_allowed" | "opposed"; prizeSources: number; participations: number; firstParticipationAt: string | null; lastParticipationAt: string | null; firstSourceAt: string; lastSourceAt: string };
export type HistoryEvent = { id: string; kind: "legacy" | "crm" | "consent" | "email" | "loyalty_stamp" | "loyalty_reward" | "loyalty_redemption"; source: string; firstName: string | null; email: string | null; createdAt: string; campaignTitle: string | null; contactPending: boolean | null; status: string | null; prizeLabel: string | null; redeemedAt: string | null; historicalMarketingChoice: boolean | null; historicalChoiceAt: string | null; purpose: string | null; consentAction: string | null; noticeVersion: string | null; consentSource: string | null; recordedAt: string | null };
export type HistoryResult = { authorized: boolean; crmIncomplete: boolean; historicalIncomplete: boolean; loyaltyIncomplete?: boolean; total: number; uniqueAddresses: number; sources: number; participations: number; rows: HistoryRow[]; history: HistoryEvent[]; historyTotal: number; partial?: boolean; crmAvailable?: boolean };

/** Experimental private reader for the unified Contacts route. */
export async function readHistoricalContacts(query: HistoryQuery, options: {forExport?:boolean} = {}): Promise<HistoryResult | null> {
  if (process.env.OKADO_CRM_UI_ENABLED !== "true") return null;
  if (typeof query.q !== "string" || query.q.length > 100 || (query.anchor != null && (typeof query.anchor !== "string" || query.anchor.length > 200 || /[\u0000-\u001f\u007f]/u.test(query.anchor))) || !Number.isInteger(query.page) || query.page < 1 || query.page > 99999 || !Number.isInteger(query.perPage) || query.perPage < 1 || query.perPage > (options.forExport ? 1001 : 100)) return null;
  const source=query.source ?? "all", marketing=query.marketing ?? "all", sort=query.sort ?? "recent";
  if (!['all','game','loyalty','import','manual'].includes(source) || !['all','unknown','not_allowed','opposed','allowed','unreachable'].includes(marketing) || !['recent','first','participations','gains','name'].includes(sort)) return null;
  // A direct loyalty filter would disclose which CRM rows carry that origin
  // before the reader has established per-card authorization.
  if (source === 'loyalty') return null;
  const session = await getAuthenticatedSession();
  if (options.forExport) {
    if (!session || !["owner","admin"].includes(session.user.role ?? "")) return null;
    try { assertMerchantBillingAccess(session.merchant,"csv_export"); } catch { return null; }
  }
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
  const args = {
    p_user: userId, p_workspace: workspaceId, p_location: locationId,
    p_query: query.q, p_page: query.page, p_limit: query.perPage, p_crm_verified: crmVerified, p_anchor: query.anchor ?? null,
    p_source: source, p_marketing: marketing, p_sort: sort,
  };
  // The projected path is opt-in and its database readiness function is
  // hard-closed until an independently verified production adapter exists.
  // Details, exports and unsupported filters keep their existing reader.
  let projected:HistoryResult | null = null;
  if (process.env.OKADO_CONTACTS_PROJECTED_READ_ENABLED === "true" && !options.forExport && !query.anchor) {
    const baseArgs = {
      p_user:userId,p_workspace:workspaceId,p_location:locationId,p_query:query.q,p_page:query.page,p_limit:query.perPage,
    };
    const canUseB1 = crmVerified && ["all","game","manual"].includes(source);
    const candidate = canUseB1
      ? await getSupabaseAdmin().rpc("contacts_projection_b1_list_1091", {
        ...baseArgs,p_source:source,p_marketing:marketing,p_sort:sort,
      })
      : null;
    if (!candidate?.error && candidate?.data?.ready === true) {
      const result={...candidate.data};delete result.ready;
      projected=result as HistoryResult;
    }
  }
  let { data, error } = projected ? {data:projected,error:null} : await getSupabaseAdmin().rpc("contacts_history_list_1091", args);
  let partial = false;
  if (error && crmVerified) {
    ({ data, error } = await getSupabaseAdmin().rpc("contacts_history_list_1091", {...args, p_crm_verified:false}));
    partial = !error;
  }
  if (error) throw new Error("Lecture des contacts historiques indisponible.");
  const result = data as HistoryResult | null;
  if (!result?.authorized || typeof result.crmIncomplete !== "boolean" || typeof result.historicalIncomplete !== "boolean" || !Array.isArray(result.rows) || !Array.isArray(result.history) || !Number.isSafeInteger(result.total) || !Number.isSafeInteger(result.uniqueAddresses) || !Number.isSafeInteger(result.sources) || !Number.isSafeInteger(result.participations) || !Number.isSafeInteger(result.historyTotal)) return null;
  // The reader does not yet cover card-only holders or prove loyalty rights.
  // Never present a consolidated result as complete while loyalty is enabled,
  // and do not send a loyalty origin to the browser without such proof.
  const {loyaltyIncomplete:sqlLoyaltyIncomplete,...safeResult}=result;
  const loyaltyIncomplete=process.env.OKADO_LOYALTY_ENABLED === "true" || sqlLoyaltyIncomplete !== false ||
    result.rows.some(row=>row.sourceTypes.includes("loyalty")) || result.history.some(event=>event.source==="loyalty");
  const rows=result.rows.map(row=>({...row,sourceTypes:row.sourceTypes.filter(value=>value!=="loyalty")}));
  const history=result.history.map(event=>({...event,source:event.source==="loyalty"?"unknown":event.source}));
  return {...safeResult, rows, history, partial:partial || result.crmIncomplete || result.historicalIncomplete || loyaltyIncomplete,
    crmAvailable:!partial && !result.crmIncomplete};
}
