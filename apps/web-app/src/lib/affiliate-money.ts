export type AffiliateCurrencyAmounts = {currency: string; pending: number; payable: number; paid: number; total: number};
type Commission = {currency: string; status: string; commission_amount_cents: number};

export function affiliateAmounts(rows: Commission[]): AffiliateCurrencyAmounts[] {
  const amounts = new Map<string, AffiliateCurrencyAmounts>();
  for (const row of rows) {
    const currency = row.currency.toLowerCase();
    const value = amounts.get(currency) ?? {currency,pending:0,payable:0,paid:0,total:0};
    if (row.status !== "void") value.total += row.commission_amount_cents;
    if (row.status === "pending") value.pending += row.commission_amount_cents;
    if (row.status === "payable") value.payable += row.commission_amount_cents;
    if (row.status === "paid") value.paid += row.commission_amount_cents;
    amounts.set(currency,value);
  }
  return [...amounts.values()].sort((a,b)=>a.currency.localeCompare(b.currency));
}

export function formatAffiliateMoney(amount: number, currency = "eur") {
  const code = currency.toUpperCase();
  // Stripe uses two decimal API amounts for ISK and UGX.
  const digits = ["ISK","UGX"].includes(code) ? 2 :
    new Intl.NumberFormat("fr-FR",{style:"currency",currency:code}).resolvedOptions().maximumFractionDigits ?? 2;
  return new Intl.NumberFormat("fr-FR",{style:"currency",currency:code}).format(amount / 10 ** digits);
}

export function formatAffiliateAmounts(amounts: AffiliateCurrencyAmounts[] | undefined,
  field: "pending" | "payable" | "paid" | "total" | "outstanding", fallback: number) {
  if (!amounts?.length) return formatAffiliateMoney(fallback);
  const value = (a: AffiliateCurrencyAmounts) => field === "outstanding" ? a.pending + a.payable : a[field];
  return amounts.filter(a=>value(a) !== 0).map(a=>formatAffiliateMoney(value(a),a.currency)).join(" · ") || "—";
}
