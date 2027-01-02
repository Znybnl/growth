import "server-only";

import type { AuthenticatedMerchantRequest } from "@/lib/auth";
import { contactsSiteEnabled, isContactsPilot, isContactsRollout } from "@/lib/contacts-pilot-server";
import { readCrmSourceRecoveryLease } from "@/lib/crm-source-recovery-reader.mjs";
import { readCustomerScopeEvidence } from "@/lib/customer-scope-evidence-server";
import { getContactsAccess } from "@/lib/customer-scope-server";
import { resolveLoyaltyContext } from "@/lib/loyalty-scope-server";
import { getSupabaseAdmin } from "@/lib/supabase";

type Coverage = "complete" | "partial" | "unavailable" | "absent";

export type ContactsHomeIndicators = {
  state: Coverage;
  total: number | null;
  standardTotal?: number;
  totalScope?: "game" | "standard" | "all";
  totalStatus?: "updating";
  stockVersion?: string;
  seriesVersion?: string;
  seriesScope?: "game" | "standard" | "all";
  sources: { game: Coverage; manual: Coverage; loyalty: Coverage };
  verifiedAt: string | null;
  timeZone: string | null;
  days: Array<{ date: string; count: number | null }>;
};

export type ContactsHomeStock = Pick<ContactsHomeIndicators, "state" | "total" | "totalStatus" | "totalScope">;
export type ContactsHomeStockRefresh = () => Promise<{ stock: ContactsHomeStock; seriesValid: boolean } | null>;

export function contactsHomeDaysStillValid(previous: ContactsHomeIndicators["days"], current: ContactsHomeIndicators["days"]) {
  const counts = new Map(current.map(day => [day.date, day.count]));
  return previous.every(day => day.count === null || counts.get(day.date) === day.count);
}

type KnownVersions = { stockVersion: string; seriesVersion?: string };
type IndicatorResult = ContactsHomeIndicators & { stockUnchanged?: true; seriesConfirmed?: true };
export type ContactsHomeStockCheck =
  | { kind: "current"; total: number; totalScope: "standard" | "all"; stockVersion?: string; seriesConfirmed: boolean }
  | { kind: "unchanged" | "updating"; seriesConfirmed: boolean }
  | { kind: "closed"; seriesConfirmed: false };

const coverage = new Set(["complete", "partial", "unavailable", "absent"]);
const count = (value: unknown): value is number | null =>
  value === null || (typeof value === "number" && Number.isSafeInteger(value) && value >= 0);
const version = (value: unknown, limit: number): value is string =>
  typeof value === "string" && value.length <= limit && /^[a-z0-9_:/+.-]+$/i.test(value);

function empty(state: "absent" | "unavailable", loyalty: Coverage = state): ContactsHomeIndicators {
  return { state, total: null, sources: { game: state, manual: state, loyalty }, verifiedAt: null, timeZone: null, days: [] };
}

function parse(value: Partial<IndicatorResult> | null, stockOnly: boolean, known?: KnownVersions): IndicatorResult | null {
  if (!value?.state || !coverage.has(value.state) || !value.sources ||
      ![value.sources.game, value.sources.manual, value.sources.loyalty].every(status => coverage.has(status)) ||
      !count(value.total) || typeof value.timeZone !== "string" ||
      !Array.isArray(value.days) || value.days.length !== (stockOnly ? 0 : 30) ||
      !value.days.every(day => day && /^\d{4}-\d{2}-\d{2}$/.test(day.date) && count(day.count))) return null;

  const { state, total, totalStatus, verifiedAt, timeZone, stockVersion, seriesVersion, seriesScope } = value;
  const { game, manual, loyalty } = value.sources;
  const unchanged = value.stockUnchanged === true;
  if (value.standardTotal != null && !count(value.standardTotal)) return null;
  const standardTotal = value.standardTotal ?? undefined;
  const totalScope = value.totalScope ?? (total !== null || unchanged ? "all" : undefined);
  if (totalScope !== undefined && totalScope !== "standard" && totalScope !== "all") return null;
  if (standardTotal !== undefined && (total !== null || unchanged || totalScope !== "standard" || state !== "partial")) return null;
  if (total !== null && totalScope !== "all") return null;
  if (totalStatus != null && (totalStatus !== "updating" || total !== null || standardTotal !== undefined || state === "absent")) return null;
  if (unchanged && (!known || known.stockVersion !== stockVersion || total !== null || standardTotal !== undefined || totalStatus ||
      state !== (totalScope === "standard" ? "partial" : "complete"))) return null;
  const hasStock = total !== null || standardTotal !== undefined || unchanged;
  if (hasStock && (game !== "complete" || manual !== "complete" || (totalScope === "all" && !["complete", "absent"].includes(loyalty)))) return null;
  if (state === "complete" && ((!unchanged && total === null) || value.days.some(day => day.count === null))) return null;
  const hasDays = value.days.some(day => day.count !== null);
  if (seriesScope != null && (!hasDays || (seriesScope !== "standard" && seriesScope !== "all"))) return null;
  const hasNumbers = hasStock || hasDays;
  if (hasNumbers && (state === "absent" || state === "unavailable" || typeof verifiedAt !== "string" || !Number.isFinite(Date.parse(verifiedAt)))) return null;
  if (verifiedAt !== null && (typeof verifiedAt !== "string" || !Number.isFinite(Date.parse(verifiedAt)))) return null;
  return { state, total, ...(totalStatus === "updating" && { totalStatus }), verifiedAt, timeZone, sources: { game, manual, loyalty },
    ...(standardTotal !== undefined && { standardTotal }),
    ...(hasStock && totalScope && { totalScope }),
    ...(hasStock && version(stockVersion, 64) && { stockVersion }),
    ...(hasDays && version(seriesVersion, 160) && { seriesVersion }),
    ...(seriesScope && { seriesScope }),
    ...(unchanged && { stockUnchanged: true as const }),
    ...(known?.seriesVersion && value.seriesConfirmed === true && { seriesConfirmed: true as const }),
    days: value.days.map(({ date, count }) => ({ date, count })) };
}

/** Use in an independent Suspense boundary on the merchant home. */
export async function readContactsHomeIndicators(request: AuthenticatedMerchantRequest, stockOnly = false, expectedScope?: string): Promise<ContactsHomeIndicators> {
  return readAuthorizedIndicators(request, stockOnly, undefined, expectedScope);
}

export async function readContactsHomeForRender(request: AuthenticatedMerchantRequest, scopeId: string) {
  const indicators = await readContactsHomeIndicators(request, false, scopeId);
  return { ...indicators, observedAt: Date.now() };
}

export async function readContactsHomeStockConditionally(request: AuthenticatedMerchantRequest, known: KnownVersions, expectedScope?: string): Promise<ContactsHomeStockCheck> {
  if (!version(known.stockVersion, 64) || (known.seriesVersion !== undefined && !version(known.seriesVersion, 160))) {
    return { kind: "closed", seriesConfirmed: false };
  }
  const { total, standardTotal, totalStatus, stockVersion, stockUnchanged, seriesConfirmed = false } = await readAuthorizedIndicators(request, true, known, expectedScope);
  if (stockUnchanged) return { kind: "unchanged", seriesConfirmed };
  if (total !== null) return { kind: "current", total, totalScope: "all", ...(stockVersion && { stockVersion }), seriesConfirmed };
  if (standardTotal !== undefined) return { kind: "current", total: standardTotal, totalScope: "standard", ...(stockVersion && { stockVersion }), seriesConfirmed };
  if (totalStatus === "updating") return { kind: "updating", seriesConfirmed };
  return { kind: "closed", seriesConfirmed: false };
}

async function readAuthorizedIndicators(request: AuthenticatedMerchantRequest, stockOnly: boolean, known?: KnownVersions, expectedScope?: string): Promise<IndicatorResult> {
  const { activeLocationId: locationId } = request.session;
  if (!contactsSiteEnabled(locationId)) return empty("absent");
  const pilot = isContactsPilot(locationId);
  const includeLoyalty = process.env.OKADO_LOYALTY_ENABLED === "true" &&
    process.env.OKADO_CONTACTS_LOYALTY_SUMMARY_ENABLED === "true";
  const missing = () => empty("unavailable", includeLoyalty ? "unavailable" : "absent");
  if (isContactsRollout(locationId) || process.env.OKADO_CONTACTS_PROJECTED_READ_ENABLED !== "true" ||
      (pilot && process.env.OKADO_CONTACTS_PILOT_HISTORY_ENABLED !== "true")) return missing();

  try {
    const snapshot = readCustomerScopeEvidence(request);
    const access = (await getContactsAccess(request, snapshot))?.contacts_read;
    if (!access || (expectedScope !== undefined && access.scopeId !== expectedScope)) return missing();

    const [lease, loyalty] = await Promise.all([
      readCrmSourceRecoveryLease(),
      includeLoyalty ? resolveLoyaltyContext("loyalty_card_read", request, snapshot) : null,
    ]);
    if (lease ? !(Date.parse(lease.expiresAt) > Date.now()) : !pilot) return missing();

    const { data, error } = await getSupabaseAdmin().rpc("contacts_home_indicators_r10", {
      p_user: access.userId, p_workspace: access.workspaceId, p_location: access.locationId, p_scope: access.scopeId,
      p_loyalty_scope: loyalty && loyalty.scopeId === access.scopeId ? loyalty.scopeId : null,
      p_include_loyalty: includeLoyalty, p_proof: lease,
      ...(stockOnly && { p_stock_only: true }),
      ...(known && { p_known_stock_version: known.stockVersion, p_known_series_version: known.seriesVersion ?? null }),
    }).abortSignal(AbortSignal.timeout(1000));
    if (error || (lease && Date.parse(lease.expiresAt) <= Date.now())) return missing();
    return parse(data, stockOnly, known) ?? missing();
  } catch {
    return missing();
  }
}
