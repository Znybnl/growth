// Opt-in only. Uses synthetic Stripe test objects and never connects to Supabase.
import {readFileSync} from "node:fs";
import {randomUUID} from "node:crypto";
import {parseEnv} from "node:util";
import Stripe from "stripe";

const file = process.argv[2];
if (!file || process.env.VERCEL_ENV) throw new Error("Fichier local privé requis.");
const config = parseEnv(readFileSync(file,"utf8"));
if (!/^sk_test_/.test(config.STRIPE_SECRET_KEY ?? "") || !/^price_[a-zA-Z0-9]+$/.test(config.STRIPE_PRICE_ID_MONTHLY ?? ""))
  throw new Error("Clé et tarif Stripe de test requis.");
process.env.STRIPE_SECRET_KEY=config.STRIPE_SECRET_KEY;
process.env.STRIPE_PRICE_ID_MONTHLY=config.STRIPE_PRICE_ID_MONTHLY;
process.env.NEXT_PUBLIC_SUPABASE_URL="http://127.0.0.1:54321";
delete process.env.STRIPE_AFFILIATE_ELIGIBLE_PRICES;
const stripe=new Stripe(config.STRIPE_SECRET_KEY,{apiVersion:"2026-06-24.dahlia"});
const {stripeAffiliateBase}=await import("../src/lib/stripe-affiliate-base.ts");
const tag=randomUUID(), metadata={okado_affiliate_test:tag};
let customer, coupon, extraPrice, subscription;
try {
  const price=await stripe.prices.retrieve(config.STRIPE_PRICE_ID_MONTHLY);
  if (price.livemode || !price.recurring || price.currency!=="eur") throw new Error("invalid_test_price");
  const product=typeof price.product==="string"?price.product:price.product.id;
  customer=await stripe.customers.create({metadata,address:{country:"FR",postal_code:"75001",city:"Paris",line1:"1 rue de test"}});
  const method=await stripe.paymentMethods.attach("pm_card_visa",{customer:customer.id});
  await stripe.customers.update(customer.id,{invoice_settings:{default_payment_method:method.id}});
  coupon=await stripe.coupons.create({percent_off:50,duration:"once",metadata});
  extraPrice=await stripe.prices.create({currency:"eur",unit_amount:500,product,metadata});
  subscription=await stripe.subscriptions.create({customer:customer.id,items:[{price:price.id}],
    discounts:[{coupon:coupon.id}],add_invoice_items:[{price:extraPrice.id,discountable:false}],
    automatic_tax:{enabled:true},payment_behavior:"error_if_incomplete",metadata,expand:["latest_invoice"]});
  const invoice=subscription.latest_invoice;
  if (!invoice || typeof invoice==="string" || invoice.livemode) throw new Error("invalid_test_invoice");
  const base=await stripeAffiliateBase(invoice);
  if (base!==1000 || invoice.total_excluding_tax!==1500) throw new Error("unexpected_test_base");
  console.log("Stripe test : remise 50 %, ligne annexe exclue, assiette 1000, total HT 1500.");
} catch {
  console.error("Recette Stripe de l’assiette en échec. Vérifier les objets de test créés.");
  process.exitCode=1;
} finally {
  for (const [object,cleanup] of [[subscription, id=>stripe.subscriptions.cancel(id)],
    [customer,id=>stripe.customers.del(id)],[coupon,id=>stripe.coupons.del(id)],
    [extraPrice,id=>stripe.prices.update(id,{active:false})]]) {
    if (object) try { await cleanup(object.id); } catch { console.error("Nettoyage d’un objet de test à vérifier."); process.exitCode=1; }
  }
}
