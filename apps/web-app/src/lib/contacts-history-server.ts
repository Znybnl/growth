import "server-only";
import { getAuthenticatedSession, type AuthenticatedMerchantRequest } from "@/lib/auth";
import { contactsSiteEnabled, isContactsHistoryPilot, isContactsPilot } from "@/lib/contacts-pilot-server";
import type { CustomerScopeProof } from "@/lib/customer-scope-evidence-server";
import { resolveContactsContext } from "@/lib/customer-scope-server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { createContactsRecoveryRpc, readContactsPilotHistory, type ContactsRecoveryRpcName } from "@/lib/contacts-recovery-rpc";
import { createAppRouterSupabaseServerClient } from "@/lib/supabase-server";
import { getVerifiedTeamMerchantUserId } from "@/lib/team-identity-server";
import { assertMerchantBillingAccess } from "@/lib/billing";
import { resolveLoyaltyContext } from "@/lib/loyalty-scope-server";
import { parseProgramGroups } from "@/lib/contacts-loyalty-card-b2";
import type { ContactsLoyaltyProgram } from "@/lib/contacts-loyalty-summary-server";
import type { HistoryFilter } from "@/lib/contacts-history-filters";

export type HistoryQuery = { q: string; page: number; perPage: number; anchor?: string | null; source?: string; marketing?: string; sort?: string; event?: HistoryFilter };
export type ContactActivityKind = "participation" | "manual" | "consent" | "loyalty_card" | "loyalty_stamp" | "loyalty_reward" | "loyalty_redemption";
export type HistoryRow = { id: string; email: string | null; firstName: string | null; sources: number; sourceTypes: string[]; marketing: "unknown" | "not_allowed" | "opposed" | "allowed"; marketingAt?: string | null; marketingSource?: string | null; phone?: string | null; prizeSources: number; participations: number; firstParticipationAt: string | null; lastParticipationAt: string | null; firstSourceAt: string; lastSourceAt: string; lastActivityKind?: ContactActivityKind | null; crmCreatedAt?: string | null; loyaltyPrograms?: ContactsLoyaltyProgram[][] | null };
export type HistoryEvent = { id: string; kind: "legacy" | "crm" | "consent" | "email" | "game_redemption" | "loyalty_card" | "loyalty_stamp" | "loyalty_reward" | "loyalty_redemption"; source: string; firstName: string | null; email: string | null; createdAt: string; campaignTitle: string | null; contactPending: boolean | null; status: string | null; prizeLabel: string | null; redeemedAt: string | null; historicalMarketingChoice: boolean | null; historicalChoiceAt: string | null; purpose: string | null; consentAction: string | null; noticeVersion: string | null; consentSource: string | null; recordedAt: string | null };
export type HistoryResult = { authorized: boolean; crmIncomplete: boolean; historicalIncomplete: boolean; loyaltyIncomplete?: boolean; loyaltyAvailable?: boolean; total: number; uniqueAddresses: number; sources: number; participations: number; rows: HistoryRow[]; history: HistoryEvent[]; historyTotal: number; partial?: boolean; crmAvailable?: boolean; manualAnchors?: string[]; detailFilters?: boolean; independentOnly?: boolean; standardOnly?: boolean };

/** Experimental private reader for the unified Contacts route. */
type ContactsReadOptions = {
  forExport?: boolean;
  measure?: <T>(stage: "contacts.loyalty-access" | "contacts.rpc", work: () => Promise<T>) => Promise<T>;
  verified?: { request: AuthenticatedMerchantRequest; proof?: CustomerScopeProof; pilotRead: ReturnType<typeof resolveContactsContext> | Awaited<ReturnType<typeof resolveContactsContext>> };
};

export async function readHistoricalContacts(query: HistoryQuery, options: ContactsReadOptions = {}): Promise<HistoryResult | null> {
  if (typeof query.q !== "string" || query.q.length > 100 || (query.anchor != null && (typeof query.anchor !== "string" || query.anchor.length > 200 || /[\u0000-\u001f\u007f]/u.test(query.anchor))) || !Number.isInteger(query.page) || query.page < 1 || query.page > 99999 || !Number.isInteger(query.perPage) || (options.forExport ? query.perPage !== 0 || query.page !== 1 || query.anchor != null : query.perPage < 1 || query.perPage > 100)) return null;
  const source=query.source ?? "all", marketing=query.marketing ?? "all", sort=query.sort ?? "recent";
  if (!['all','game','loyalty','import','manual'].includes(source) || !['all','unknown','not_allowed','opposed','allowed','unreachable'].includes(marketing) || !['recent','first','participations','gains','name'].includes(sort)) return null;
  const loyaltyEnabled=process.env.OKADO_CONTACTS_PROJECTED_READ_ENABLED === "true" &&
    process.env.OKADO_LOYALTY_ENABLED === "true" && process.env.OKADO_CONTACTS_LOYALTY_SUMMARY_ENABLED === "true";
  const session = options.verified?.request.session ?? await getAuthenticatedSession();
  if (options.forExport) {
    if (!session || !["owner","admin"].includes(session.user.role ?? "")) return null;
    try { assertMerchantBillingAccess(session.merchant,"csv_export"); } catch { return null; }
  }
  const workspaceId = session?.workspace?.id, locationId = session?.activeLocationId, userId = session?.user.id;
  const pilot = isContactsPilot(locationId);
  if (!pilot && source === "loyalty" && !loyaltyEnabled) return null;
  if (!workspaceId || !locationId || !userId || !contactsSiteEnabled(locationId)) return null;
  const auth = options.verified ? { error: null, data: { user: options.verified.request.user } }
    : await (await createAppRouterSupabaseServerClient()).auth.getUser();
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
  if (pilot && !crmVerified) return null;
  const measure: NonNullable<ContactsReadOptions["measure"]> = options.measure ?? ((_stage, work) => work());
  if (process.env.OKADO_CRM_UI_ENABLED === "rollout" && !pilot) {
    if (source === "import" || source === "loyalty" || (query.event && query.event !== "all")) return null;
    if (process.env.OKADO_CRM_RECOVERY_READER) return null;
    const { data, error } = await measure("contacts.rpc", async () => getSupabaseAdmin().rpc("contacts_rollout_history_1182", {
      p_user: userId, p_workspace: workspaceId, p_location: locationId,
      p_args: {
        p_query: query.q, p_page: query.page, p_limit: query.perPage, p_anchor: query.anchor ?? null,
        p_crm_verified: crmVerified, p_source: source, p_marketing: marketing, p_sort: sort,
      },
    }));
    if (error || !data?.authorized || data.historicalIncomplete !== false ||
        !Array.isArray(data.rows) || !Array.isArray(data.history)) return null;
    return { ...data, standardOnly: true, partial: data.crmIncomplete === true, crmAvailable: crmVerified && data.crmIncomplete === false };
  }
  if (options.forExport && !pilot) return null;
  const [pilotScope, loyaltyContext] = await Promise.all([
    pilot ? options.verified ? options.verified.pilotRead : resolveContactsContext("contacts_read") : null,
    loyaltyEnabled && crmVerified && source !== "import" ? measure("contacts.loyalty-access", () => resolveLoyaltyContext("loyalty_card_read", options.verified?.request, options.verified?.proof)) : null,
  ]);
  const loyaltyScope=loyaltyContext?.userId===userId && loyaltyContext.locationId===locationId &&
    loyaltyContext.workspaceId===workspaceId ? loyaltyContext.scopeId : null;
  if (!pilot && source==="loyalty" && !loyaltyScope) return null;
  const args = {
    p_user: userId, p_workspace: workspaceId, p_location: locationId,
    p_query: query.q, p_page: query.page, p_limit: query.perPage, p_crm_verified: crmVerified, p_anchor: query.anchor ?? null,
    p_source: source, p_marketing: marketing, p_sort: sort,
  };
  // The projected path is opt-in and its database readiness function is
  // hard-closed until an independently verified production adapter exists.
  // Details and unsupported filters keep their existing reader.
  if (pilot && (!pilotScope || !crmVerified || pilotScope.userId !== userId ||
      pilotScope.workspaceId !== workspaceId || pilotScope.locationId !== locationId)) return null;

  let pilotHistory = false;
  const queryDatabase = pilotScope
    ? async (_name: ContactsRecoveryRpcName, values: Record<string, unknown>) => {
      if (isContactsHistoryPilot(locationId) && source !== "import") {
        const history = await readContactsPilotHistory(query.anchor ? "detail" : "loyalty_projection", pilotScope.scopeId, values);
        if (history) {
          pilotHistory = true;
          return { data: history, error: null };
        }
      }
      if (options.forExport) return { data: null, error: null };
      return getSupabaseAdmin().rpc("contacts_pilot_1098", {
        p_operation: query.anchor ? "detail" : "list", p_scope: pilotScope.scopeId, p_args: values,
      });
    }
    : await createContactsRecoveryRpc();
  const rpc = (name: Parameters<typeof queryDatabase>[0], values: Record<string, unknown>) =>
    measure("contacts.rpc", async () => queryDatabase(name, values));
  let projected:HistoryResult | null = null;
  if (process.env.OKADO_CONTACTS_PROJECTED_READ_ENABLED === "true" && !query.anchor) {
    const baseArgs = {
      p_user:userId,p_workspace:workspaceId,p_location:locationId,p_query:query.q,p_page:query.page,p_limit:query.perPage,
    };
    const candidate = pilotScope || loyaltyScope
      ? await rpc("contacts_projection_b2_list_1091", {
        ...baseArgs,p_source:source,p_marketing:marketing,p_sort:sort,p_loyalty_scope:loyaltyScope,
      })
      : crmVerified && ["all","game","manual"].includes(source) ? await rpc("contacts_projection_b1_list_1091", {
        ...baseArgs,p_source:source,p_marketing:marketing,p_sort:sort,
      })
      : null;
    if (pilot && candidate?.error) throw new Error("Lecture des contacts indisponible.");
    if (!candidate?.error && candidate?.data &&
        (pilot || candidate.data.ready === true || (loyaltyScope && candidate.data.partialAvailable === true))) {
      const result={...candidate.data};
      delete result.ready;
      delete result.partialAvailable;
      projected=result as HistoryResult;
    }
  }
  if (pilot && !projected && !query.anchor) return null;
  if (!pilot && source==="loyalty" && !projected?.loyaltyAvailable) return null;
  const event=query.event ?? "all";
  const detail = process.env.OKADO_CONTACTS_PROJECTED_READ_ENABLED === "true" && query.anchor
    ? await rpc("contacts_history_detail_b2", {
      p_user:userId,p_workspace:workspaceId,p_location:locationId,p_page:query.page,p_limit:query.perPage,
      p_crm_verified:crmVerified,p_anchor:query.anchor,p_event:event,p_loyalty_scope:loyaltyScope,
    }) : null;
  if (pilot && detail?.error) throw new Error("Fiche contact indisponible.");
  if (pilot && !pilotHistory && (query.anchor?.startsWith("legacy:") || event === "game")) return null;
  const indexedDetail=detail && !detail.error;
  if (event!=="all" && !indexedDetail) throw new Error("Filtre d’historique indisponible.");
  let { data, error } = projected ? {data:projected,error:null}
    : indexedDetail ? detail : await rpc("contacts_history_list_1091", args);
  let partial = false;
  if (error && crmVerified) {
    ({ data, error } = await rpc("contacts_history_list_1091", {...args, p_crm_verified:false}));
    partial = !error;
  }
  if (error) throw new Error("Lecture des contacts historiques indisponible.");
  const result = data as HistoryResult | null;
  if (!result?.authorized || typeof result.crmIncomplete !== "boolean" || typeof result.historicalIncomplete !== "boolean" || !Array.isArray(result.rows) || !Array.isArray(result.history) || !Number.isSafeInteger(result.total) || !Number.isSafeInteger(result.uniqueAddresses) || !Number.isSafeInteger(result.sources) || !Number.isSafeInteger(result.participations) || !Number.isSafeInteger(result.historyTotal)) return null;
  const {loyaltyIncomplete:sqlLoyaltyIncomplete,loyaltyAvailable:sqlLoyaltyAvailable,...safeResult}=result;
  const loyaltyAvailable=Boolean((projected || indexedDetail) && loyaltyScope && sqlLoyaltyAvailable===true);
  const invalidCard=!loyaltyAvailable && (result.rows.some(row=>row.sourceTypes.includes("loyalty")) ||
    result.history.some(event=>event.source==="loyalty"));
  const loyaltyIncomplete=sqlLoyaltyIncomplete !== false || invalidCard ||
    (!loyaltyAvailable && process.env.OKADO_LOYALTY_ENABLED === "true");
  const rows=result.rows.map(({loyaltyPrograms,...row})=>({...row,
    sourceTypes:loyaltyAvailable ? row.sourceTypes : row.sourceTypes.filter(value=>value!=="loyalty"),
    ...(loyaltyAvailable && {loyaltyPrograms:parseProgramGroups(loyaltyPrograms)}),
  }));
  const history=loyaltyAvailable ? result.history : result.history.map(event=>({...event,source:event.source==="loyalty"?"unknown":event.source}));
  return {...safeResult, rows, history, ...(loyaltyAvailable && {loyaltyAvailable}),
    partial:(pilot && !options.forExport) || partial || result.crmIncomplete || result.historicalIncomplete || loyaltyIncomplete,
    crmAvailable:!pilot && !partial && !result.crmIncomplete,detailFilters:Boolean(indexedDetail),
    ...(pilot && !pilotHistory && {independentOnly:true})};
}
