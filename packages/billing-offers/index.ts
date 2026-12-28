export const billingOffers = {
  FR: { label: "France", currency: "eur", amount: 2000, locale: "fr-FR" },
  CA: { label: "Canada", currency: "cad", amount: 2900, locale: "fr-CA" },
  CH: { label: "Suisse", currency: "chf", amount: 2000, locale: "fr-CH" },
} as const;

export type BillingMarket = keyof typeof billingOffers;

export function isBillingMarket(value: unknown): value is BillingMarket {
  return typeof value === "string" && Object.hasOwn(billingOffers, value);
}

export function formatBillingOffer(market: BillingMarket) {
  const { currency, amount, locale } = billingOffers[market];
  const value = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(amount / 100);
  const unit = { eur: "€", cad: "$ CA", chf: "CHF" }[currency];
  return `${value} ${unit}`;
}
