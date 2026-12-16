import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const migration=readFileSync(new URL("../../../../supabase/migrations/20261215090000_stripe_billing_reliability.sql",import.meta.url),"utf8");
const rollback=readFileSync(new URL("../../../../supabase/rollback/20261215090000_stripe_billing_reliability.sql",import.meta.url),"utf8");
const reviewMigration=readFileSync(new URL("../../../../supabase/migrations/20261216090000_stripe_affiliate_review.sql",import.meta.url),"utf8");
const reviewRollback=readFileSync(new URL("../../../../supabase/rollback/20261216090000_stripe_affiliate_review.sql",import.meta.url),"utf8");

test("private ledger, leases, monitoring and affiliate ordering in PostgreSQL",async()=>{
  const db=new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role;
      create table merchant_workspaces(id text primary key,stripe_customer_id text,stripe_subscription_id text,stripe_subscription_status text,subscription_current_period_end timestamptz,subscription_cancel_at_period_end boolean);
      create table merchants(id text primary key,workspace_id text,company_name text,billing_user_id text,stripe_customer_id text,
        stripe_subscription_id text,stripe_subscription_status text,subscription_cancel_at_period_end boolean);
      create table merchant_user_billing(user_id text primary key,trial_start_date timestamptz,trial_end_date timestamptz,
        subscription_current_period_end timestamptz);
      create table affiliate_referrals(id text primary key,referred_merchant_id text,status text,first_subscription_paid_at timestamptz,
        commission_eligible_until timestamptz,updated_at timestamptz);
      create table affiliate_commissions(id text primary key default gen_random_uuid()::text,referral_id text,
        affiliate_merchant_id text,referred_merchant_id text,stripe_invoice_id text unique,stripe_subscription_id text,
        invoice_paid_at timestamptz,invoice_amount_cents integer,commission_rate_bps integer,
        commission_duration_months integer,commission_amount_cents integer,currency text,status text,void_reason text,updated_at timestamptz);
      create function record_affiliate_paid_invoice_677(p_merchant_id text,p_invoice_id text,p_paid_at timestamptz,
        p_amount_cents integer,p_currency text,p_subscription_id text) returns text language plpgsql as $$
        declare v_id text; begin
        insert into affiliate_commissions(referral_id,affiliate_merchant_id,referred_merchant_id,stripe_invoice_id,
          stripe_subscription_id,invoice_paid_at,invoice_amount_cents,commission_rate_bps,commission_duration_months,
          commission_amount_cents,currency,status) values ('r','a',p_merchant_id,p_invoice_id,p_subscription_id,p_paid_at,
          p_amount_cents,4000,12,400,p_currency,'pending') on conflict(stripe_invoice_id) do nothing returning id into v_id;
        return v_id; end $$;
    `);
    await db.exec(migration);
    await db.exec(reviewMigration);
    await db.exec("insert into merchant_workspaces(id) values ('w'); insert into merchants(id,workspace_id,company_name,billing_user_id,stripe_customer_id) values ('m','w','Merchant','u','cus'); insert into merchant_user_billing(user_id) values ('u'); insert into affiliate_referrals(id,referred_merchant_id,status) values ('r','m','registered')");
    await db.exec("insert into stripe_billing_events(id,event_type,livemode,emitted_at,merchant_id) values ('evt_1','invoice.paid',false,now(),'m')");
    const claim=async token=>(await db.query("select claim_stripe_billing_event('evt_1',$1::uuid) ok",[token])).rows[0].ok;
    assert.equal(await claim("00000000-0000-4000-8000-000000000001"),true);
    assert.equal(await claim("00000000-0000-4000-8000-000000000002"),false);
    await db.exec("update stripe_billing_events set status='retry',lease_token=null,lease_until=null where id='evt_1'");
    assert.equal(await claim("00000000-0000-4000-8000-000000000002"),true);
    const monitor=(await db.query("select get_stripe_billing_monitoring('evt_1','m','invoice.paid','processing',null,null,1) result")).rows[0].result;
    assert.equal(monitor.total,1); assert.equal(monitor.rows[0].attempts,2);
    const sync=async (mv,uv)=>(await db.query("select sync_stripe_merchant_billing('m','cus','u',$1,$2,null,now(),now(),$3::jsonb) ok",[mv,uv,JSON.stringify({stripe_subscription_id:"sub",stripe_subscription_status:"trialing",subscription_cancel_at_period_end:false})])).rows[0].ok;
    assert.equal(await sync(0,0),true);assert.equal(await sync(0,0),false);
    assert.equal(Number((await db.query("select stripe_sync_version from merchant_user_billing where user_id='u'")).rows[0].stripe_sync_version),1);
    assert.equal((await db.query("select stripe_subscription_id from merchant_workspaces where id='w'")).rows[0].stripe_subscription_id,"sub");
    const commission=async invoice=>(await db.query("select record_stripe_affiliate_paid_invoice('m',$1,now(),1000,'eur','sub') id",[invoice])).rows[0].id;
    assert.ok(await commission("in_1")); assert.equal(await commission("in_1"),null);
    await db.query("select record_stripe_affiliate_reversal('in_2','refund')");
    assert.equal(await commission("in_2"),null);
    await db.query("select record_stripe_affiliate_reversal('in_1','refund')");
    assert.equal((await db.query("select status from affiliate_commissions where stripe_invoice_id='in_1'")).rows[0].status,"void");
    await db.exec("insert into stripe_billing_events(id,event_type,livemode,emitted_at,status,error_code) values ('evt_review','invoice.paid',false,now(),'review','affiliate_payment_ambiguous'),('evt_other','invoice.paid',false,now(),'review','association_mismatch')");
    const request=async id=>(await db.query("select request_stripe_affiliate_review($1,'admin') ok",[id])).rows[0].ok;
    assert.equal(await request("evt_review"),true);assert.equal(await request("evt_review"),false);
    assert.equal(await request("evt_other"),false);
    assert.equal((await db.query("select count(*)::int n from stripe_affiliate_review_requests")).rows[0].n,1);
    for(const role of ["anon","authenticated"]) {
      await db.exec("set role "+role);
      await assert.rejects(db.query("select * from stripe_billing_events"),/permission denied/);
      await assert.rejects(db.query("select claim_stripe_billing_event('evt_1',gen_random_uuid())"),/permission denied/);
      await assert.rejects(db.query("select request_stripe_affiliate_review('evt_other','admin')"),/permission denied/);
      await assert.rejects(db.query("select * from stripe_affiliate_review_requests"),/permission denied/);
      await db.exec("reset role");
    }
    await db.exec(reviewRollback);
    await db.exec(rollback);
    assert.equal((await db.query("select to_regclass('public.stripe_billing_events') t")).rows[0].t,null);
  } finally { await db.close(); }
});
