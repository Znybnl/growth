import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { test, beforeEach } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { billingOffers } from "@okado/billing-offers";
import { assertMulticurrencyCheckoutPrice } from "./stripe-checkout.ts";

const nextUrl = import.meta.resolve("next/server.js");
registerHooks({resolve(name, context, next) {
  const mocks = {
    "next/server": "export {NextResponse} from " + JSON.stringify(nextUrl),
    "@/lib/auth": "export const getAuthenticatedSession=async()=>({merchant:{id:'m'},user:{id:'u',email:'synthetic@example.test'}});",
    "@/lib/merchant-user-billing": "export const getStripeBillingTarget=async()=>({id:'m',workspace_id:'w',stripe_customer_id:'cus_synthetic'});",
    "@/lib/merchant-account-repository": "export const setMerchantStripeCustomerIdInSupabase=()=>{throw Error('unexpected write')};",
    "@/lib/product-analytics": "export const captureProductEvent=async()=>{}, merchantDistinctId=()=> 'synthetic';",
    "@/lib/support-log": "export const logSupportEvent=()=>{};",
    "@/lib/stripe-billing": "export const stripeLiveMode=()=>false;",
    "@/lib/stripe": "export const getStripeClient=()=>globalThis.__multi.stripe, getStripeMonthlyPriceId=()=> 'price_old', getStripeMulticurrencyPriceId=()=> 'price_multi', isStripeMulticurrencyEnabled=()=>globalThis.__multi.enabled;",
    "@/lib/stripe-checkout-attempt": "export const reserveStripeCheckoutAttempt=async(id,params)=>globalThis.__multi.attempt??={attempt_id:'uuid-test',expires_at:'2099-12-28T01:00:00Z',checkout_params:params};",
  };
  if (name in mocks) return { url: "data:text/javascript," + encodeURIComponent(mocks[name]), shortCircuit: true };
  return next(name, context);
}});
const { POST } = await import("../app/api/stripe/checkout-session/route.ts");
const legacyPrice = { id:"price_old", active:true, livemode:false, product:"prod_same", currency:"eur" };
const newPrice = {
  ...legacyPrice, id:"price_multi", recurring:{interval:"month",interval_count:1}, unit_amount:2000,
  tax_behavior:"exclusive", currency_options:{cad:{unit_amount:2900,tax_behavior:"exclusive"},chf:{unit_amount:2000,tax_behavior:"exclusive"}},
};
const call = (market) => POST(new Request("https://example.test/api/stripe/checkout-session", {
  method:"POST", headers:{origin:"https://example.test", "content-type":"application/json"},
  body:JSON.stringify({market}),
}));

beforeEach(() => {
  process.env.STRIPE_CHECKOUT_TAX_ENABLED = "true";
  const state = { enabled:true, payments:[], open:[], subscriptions:[], created:[], price:newPrice };
  state.stripe = {
    prices:{retrieve:async id=>id==="price_old"? legacyPrice:state.price},
    subscriptions:{list:()=>state.subscriptions},
    checkout:{sessions:{
      list:()=>state.open,
      create: async (params, options)=>{
        state.created.push({params, options});
        return {id:"cs_test_checkout",url:"https://checkout.stripe.test/session"};
      },
    }},
  };
  globalThis.__multi = state;
});

for (const market of Object.keys(billingOffers)) {
  test(`Checkout ${market}: montant fixe, taxes selon l’adresse et session idempotente`, async () => {
    const state = globalThis.__multi;
    assert.equal((await call(market)).status,200);
    assert.equal((await call(market)).status,200);
    assert.deepEqual(state.created[0],state.created[1]);
    const {params,options}=state.created[0];
    assert.equal(params.currency,billingOffers[market].currency);
    assert.deepEqual(params.line_items,[{price:"price_multi",quantity:1}]);
    assert.deepEqual(params.adaptive_pricing,{enabled:false});
    assert.deepEqual(params.automatic_tax,{enabled:true});
    assert.equal(params.billing_address_collection,"required");
    assert.equal(params.tax_id_collection.required,"never");
    assert.equal(options.idempotencyKey,"okado-checkout-uuid-test");
  });
}

test("refuse pays non configuré et désaccord catalogue sans ouvrir de session", async () => {
  const state = globalThis.__multi;
  assert.equal((await call("BE")).status,400);
  assert.equal((await call(undefined)).status,400);
  state.price = { ...newPrice, currency_options:{ ...newPrice.currency_options, chf:{unit_amount:1900,tax_behavior:"exclusive"} } };
  assert.equal((await call("CH")).status,500);
  assert.equal(state.created.length,0);
  assert.throws(() => assertMulticurrencyCheckoutPrice(newPrice,{...legacyPrice,product:"prod_other"}));
  assert.throws(() => assertMulticurrencyCheckoutPrice({...newPrice,active:false},legacyPrice));
});

test("retour EUR et blocage d’un deuxième paiement ou abonnement", async () => {
  const state = globalThis.__multi;
  state.enabled = false;
  assert.equal((await call("CH")).status,400);
  assert.equal((await call(undefined)).status,200);
  assert.equal(state.created[0].params.line_items[0].price,"price_old");
  state.enabled = true;
  assert.equal((await call("CA")).status,409);
  state.subscriptions = [{status:"trialing",items:{data:[{price:legacyPrice}]}}];
  assert.equal((await call("FR")).status,409);
  assert.equal(state.created.length,1);
});

test("SQL: une réservation par compte, liquidation à l’expiration et accès RPC privé", async () => {
  const db = new PGlite();
  try {
    await db.exec("create role anon; create role authenticated; create role service_role; create table merchant_workspaces(id text primary key); insert into merchant_workspaces values('w'), ('x');");
    const sql = readFileSync(new URL("../../../../supabase/migrations/20261228120000_stripe_checkout_attempts_1089.sql", import.meta.url), "utf8");
    await db.exec(sql);
    await db.exec(sql);
    const reserve = (workspace, id, currency) => db.query("select * from public.reserve_stripe_checkout_attempt($1,$2,jsonb_build_object('currency',$3::text))", [workspace,id,currency]);
    const first = "00000000-0000-4000-8000-000000000001";
    const second = "00000000-0000-4000-8000-000000000002";
    for (const role of ["anon","authenticated"]) {
      await db.exec(`set role ${role}`);
      await assert.rejects(() => reserve("w", first, "cad"), /permission denied/);
      await assert.rejects(() => db.query("select * from stripe_checkout_attempts"), /permission denied/);
      await db.exec("reset role");
    }
    await db.exec("set role service_role");
    const [opened, parallel] = await Promise.all([reserve("w",first,"cad"),reserve("w",second,"chf")]);
    assert.equal(opened.rows[0].attempt_id,first);
    assert.deepEqual(opened.rows,parallel.rows);
    assert.equal((await reserve("x",second,"chf")).rows[0].attempt_id,second);
    await db.exec("reset role; update stripe_checkout_attempts set expires_at=now()-interval '2 minutes' where workspace_id='w'");
    assert.equal((await reserve("w",second,"chf")).rows[0].checkout_params.currency,"chf");
  } finally { await db.close(); }
});
