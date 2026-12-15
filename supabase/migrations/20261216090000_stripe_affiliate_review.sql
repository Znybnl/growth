begin;

-- Append-only record of requests to re-evaluate a future, held invoice.
create table public.stripe_affiliate_review_requests (
  id uuid primary key default gen_random_uuid(),
  event_id text not null references public.stripe_billing_events(id),
  actor_id text not null,
  reason text not null,
  created_at timestamptz not null default now()
);
alter table public.stripe_affiliate_review_requests enable row level security;
revoke all on public.stripe_affiliate_review_requests from public, anon, authenticated;
grant select, insert on public.stripe_affiliate_review_requests to service_role;

create function public.request_stripe_affiliate_review(p_event text, p_actor text)
returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
declare v_reason text;
begin
  if nullif(btrim(p_actor),'') is null then return false; end if;
  update public.stripe_billing_events
    set status='retry',retry_at=now(),processed_at=null,lease_token=null,lease_until=null
    where id=p_event and event_type='invoice.paid' and status='review'
      and error_code in ('affiliate_invoice_inconsistent','affiliate_payment_ambiguous',
        'affiliate_lines_ambiguous','affiliate_proration','affiliate_price_configuration')
    returning error_code into v_reason;
  if not found then return false; end if;
  insert into public.stripe_affiliate_review_requests(event_id,actor_id,reason)
    values(p_event,p_actor,v_reason);
  return true;
end $$;
revoke all on function public.request_stripe_affiliate_review(text,text) from public,anon,authenticated;
grant execute on function public.request_stripe_affiliate_review(text,text) to service_role;
commit;
