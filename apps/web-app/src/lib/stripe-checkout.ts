import type Stripe from "stripe";
import { billingOffers } from "@okado/billing-offers";

export function stripeCheckoutTaxOptions(enabled: boolean): Pick<Stripe.Checkout.SessionCreateParams, "automatic_tax" | "billing_address_collection" | "tax_id_collection" | "name_collection" | "customer_update"> {
  if (!enabled) return {};
  return {
    automatic_tax:{enabled:true}, billing_address_collection:"required",
    tax_id_collection:{enabled:true,required:"never"},
    name_collection:{business:{enabled:true,optional:true}},
    customer_update:{address:"auto",name:"auto"},
  };
}

export function assertMulticurrencyCheckoutPrice(price: Stripe.Price, legacyPrice: Stripe.Price) {
  const productId = (value: Stripe.Price["product"]) => typeof value === "string" ? value : value.id;
  if (!price.active || price.livemode !== legacyPrice.livemode ||
    price.currency !== billingOffers.FR.currency ||
    price.recurring?.interval !== "month" || price.recurring.interval_count !== 1 ||
    productId(price.product) !== productId(legacyPrice.product)) {
    throw new Error("Le tarif Stripe multidevise ne correspond pas à l’offre Pro.");
  }
  for (const { currency, amount } of Object.values(billingOffers)) {
    const option = currency === price.currency ? price : price.currency_options?.[currency];
    if (option?.unit_amount !== amount || option.tax_behavior !== "exclusive") {
      throw new Error("Le prix ou le comportement fiscal Stripe ne correspond pas à l’offre Pro.");
    }
  }
}
