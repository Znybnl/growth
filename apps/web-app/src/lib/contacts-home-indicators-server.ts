import "server-only";

import type { AuthenticatedMerchantRequest } from "@/lib/auth";
import { contactsSiteEnabled, isContactsPilot } from "@/lib/contacts-pilot-server";
import { readCrmSourceRecoveryLease } from "@/lib/crm-source-recovery-reader.mjs";
import { readCustomerScopeEvidence } from "@/lib/customer-scope-evidence-server";
import { getContactsAccess } from "@/lib/customer-scope-server";
import { resolveLoyaltyContext } from "@/lib/loyalty-scope-server";
import { getSupabaseAdmin } from "@/lib/supabase";

type Coverage = "complete" | "partial" | "unavailable" | "absent";

export type ContactsHomeIndicators = {
  state: Coverage;
  total: number | null;
  totalStatus?: "updating";
  sources: { game: Coverage; manual: Coverage; loyalty: Coverage };
  verifiedAt: string | null;
  timeZone: string | null;
  days: Array<{ date: string; count: number | null }>;
};

export type ContactsHomeStock = Pick<ContactsHomeIndicators, "state" | "total" | "totalStatus">;
export type ContactsHomeStockRefresh = () => Promise<{ stock: ContactsHomeStock; seriesValid: boolean } | null>;

export function contactsHomeDaysStillValid(previous: ContactsHomeIndicators["days"], current: ContactsHomeIndicators["days"]) {
  const counts = new Map(current.map(day => [day.date, day.count]));
  return previous.every(day => day.count === null || counts.get(day.date) === day.count);
}

const coverage = new Set(["complete", "partial", "unavailable", "absent"]);
const count = (value: unknown): value is number | null =>
  value === null || (typeof value === "number" && Number.isSafeInteger(value) && value >= 0);

function empty(state: "absent" | "unavailable", loyalty: Coverage = state): ContactsHomeIndicators {
  return { state, total: null, sources: { game: state, manual: state, loyalty }, verifiedAt: null, timeZone: null, days: [] };
}

function parse(value: Partial<ContactsHomeIndicators> | null, stockOnly: boolean): ContactsHomeIndicators | null {
  if (!value?.state || !coverage.has(value.state) || !value.sources ||
      ![value.sources.game, value.sources.manual, value.sources.loyalty].every(status => coverage.has(status)) ||
      !count(value.total) || typeof value.timeZone !== "string" ||
      !Array.isArray(value.days) || value.days.length !== (stockOnly ? 0 : 30) ||
      !value.days.every(day => day && /^\d{4}-\d{2}-\d{2}$/.test(day.date) && count(day.count))) return null;

  const { state, total, totalStatus, verifiedAt, timeZone } = value;
  const { game, manual, loyalty } = value.sources;
  if (totalStatus != null && (totalStatus !== "updating" || total !== null || state === "absent")) return null;
  if (total !== null && (game !== "complete" || manual !== "complete" || !["complete", "absent"].includes(loyalty))) return null;
  if (state === "complete" && (total === null || value.days.some(day => day.count === null))) return null;
  const hasNumbers = total !== null || value.days.some(day => day.count !== null);
  if (hasNumbers && (state === "absent" || state === "unavailable" || typeof verifiedAt !== "string" || !Number.isFinite(Date.parse(verifiedAt)))) return null;
  if (verifiedAt !== null && (typeof verifiedAt !== "string" || !Number.isFinite(Date.parse(verifiedAt)))) return null;
  return { state, total, ...(totalStatus === "updating" && { totalStatus }), verifiedAt, timeZone, sources: { game, manual, loyalty },
    days: value.days.map(({ date, count }) => ({ date, count })) };
}

/** Use in an independent Suspense boundary on the merchant home. */
export async function readContactsHomeIndicators(request: AuthenticatedMerchantRequest, stockOnly = false, expectedScope?: string): Promise<ContactsHomeIndicators> {
  const { session } = request;
  if (!contactsSiteEnabled(session.activeLocationId)) return empty("absent");
  const pilot = isContactsPilot();
  const includeLoyalty = process.env.OKADO_LOYALTY_ENABLED === "true" &&
    process.env.OKADO_CONTACTS_LOYALTY_SUMMARY_ENABLED === "true";
  const missing = () => empty("unavailable", includeLoyalty ? "unavailable" : "absent");
  if (process.env.OKADO_CONTACTS_PROJECTED_READ_ENABLED !== "true" ||
      (pilot && process.env.OKADO_CONTACTS_PILOT_HISTORY_ENABLED !== "true")) return missing();

  try {
    const snapshot = readCustomerScopeEvidence(request);
    const access = (await getContactsAccess(request, snapshot))?.contacts_read;
    if (!access || (expectedScope !== undefined && expectedScope !== access.scopeId)) return missing();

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
    }).abortSignal(AbortSignal.timeout(1000));
    if (error || (lease && Date.parse(lease.expiresAt) <= Date.now())) return missing();
    return parse(data, stockOnly) ?? missing();
  } catch {
    return missing();
  }
}
