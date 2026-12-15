import type Stripe from "stripe";

// A review blocks a financial write until the invoice can be reconciled.
export class StripeAffiliateBaseReviewError extends Error {
  constructor() { super("Assiette de commission à vérifier."); }
}

export function stripeAffiliateBase(invoice: Pick<Stripe.Invoice, "status" | "amount_paid" | "total" | "total_excluding_tax">): number {
  if (invoice.status !== "paid" || invoice.amount_paid === 0) return 0;
  const { amount_paid: paid, total, total_excluding_tax: net } = invoice;
  // The subtotal can precede invoice-level discounts. The amount paid can include VAT.
  // Credits, partial settlement and inconsistent totals require a human review.
  if (!Number.isSafeInteger(paid) || paid < 0 || !Number.isSafeInteger(total) ||
      !Number.isSafeInteger(net) || net == null || net < 0 || total < net || paid !== total) {
    throw new StripeAffiliateBaseReviewError();
  }
  return net;
}
