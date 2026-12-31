import type { HistoryEvent } from "@/lib/contacts-history-server";

export const historyFilters = {
  all:"Tous",loyalty:"Fidélité",game:"Jeux",email:"E-mails",contact:"Contact",
} as const;

export type HistoryFilter = keyof typeof historyFilters;

export function readHistoryFilter(value: unknown): HistoryFilter | null {
  if (value === undefined) return "all";
  return typeof value === "string" && Object.hasOwn(historyFilters,value) ? value as HistoryFilter : null;
}
export function contactsHistoryPresentation(events: HistoryEvent[]) {
  return events.map(event => ({
    kind: event.kind, firstName: event.firstName, campaignTitle: event.campaignTitle,
    contactPending: event.contactPending, status: event.status, prizeLabel: event.prizeLabel,
    redeemedAt: event.redeemedAt, createdAt: event.createdAt,
    historicalMarketingChoice: event.historicalMarketingChoice, historicalChoiceAt: event.historicalChoiceAt,
    consentAction: event.consentAction, consentSource: event.consentSource,
  }));
}

export type HistoryDisplayEvent = ReturnType<typeof contactsHistoryPresentation>[number];
