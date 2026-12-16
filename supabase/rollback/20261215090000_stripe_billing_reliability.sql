-- Manual rollback only after stopping the Stripe worker and preserving the audit tables.
-- This removes new data. Export/retain it securely before execution.
begin;
drop function if exists public.sync_stripe_merchant_billing(text,text,text,bigint,bigint,timestamptz,timestamptz,timestamptz,jsonb);
alter table public.merchant_user_billing drop column if exists stripe_sync_version;
drop function if exists public.get_stripe_billing_monitoring(text,text,text,text,timestamptz,timestamptz,integer);
drop function if exists public.claim_stripe_billing_event(text,uuid);
drop function if exists public.record_stripe_affiliate_reversal(text,text);
drop function if exists public.record_stripe_affiliate_paid_invoice(text,text,timestamptz,integer,text,text);
drop table if exists public.stripe_billing_admin_actions;
drop table if exists public.stripe_trial_operations;
drop table if exists public.stripe_billing_events;
drop table if exists public.stripe_affiliate_reversals;
alter table public.merchants
  drop column if exists stripe_cancel_at, drop column if exists stripe_sync_version, drop column if exists stripe_synced_at,
  drop column if exists subscription_current_period_start, drop column if exists stripe_collection_paused,
  drop column if exists stripe_payment_method_present, drop column if exists stripe_latest_invoice_id,
  drop column if exists stripe_latest_payment_status, drop column if exists stripe_latest_invoice_status, drop column if exists stripe_latest_invoice_currency,
  drop column if exists stripe_latest_invoice_excluding_tax, drop column if exists stripe_latest_invoice_tax,
  drop column if exists stripe_latest_invoice_total, drop column if exists stripe_latest_invoice_paid,
  drop column if exists stripe_last_paid_invoice_at, drop column if exists stripe_reconcile_attempted_at;
commit;
