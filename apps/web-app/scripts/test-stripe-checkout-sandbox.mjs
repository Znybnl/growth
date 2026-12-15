import Stripe from "stripe";
import { stripeCheckoutTaxOptions } from "../src/lib/stripe-checkout.ts";

// Explicitly invoked sandbox check. Never accepts live keys or live prices.
const key=process.env.STRIPE_SECRET_KEY ?? "", priceId=process.env.STRIPE_PRICE_ID_MONTHLY;
if (!/^(sk|rk)_test_/.test(key) || !priceId) {
  console.error("Clé de test et tarif de test requis."); process.exit(1);
}
const stripe=new Stripe(key,{apiVersion:"2026-06-24.dahlia"});
let customer, sessions=[], failed=false, stage="price";
try {
  const price=await stripe.prices.retrieve(priceId);
  if (price.livemode || !price.recurring || !price.unit_amount) throw Error("unsafe_price");
  stage="customer";
  customer=await stripe.customers.create({name:"Okado Test",address:{country:"FR",city:"Paris",postal_code:"75007",line1:"5 Avenue Anatole France"}});
  if (customer.livemode) throw Error("unsafe_customer");
  stage="checkout";
  for (const enabled of [false,true]) {
    const session=await stripe.checkout.sessions.create({mode:"subscription",customer:customer.id,
      line_items:[{price:price.id,quantity:1}],success_url:"https://example.test/success",
      cancel_url:"https://example.test/cancel",subscription_data:{trial_period_days:7},
      ...stripeCheckoutTaxOptions(enabled)});
    if(session.livemode) throw Error("unsafe_session");
    sessions.push(session.id);
    console.log(enabled ? "Checkout fiscal de test créé." : "Checkout de test existant créé.");
  }
  stage="tax_calculation";
  const calculation=await stripe.tax.calculations.create({currency:price.currency,
    customer_details:{address:{country:"FR",city:"Paris",postal_code:"75007",line1:"5 Avenue Anatole France"},address_source:"billing"},
    line_items:[{amount:price.unit_amount,reference:"okado-test",tax_behavior:"exclusive"}]});
  console.log("Calcul fiscal de test reçu.",JSON.stringify({currency:calculation.currency,amount_total:calculation.amount_total,
    tax_exclusive:calculation.tax_amount_exclusive,tax_inclusive:calculation.tax_amount_inclusive}));
} catch (error) {
  failed=true;
  console.error("Échec du contrôle de test.",JSON.stringify({stage,code:typeof error?.code==="string"?error.code:"sandbox_error",type:typeof error?.type==="string"?error.type:"local_error",
    category:/head office/i.test(error?.message??"")?"head_office_configuration":
      /registration|registered/i.test(error?.message??"")?"registration":
      /tax settings|tax code|tax_code|tax settings/i.test(error?.message??"")?"tax_settings":
      /address|location/i.test(error?.message??"")?"address":
      /not enabled|activate|active/i.test(error?.message??"")?"activation":"other",status:error?.statusCode ?? null,param:typeof error?.param==="string"?error.param:null}));
} finally {
  for (const id of sessions) {
    try { await stripe.checkout.sessions.expire(id); } catch { failed=true; console.error("Expiration de session de test à vérifier."); }
  }
  if(customer && !customer.livemode) {
    try { await stripe.customers.del(customer.id); } catch { failed=true; console.error("Nettoyage du client de test à vérifier."); }
  }
}
if(failed) process.exitCode=1;
