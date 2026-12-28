begin;

create table if not exists public.stripe_checkout_attempts (
  workspace_id text primary key references public.merchant_workspaces(id) on delete cascade,
  attempt_id uuid not null,
  expires_at timestamptz not null,
  checkout_params jsonb not null
);

alter table public.stripe_checkout_attempts enable row level security;
revoke all on public.stripe_checkout_attempts from public, anon, authenticated, service_role;

create or replace function public.reserve_stripe_checkout_attempt(
  p_workspace_id text, p_attempt_id uuid, p_checkout_params jsonb
)
returns table (attempt_id uuid, expires_at timestamptz, checkout_params jsonb)
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_now timestamptz := date_trunc('second', clock_timestamp());
begin
  insert into public.stripe_checkout_attempts as attempts
    (workspace_id, attempt_id, expires_at, checkout_params)
  values (p_workspace_id, p_attempt_id, v_now + interval '45 minutes', p_checkout_params)
  on conflict (workspace_id) do update set
    attempt_id = excluded.attempt_id,
    expires_at = excluded.expires_at,
    checkout_params = excluded.checkout_params
  where attempts.expires_at + interval '1 minute' <= v_now;

  return query
    select a.attempt_id, a.expires_at, a.checkout_params
    from public.stripe_checkout_attempts a
    where a.workspace_id = p_workspace_id;
end;
$$;

revoke all on function public.reserve_stripe_checkout_attempt(text, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.reserve_stripe_checkout_attempt(text, uuid, jsonb) to service_role;

commit;
