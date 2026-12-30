export const historyFilters = {
  all:"Tous",loyalty:"Fidélité",game:"Jeux",email:"E-mails",contact:"Contact",
} as const;

export type HistoryFilter = keyof typeof historyFilters;

export function readHistoryFilter(value: unknown): HistoryFilter | null {
  if (value === undefined) return "all";
  return typeof value === "string" && Object.hasOwn(historyFilters,value) ? value as HistoryFilter : null;
}
