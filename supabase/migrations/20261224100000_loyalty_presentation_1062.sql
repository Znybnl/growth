begin;
-- Keep the presentation credential separate from the customer session secret.
create table public.loyalty_presentations_1062 (
  digest text primary key check (digest ~ '^[0-9a-f]{64}$'),
  session_digest text not null unique references public.loyalty_sessions(token_digest) on delete cascade,
  expires_at timestamptz not null,
  issued_window timestamptz not null default clock_timestamp(),
  issued_count integer not null default 1 check (issued_count between 1 and 6)
);
alter table public.loyalty_presentations_1062 enable row level security;
revoke all on public.loyalty_presentations_1062 from public, anon, authenticated, service_role;

create function public.loyalty_present_1062(p_session text, p_scope uuid, p_digest text)
returns timestamptz language plpgsql security definer set search_path = pg_catalog, public as $$
declare deadline timestamptz;
begin
  select least(expires_at, clock_timestamp() + interval '2 minutes') into deadline
  from public.loyalty_sessions
  where token_digest = p_session and scope_id = p_scope
    and revoked_at is null and expires_at > clock_timestamp()
  for share;
  if not found then return null; end if;
  insert into public.loyalty_presentations_1062(digest, session_digest, expires_at)
  values (p_digest, p_session, deadline)
  on conflict (session_digest) do update set
    digest = excluded.digest, expires_at = excluded.expires_at,
    issued_window = case when loyalty_presentations_1062.issued_window <= clock_timestamp()-interval '1 minute'
      then clock_timestamp() else loyalty_presentations_1062.issued_window end,
    issued_count = case when loyalty_presentations_1062.issued_window <= clock_timestamp()-interval '1 minute'
      then 1 else loyalty_presentations_1062.issued_count+1 end
  where loyalty_presentations_1062.issued_count < 6
     or loyalty_presentations_1062.issued_window <= clock_timestamp()-interval '1 minute'
  returning expires_at into deadline;
  if not found then return null; end if;
  return deadline;
end;
$$;
revoke all on function public.loyalty_present_1062(text, uuid, text) from public, anon, authenticated, service_role;
grant execute on function public.loyalty_present_1062(text, uuid, text) to service_role;
commit;
