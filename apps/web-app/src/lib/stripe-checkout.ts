import type Stripe from "stripe";

export function stripeCheckoutTaxOptions(enabled: boolean): Pick<Stripe.Checkout.SessionCreateParams, "automatic_tax" | "billing_address_collection" | "tax_id_collection" | "name_collection" | "customer_update"> {
  if (!enabled) return {};
  return {
    automatic_tax:{enabled:true}, billing_address_collection:"required",
    tax_id_collection:{enabled:true,required:"never"},
    name_collection:{business:{enabled:true,optional:true}},
    customer_update:{address:"auto",name:"auto"},
  };
}
