begin;
alter table public.merchant_user_billing add column if not exists stripe_sync_version bigint not null default 0;
set local lock_timeout = '5s';

alter table public.merchants
  add column if not exists stripe_sync_version bigint not null default 0,
  add column if not exists stripe_synced_at timestamptz,
  add column if not exists stripe_cancel_at timestamptz,
  add column if not exists subscription_current_period_start timestamptz,
  add column if not exists stripe_collection_paused boolean,
  add column if not exists stripe_payment_method_present boolean,
  add column if not exists stripe_latest_invoice_id text,
  add column if not exists stripe_latest_invoice_status text,
  add column if not exists stripe_latest_payment_status text,
  add column if not exists stripe_latest_invoice_currency text,
  add column if not exists stripe_latest_invoice_excluding_tax bigint,
  add column if not exists stripe_latest_invoice_tax bigint,
  add column if not exists stripe_latest_invoice_total bigint,
  add column if not exists stripe_latest_invoice_paid bigint,
  add column if not exists stripe_last_paid_invoice_at timestamptz;

create table if not exists public.stripe_billing_events (
  id text primary key,
  event_type text not null,
  livemode boolean not null,
  api_version text,
  emitted_at timestamptz not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  merchant_id text,
  customer_id text,
  subscription_id text,
  object_id text,
  status text not null default 'received' check (status in
    ('received','pending','processing','processed','ignored','error','retry','review')),
  attempts integer not null default 0,
  result text,
  error_code text,
  lease_token uuid,
  lease_until timestamptz,
  retry_at timestamptz
);
create index if not exists stripe_billing_events_retry_idx on public.stripe_billing_events(status, retry_at, lease_until);
create index if not exists stripe_billing_events_merchant_idx on public.stripe_billing_events(merchant_id, received_at desc);
alter table public.stripe_billing_events enable row level security;
revoke all on public.stripe_billing_events from public, anon, authenticated;
grant all on public.stripe_billing_events to service_role;

create or replace function public.claim_stripe_billing_event(p_id text, p_token uuid)
returns boolean language plpgsql security definer set search_path = pg_catalog, public as $$
begin
  update public.stripe_billing_events set status='processing', attempts=attempts+1,
    lease_token=p_token, lease_until=now()+interval '5 minutes', error_code=null
  where id=p_id and attempts < 12 and (
    status in ('received','pending','error','retry') and (retry_at is null or retry_at<=now())
    or status='processing' and lease_until<now()
  );
  return found;
end $$;
revoke all on function public.claim_stripe_billing_event(text,uuid) from public, anon, authenticated;
grant execute on function public.claim_stripe_billing_event(text,uuid) to service_role;

create table if not exists public.stripe_trial_operations (
  id uuid primary key,
  merchant_id text not null,
  billing_user_id text not null,
  actor_id text not null,
  days integer not null check (days between 1 and 365),
  subscription_id text,
  last_error_code text,
  old_end timestamptz not null,
  new_end timestamptz not null,
  status text not null check (status in ('pending','completed','error')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists stripe_trial_operations_pending_idx
  on public.stripe_trial_operations(billing_user_id) where status='pending';
alter table public.stripe_trial_operations enable row level security;
revoke all on public.stripe_trial_operations from public, anon, authenticated;
grant all on public.stripe_trial_operations to service_role;

create or replace function public.get_stripe_billing_monitoring(
  p_query text, p_merchant text, p_type text, p_status text, p_from timestamptz, p_until timestamptz, p_page integer
) returns jsonb language sql stable security definer set search_path = pg_catalog, public as $$
  with filtered as (
    select e.*, m.company_name from public.stripe_billing_events e
    left join public.merchants m on m.id=e.merchant_id
    where (nullif(p_merchant,'') is null or e.merchant_id=p_merchant)
      and (nullif(p_type,'') is null or e.event_type=p_type)
      and (nullif(p_status,'') is null or e.status=p_status)
      and (p_from is null or e.received_at>=p_from) and (p_until is null or e.received_at<p_until)
      and strpos(lower(concat_ws(' ',e.id,e.event_type,e.customer_id,e.subscription_id,e.object_id,e.merchant_id,m.company_name)),
        lower(left(coalesce(p_query,''),200)))>0
  ), page as (
    select id,event_type,emitted_at,received_at,processed_at,merchant_id,company_name,customer_id,subscription_id,
      object_id,status,attempts,result,error_code from filtered order by received_at desc,id desc
      limit 25 offset (greatest(1,least(coalesce(p_page,1),1000000))-1)*25
  )
  select jsonb_build_object('total',(select count(*) from filtered),
    'review',(select count(*) from filtered where status in ('review','retry','error')),
    'rows',coalesce((select jsonb_agg(to_jsonb(page) order by received_at desc,id desc) from page),'[]'::jsonb))
$$;
revoke all on function public.get_stripe_billing_monitoring(text,text,text,text,timestamptz,timestamptz,integer) from public,anon,authenticated;
grant execute on function public.get_stripe_billing_monitoring(text,text,text,text,timestamptz,timestamptz,integer) to service_role;


create table if not exists public.stripe_billing_admin_actions (
  id uuid primary key default gen_random_uuid(), merchant_id text not null, actor_id text not null,
  action text not null, status text not null, created_at timestamptz not null default now(), finished_at timestamptz
);
alter table public.stripe_billing_admin_actions enable row level security;
revoke all on public.stripe_billing_admin_actions from public,anon,authenticated;
grant all on public.stripe_billing_admin_actions to service_role;
alter table public.merchants add column if not exists stripe_reconcile_attempted_at timestamptz;


create table if not exists public.stripe_affiliate_reversals (
  invoice_id text primary key, reason text not null, created_at timestamptz not null default now()
);
alter table public.stripe_affiliate_reversals enable row level security;
revoke all on public.stripe_affiliate_reversals from public,anon,authenticated;
grant all on public.stripe_affiliate_reversals to service_role;

create or replace function public.record_stripe_affiliate_reversal(p_invoice text,p_reason text)
returns void language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(p_invoice,0));
  insert into public.stripe_affiliate_reversals(invoice_id,reason) values(p_invoice,p_reason) on conflict do nothing;
  update public.affiliate_commissions set status='void',void_reason=p_reason,updated_at=now()
    where stripe_invoice_id=p_invoice and status<>'paid';
end $$;

revoke all on function public.record_stripe_affiliate_reversal(text,text) from public,anon,authenticated;
grant execute on function public.record_stripe_affiliate_reversal(text,text) to service_role;

create or replace function public.record_stripe_affiliate_paid_invoice(
  p_merchant_id text,p_invoice_id text,p_paid_at timestamptz,p_amount_cents integer,p_currency text,p_subscription_id text
) returns text language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(p_invoice_id,0));
  if exists(select 1 from public.stripe_affiliate_reversals where invoice_id=p_invoice_id) then return null; end if;
  return public.record_affiliate_paid_invoice_677(p_merchant_id,p_invoice_id,p_paid_at,p_amount_cents,p_currency,p_subscription_id);
end $$;
revoke all on function public.record_stripe_affiliate_paid_invoice(text,text,timestamptz,integer,text,text) from public,anon,authenticated;
grant execute on function public.record_stripe_affiliate_paid_invoice(text,text,timestamptz,integer,text,text) to service_role;

-- Billing dates belong to the designated user. Update both records in one transaction.
create or replace function public.sync_stripe_merchant_billing(
  p_merchant text,p_customer text,p_user text,p_merchant_version bigint,p_user_version bigint,
  p_start timestamptz,p_end timestamptz,p_period timestamptz,p_fields jsonb
) returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
declare v_workspace text; v_subscription text; v_status text;
begin
  perform 1 from public.merchants where id=p_merchant and stripe_customer_id=p_customer
    and billing_user_id=p_user and stripe_sync_version=p_merchant_version for update;
  if not found then return false; end if;
  select workspace_id into v_workspace from public.merchants where id=p_merchant;
  select stripe_subscription_id,stripe_subscription_status into v_subscription,v_status from public.merchant_workspaces where id=v_workspace for update;
  if not found or (v_subscription is not null and v_subscription<>p_fields->>'stripe_subscription_id' and coalesce(v_status,'') not in ('canceled','incomplete_expired')) then return false; end if;
  perform 1 from public.merchant_user_billing where user_id=p_user and stripe_sync_version=p_user_version for update;
  if not found then return false; end if;
  update public.merchant_user_billing set trial_start_date=p_start,trial_end_date=p_end,
    subscription_current_period_end=p_period,stripe_sync_version=p_user_version+1 where user_id=p_user;
  update public.merchants set
    stripe_subscription_id=p_fields->>'stripe_subscription_id',
    stripe_subscription_status=p_fields->>'stripe_subscription_status',
    subscription_cancel_at_period_end=(p_fields->>'subscription_cancel_at_period_end')::boolean,
    stripe_cancel_at=(p_fields->>'stripe_cancel_at')::timestamptz,
    subscription_current_period_start=(p_fields->>'subscription_current_period_start')::timestamptz,
    stripe_collection_paused=(p_fields->>'stripe_collection_paused')::boolean,
    stripe_payment_method_present=(p_fields->>'stripe_payment_method_present')::boolean,
    stripe_latest_invoice_id=p_fields->>'stripe_latest_invoice_id',
    stripe_latest_invoice_status=p_fields->>'stripe_latest_invoice_status',
    stripe_latest_payment_status=p_fields->>'stripe_latest_payment_status',
    stripe_latest_invoice_currency=p_fields->>'stripe_latest_invoice_currency',
    stripe_latest_invoice_excluding_tax=(p_fields->>'stripe_latest_invoice_excluding_tax')::bigint,
    stripe_latest_invoice_tax=(p_fields->>'stripe_latest_invoice_tax')::bigint,
    stripe_latest_invoice_total=(p_fields->>'stripe_latest_invoice_total')::bigint,
    stripe_latest_invoice_paid=(p_fields->>'stripe_latest_invoice_paid')::bigint,
    stripe_last_paid_invoice_at=(p_fields->>'stripe_last_paid_invoice_at')::timestamptz,
    stripe_synced_at=now(),stripe_sync_version=p_merchant_version+1 where id=p_merchant;
  update public.merchant_workspaces set stripe_customer_id=p_customer,stripe_subscription_id=p_fields->>'stripe_subscription_id',
    stripe_subscription_status=p_fields->>'stripe_subscription_status',subscription_current_period_end=p_period,
    subscription_cancel_at_period_end=(p_fields->>'subscription_cancel_at_period_end')::boolean where id=v_workspace;
  return true;
end $$;
revoke all on function public.sync_stripe_merchant_billing(text,text,text,bigint,bigint,timestamptz,timestamptz,timestamptz,jsonb) from public,anon,authenticated;
grant execute on function public.sync_stripe_merchant_billing(text,text,text,bigint,bigint,timestamptz,timestamptz,timestamptz,jsonb) to service_role;

commit;
