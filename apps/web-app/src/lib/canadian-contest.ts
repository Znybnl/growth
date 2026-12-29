import type { CanadianContestSettings, Merchant, Prize, PublicCampaign } from "@/lib/types";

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

export function getCanadianContestTimeZone(timeZone: unknown) {
  return canadianContestTimeZones.find(([name]) => name === timeZone)?.[0] ?? "America/Toronto";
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
  organizer: Pick<Merchant, "city" | "timeZone">,
): PublicCampaign["canadianContest"] {
  if (!contest) return undefined;
  return {
    contactEmail: contest.contactEmail,
    publishedAt: contest.publishedAt,
    city: organizer.city,
    timeZone: getCanadianContestTimeZone(contest.timeZone ?? organizer.timeZone),
  };
}
