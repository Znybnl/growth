import type { CampaignSetupInput, CanadianContestSettings, Merchant, Prize, PublicCampaign } from "@/lib/types";

export const canadianContestTimeZones = [
  ["America/Toronto", "Est"],
  ["America/Halifax", "Atlantique"],
  ["America/St_Johns", "Terre-Neuve"],
  ["America/Winnipeg", "Centre"],
  ["America/Regina", "Saskatchewan"],
  ["America/Edmonton", "Rocheuses"],
  ["America/Vancouver", "Pacifique"],
  ["America/Whitehorse", "Yukon"],
] as const;

const canadianTimeZones = new Set([
  ...canadianContestTimeZones.map(([name]) => name),
  "America/Atikokan", "America/Blanc-Sablon", "America/Cambridge_Bay", "America/Coral_Harbour",
  "America/Creston", "America/Dawson", "America/Dawson_Creek", "America/Fort_Nelson",
  "America/Glace_Bay", "America/Goose_Bay", "America/Inuvik", "America/Iqaluit",
  "America/Moncton", "America/Montreal", "America/Nipigon", "America/Pangnirtung",
  "America/Rainy_River", "America/Rankin_Inlet", "America/Resolute",
  "America/Swift_Current", "America/Thunder_Bay", "America/Yellowknife",
]);

export function isCanadianTimeZone(timeZone?: string) {
  if (!timeZone) return false;
  try {
    const canonical = new Intl.DateTimeFormat("en", { timeZone }).resolvedOptions().timeZone;
    return canadianTimeZones.has(timeZone) || canadianTimeZones.has(canonical);
  } catch {
    return false;
  }
}

export function isCanadianGoogleAddress(address?: string) {
  return Boolean(address?.trim().match(
    /(?:^|,\s*)Canada$|\b(?:AB|BC|MB|NB|NL|NS|NT|NU|ON|PE|QC|SK|YT)\s+[A-Z]\d[A-Z]\s?\d[A-Z]\d$/i,
  ));
}

type ContestLocation = Pick<Merchant, "timeZone" | "googlePlaceAddress">;

export function isCanadianEstablishment(location?: ContestLocation | null) {
  return isCanadianTimeZone(location?.timeZone) || isCanadianGoogleAddress(location?.googlePlaceAddress);
}

export function getCanadianContestTimeZone(timeZone: unknown) {
  if (typeof timeZone === "string" && (timeZone === "Europe/Paris" || isCanadianTimeZone(timeZone))) return timeZone;
  return "America/Toronto";
}

export function resolveCanadianContest(
  location: ContestLocation | undefined,
  saved?: CanadianContestSettings | null,
  defaultEmail = "",
): CanadianContestSettings | undefined {
  if (!isCanadianEstablishment(location)) return undefined;
  return {
    ...saved,
    contactEmail: saved?.contactEmail ?? defaultEmail,
    timeZone: getCanadianContestTimeZone(saved?.timeZone ?? location?.timeZone),
  };
}

export function getCanadianPrizeValueCents(
  prize: Pick<CampaignSetupInput["prizes"][number], "estimatedUnitCost" | "estimatedUnitCostKnown" | "canadianRetailValueCents">,
) {
  if (prize.canadianRetailValueCents !== undefined) return prize.canadianRetailValueCents;
  if (prize.estimatedUnitCostKnown === false) return undefined;
  const cents = Math.round(prize.estimatedUnitCost * 100);
  return Number.isSafeInteger(cents) && cents >= 0 ? cents : undefined;
}

export function getCanadianContestPublicationError(
  contest: CanadianContestSettings | null | undefined,
  prizes: Pick<Prize, "label" | "canadianRetailValueCents">[],
) {
  if (!contest) return undefined;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contest.contactEmail)) {
    return "Renseignez le courriel public de l’établissement pour le règlement canadien.";
  }
  const missing = prizes.find(({ canadianRetailValueCents }) =>
    canadianRetailValueCents == null ||
    !Number.isSafeInteger(canadianRetailValueCents) || canadianRetailValueCents < 0);
  return missing
    ? `Renseignez la valeur marchande en dollars canadiens du lot « ${missing.label} ».`
    : undefined;
}

export function toPublicCanadianContest(
  contest: CanadianContestSettings | null | undefined,
  organizer: ContestLocation & Pick<Merchant, "city">,
  publishedAt?: string,
): PublicCampaign["canadianContest"] {
  const settings = resolveCanadianContest(organizer, contest);
  return settings ? { ...settings, publishedAt: settings.publishedAt ?? publishedAt, city: organizer.city } : undefined;
}
