begin;

alter table public.merchants
  add column billing_user_id text references public.merchant_users(id) on delete set null;

create index merchants_billing_user_id_idx on public.merchants (billing_user_id);

create table public.merchant_user_billing (
  user_id text primary key references public.merchant_users(id) on delete cascade,
  trial_start_date timestamptz,
  trial_end_date timestamptz,
  subscription_current_period_end timestamptz
);

alter table public.merchant_user_billing enable row level security;
revoke all on public.merchant_user_billing from public, anon, authenticated;
grant select, insert, update, delete on public.merchant_user_billing to service_role;

-- A match is explicit, active, unique and scoped to the establishment's workspace.
with candidates as (
  select m.id as merchant_id, min(membership.merchant_user_id) as user_id
  from public.merchants m
  join public.merchant_membership_locations location on location.merchant_id = m.id
  join public.merchant_workspace_memberships membership
    on membership.id = location.membership_id and membership.workspace_id = m.workspace_id
  where membership.role = 'owner' and membership.status = 'active'
  group by m.id
  having count(distinct membership.merchant_user_id) = 1
)
update public.merchants m
set billing_user_id = candidates.user_id
from candidates
where m.id = candidates.merchant_id;

-- Capture both existing sources of Stripe's period end so conflicts cannot be hidden.
create temporary table billing_date_sources on commit drop as
select m.billing_user_id as user_id, m.trial_start_date, m.trial_end_date,
       m.subscription_current_period_end
from public.merchants m
union all
select distinct m.billing_user_id, null::timestamptz, null::timestamptz,
       w.subscription_current_period_end
from public.merchants m
join public.merchant_workspaces w on w.id = m.workspace_id;

do $$
begin
  if exists (
    select from billing_date_sources
    where user_id is null and (
      trial_start_date is not null or trial_end_date is not null
      or subscription_current_period_end is not null
    )
  ) then
    raise exception 'Billing dates have no uniquely assigned user';
  end if;

  if exists (
    select from billing_date_sources
    where user_id is not null
    group by user_id
    having count(distinct trial_start_date) > 1 or count(distinct trial_end_date) > 1
      or count(distinct subscription_current_period_end) > 1
  ) then
    raise exception 'Conflicting billing dates for a user';
  end if;
end
$$;

insert into public.merchant_user_billing (
  user_id, trial_start_date, trial_end_date, subscription_current_period_end
)
select user_id, max(trial_start_date), max(trial_end_date), max(subscription_current_period_end)
from billing_date_sources
where user_id is not null
group by user_id;

commit;
