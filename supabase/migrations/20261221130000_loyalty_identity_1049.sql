begin;
set local search_path = public, pg_catalog;

-- Independent of auth.users and existing CRM contacts. No historical matching.
create table public.loyalty_identities (
  id uuid primary key default gen_random_uuid(),
  workspace_id text not null,
  scope_id uuid not null,
  email text not null,
  created_at timestamptz not null default now(),
  foreign key (workspace_id, scope_id) references public.customer_scopes(workspace_id, id),
  unique (scope_id, email),
  unique (workspace_id, scope_id, id)
);

create table public.loyalty_challenges (
  id uuid primary key,
  workspace_id text not null,
  scope_id uuid not null,
  email text not null,
  code_digest text not null check (code_digest ~ '^[0-9a-f]{64}$'),
  attempts integer not null default 0 check (attempts between 0 and 5),
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (workspace_id, scope_id) references public.customer_scopes(workspace_id, id)
);

create table public.loyalty_sessions (
  token_digest text primary key check (token_digest ~ '^[0-9a-f]{64}$'),
  workspace_id text not null,
  scope_id uuid not null,
  identity_id uuid not null,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (workspace_id, scope_id, identity_id)
    references public.loyalty_identities(workspace_id, scope_id, id)
);

create index loyalty_challenges_scope_email_created_idx on public.loyalty_challenges(scope_id, email, created_at);
create index loyalty_challenges_scope_created_idx on public.loyalty_challenges(scope_id, created_at);

alter table public.loyalty_identities enable row level security;
alter table public.loyalty_challenges enable row level security;
alter table public.loyalty_sessions enable row level security;
revoke all on public.loyalty_identities, public.loyalty_challenges, public.loyalty_sessions from public, anon, authenticated;
grant select, insert, update, delete on public.loyalty_identities, public.loyalty_challenges, public.loyalty_sessions to service_role;

-- Serialize issuance per scope. Limits survive application restarts and prevent
-- reissuing codes from resetting the attempt budget without bound.
create function public.issue_loyalty_challenge(p_id uuid, p_scope uuid, p_email text, p_digest text)
returns boolean language plpgsql security definer set search_path = public, pg_catalog as $$
declare v_workspace text;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_scope::text, 1049));
  select workspace_id into v_workspace from public.customer_scopes where id = p_scope and status = 'active';
  if v_workspace is null then return false; end if;
  if (select count(*) from public.loyalty_challenges where scope_id = p_scope and email = p_email and created_at > now() - interval '1 hour') >= 3
     or (select count(*) from public.loyalty_challenges where scope_id = p_scope and created_at > now() - interval '1 hour') >= 100 then
    return false;
  end if;
  update public.loyalty_challenges set consumed_at = now() where scope_id = p_scope and email = p_email and consumed_at is null;
  insert into public.loyalty_challenges(id, workspace_id, scope_id, email, code_digest, expires_at)
    values(p_id, v_workspace, p_scope, p_email, p_digest, now() + interval '10 minutes');
  return true;
end $$;
revoke all on function public.issue_loyalty_challenge(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.issue_loyalty_challenge(uuid, uuid, text, text) to service_role;

-- Serializes verification and consumption, including failed attempts.
create function public.consume_loyalty_challenge(p_id uuid, p_scope uuid, p_digest text, p_session_digest text)
returns boolean language plpgsql security definer set search_path = public, pg_catalog as $$
declare c public.loyalty_challenges%rowtype; v_identity uuid;
begin
  select * into c from public.loyalty_challenges where id = p_id and scope_id = p_scope for update;
  if not found or c.consumed_at is not null or c.expires_at <= now() or c.attempts >= 5 then return false; end if;
  update public.loyalty_challenges set attempts = attempts + 1 where id = p_id;
  if c.code_digest <> p_digest then return false; end if;
  if not exists (select 1 from public.customer_scopes where id = c.scope_id and workspace_id = c.workspace_id and status = 'active') then return false; end if;
  update public.loyalty_challenges set consumed_at = now() where id = p_id;
  insert into public.loyalty_identities(workspace_id, scope_id, email)
    values(c.workspace_id, c.scope_id, c.email)
    on conflict (scope_id, email) do update set email = excluded.email
    returning id into v_identity;
  insert into public.loyalty_sessions(token_digest, workspace_id, scope_id, identity_id, expires_at)
    values(p_session_digest, c.workspace_id, c.scope_id, v_identity, now() + interval '30 days');
  return true;
end $$;
revoke all on function public.consume_loyalty_challenge(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.consume_loyalty_challenge(uuid, uuid, text, text) to service_role;
commit;
