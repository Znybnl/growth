import "server-only";

import type { AuthenticatedMerchantRequest } from "@/lib/auth";
import type { ContactsHomeIndicators } from "@/lib/contacts-home-indicators-server";
import { readExplicitMerchantUserId } from "@/lib/customer-scope-evidence-server";
import { canAccessMerchantRole } from "@/lib/merchant-access";
import { getSupabaseAdmin } from "@/lib/supabase";

const unavailable: ContactsHomeIndicators = {
  state: "unavailable", total: null, sources: { game: "unavailable", manual: "unavailable", loyalty: "absent" },
  verifiedAt: null, timeZone: null, days: [],
};

const count = (value: unknown): value is number | null =>
  value === null || (typeof value === "number" && Number.isSafeInteger(value) && value >= 0);

function parseDays(value: unknown): ContactsHomeIndicators["days"] | null {
  if (!Array.isArray(value) || (value.length !== 0 && value.length !== 30)) return null;

  const days: ContactsHomeIndicators["days"] = [];
  let previousDate: number | undefined;
  for (const point of value) {
    if (!point || typeof point.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(point.date) || !count(point.count)) return null;
    const date = new Date(point.date + "T00:00:00.000Z");
    const timestamp = date.getTime();
    if (!Number.isFinite(timestamp) || date.toISOString().slice(0, 10) !== point.date ||
        (previousDate !== undefined && timestamp - previousDate !== 86_400_000)) return null;
    days.push({ date: point.date, count: point.count });
    previousDate = timestamp;
  }
  return days;
}

function parseStandardIndicators(value: unknown): ContactsHomeIndicators | null {
  if (!value || typeof value !== "object") return null;
  const { state, total, scope, timeZone, days: rawDays } = value as Record<string, unknown>;
  if ((state !== "complete" && state !== "partial" && state !== "unavailable") ||
      !count(total) || (scope !== null && scope !== "game" && scope !== "standard") ||
      (timeZone !== null && (typeof timeZone !== "string" || !timeZone))) return null;

  const days = parseDays(rawDays);
  if (!days || (days.length > 0 && !timeZone)) return null;
  const hasDays = days.some(day => day.count !== null);
  if ((scope === null || state === "unavailable") && (total !== null || hasDays)) return null;
  if (state === "complete" && (total === null || days.length !== 30 || days.some(day => day.count === null))) return null;

  return {
    state, total, totalScope: scope ?? undefined, seriesScope: scope ?? undefined,
    sources: { game: scope ? "complete" : "unavailable", manual: scope === "standard" ? "complete" : "absent", loyalty: "absent" },
    verifiedAt: null, timeZone, days,
  };
}

export async function readStandardContactsHomeForRender(request: AuthenticatedMerchantRequest): Promise<ContactsHomeIndicators | null> {
  const { session, user } = request;
  const { activeLocationId: locationId, workspace, user: merchantUser } = session;
  if (process.env.OKADO_CRM_UI_ENABLED !== "rollout" || !locationId || !workspace?.id || !merchantUser.id ||
      !canAccessMerchantRole(merchantUser.role, ["owner", "admin", "manager"])) return null;

  try {
    const linkedId = await readExplicitMerchantUserId(user);
    const crmVerified = linkedId === merchantUser.id;
    const legacyEmail = typeof user.email === "string" && typeof merchantUser.email === "string" &&
      user.email.trim().toLowerCase() === merchantUser.email.trim().toLowerCase();
    if (!crmVerified && (linkedId != null || !legacyEmail)) return null;
    if (process.env.OKADO_CRM_RECOVERY_READER) return unavailable;

    const { data, error } = await getSupabaseAdmin().rpc("contacts_home_standard_indicators_r10", {
      p_user: merchantUser.id, p_workspace: workspace.id, p_location: locationId, p_crm_verified: crmVerified,
    }).abortSignal(AbortSignal.timeout(5000));
    if (error) return unavailable;
    return data === null ? null : parseStandardIndicators(data) ?? unavailable;
  } catch {
    return unavailable;
  }
}
