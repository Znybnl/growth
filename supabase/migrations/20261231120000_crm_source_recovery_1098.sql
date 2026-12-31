begin;

-- Candidate. The private journal starts disarmed and all covered reads start closed.
create schema crm_source_recovery;
revoke all on schema crm_source_recovery from public, anon, authenticated, service_role;
grant usage on schema crm_source_recovery to service_role;

create table crm_source_recovery.checkpoint (
  singleton boolean primary key default true check (singleton),
  armed boolean not null default false,
  suspended boolean not null default true,
  generation uuid not null default gen_random_uuid(),
  revision bigint not null default 0 check (revision >= 0),
  receipt uuid not null default gen_random_uuid()
);
insert into crm_source_recovery.checkpoint default values;

create table crm_source_recovery.coverage (
  workspace_id text not null,
  segment text not null check (segment in ('leads', 'archives')),
  oldest_backup_at timestamptz not null check (isfinite(oldest_backup_at)),
  evidence_ref uuid not null,
  primary key (workspace_id, segment)
);

create table crm_source_recovery.operation (
  id uuid primary key,
  revision bigint not null unique check (revision > 0),
  generation uuid not null,
  previous_receipt uuid not null,
  expected_count integer not null check (expected_count > 0),
  writer xid8 unique
);
create table crm_source_recovery.erasure (
  source_token text primary key check (source_token ~ '^[0-9a-f]{64}$'),
  operation_id uuid not null references crm_source_recovery.operation(id),
  observed boolean not null default false
);
create index on crm_source_recovery.erasure (operation_id) where not observed;

alter table crm_source_recovery.checkpoint enable row level security;
alter table crm_source_recovery.coverage enable row level security;
alter table crm_source_recovery.operation enable row level security;
alter table crm_source_recovery.erasure enable row level security;
revoke all on all tables in schema crm_source_recovery from public, anon, authenticated, service_role;

-- #508 preserves both values. The timestamp distinguishes a reused legacy ID.
-- These pseudonyms are private and linkable by the database operator.
create function crm_source_recovery.source_key(p_id text, p_created_at timestamptz)
returns text language sql immutable strict set search_path = pg_catalog as $$
  select case when btrim(p_id) <> '' and isfinite(p_created_at) then
    encode(sha256(convert_to('okado:crm:lead:v1:' || p_id, 'UTF8') || timestamptz_send(p_created_at)), 'hex')
  end
$$;

create function crm_source_recovery.segment_state(
  p_workspace_id text, p_segment text, p_generation uuid,
  p_revision bigint, p_receipt uuid, p_expires_at timestamptz
) returns text language sql stable security definer set search_path = pg_catalog as $$
  select case
    when p_expires_at is null or not isfinite(p_expires_at)
      or p_expires_at <= statement_timestamp() then 'unavailable'
    when not exists (
      select 1 from crm_source_recovery.checkpoint c
      where c.singleton and c.armed and not c.suspended
        and (c.generation, c.revision, c.receipt) = (p_generation, p_revision, p_receipt)
    ) then 'unavailable'
    when not exists (
      select 1 from crm_source_recovery.coverage c
      where (c.workspace_id, c.segment) = (p_workspace_id, p_segment)
    ) then 'uncovered'
    else 'ready'
  end
$$;

create function crm_source_recovery.source_erased(p_source_token text)
returns boolean language sql stable security definer set search_path = pg_catalog as $$
  select case when p_source_token ~ '^[0-9a-f]{64}$' then exists (
    select 1 from crm_source_recovery.erasure e where e.source_token = p_source_token and e.observed
  ) end
$$;

-- For a transaction that materializes a source, serialize against suspension
-- and check again after any lock wait, before acquiring the source-row lock.
create function crm_source_recovery.lock_segment(
  p_workspace_id text, p_segment text, p_generation uuid,
  p_revision bigint, p_receipt uuid, p_expires_at timestamptz
) returns text language plpgsql volatile security definer set search_path = pg_catalog as $$
begin
  perform 1 from crm_source_recovery.checkpoint where singleton for share;
  if current_setting('transaction_isolation') <> 'read committed'
      or p_expires_at <= clock_timestamp() then return 'unavailable'; end if;
  return crm_source_recovery.segment_state(
    p_workspace_id, p_segment, p_generation, p_revision, p_receipt, p_expires_at);
end
$$;

-- Called by the SQL operator after the independent intent was persisted and
-- the readers were drained. The receipt is the external operation ID.
create function crm_source_recovery.stage_erasure(
  p_operation uuid, p_generation uuid, p_revision bigint, p_previous_receipt uuid, p_tokens text[]
) returns boolean language plpgsql set search_path = pg_catalog as $$
begin
  if p_operation is null or p_operation = p_previous_receipt
      or array_ndims(p_tokens) is distinct from 1 then
    raise exception 'Invalid source erasure intent';
  end if;
  update crm_source_recovery.checkpoint
    set revision = revision + 1, receipt = p_operation
    where singleton and armed and suspended
      and (generation, revision, receipt) = (p_generation, p_revision, p_previous_receipt);
  if not found then
    -- A confirmed commit can be observed after a connection loss. Never
    -- rerun the delete in that case, even if later revisions have advanced.
    if exists (
      select 1 from crm_source_recovery.operation o
      where o.id = p_operation and o.revision = p_revision + 1
        and (o.generation, o.previous_receipt) = (p_generation, p_previous_receipt)
        and array(select e.source_token from crm_source_recovery.erasure e
                  where e.operation_id = o.id order by e.source_token)
          = array(select token from unnest(p_tokens) token order by token)
    ) then return false; end if;
    raise exception 'Source erasure revision or suspension changed';
  end if;
  insert into crm_source_recovery.operation (id, revision, generation, previous_receipt, expected_count, writer)
    values (p_operation, p_revision + 1, p_generation, p_previous_receipt, cardinality(p_tokens), pg_current_xact_id());
  insert into crm_source_recovery.erasure (source_token, operation_id)
    select token, p_operation from unnest(p_tokens) token;
  return true;
end
$$;

create function crm_source_recovery.verify_erasure()
returns trigger language plpgsql set search_path = pg_catalog as $$
begin
  if new.expected_count <> (
    select count(*) from crm_source_recovery.erasure
    where operation_id = new.id and observed
  ) then raise exception 'Source erasure did not match intent'; end if;
  -- Transaction IDs belong to one PostgreSQL cluster and may repeat after a
  -- logical restore. A committed operation never retains a write permit.
  update crm_source_recovery.operation set writer = null where id = new.id;
  return null;
end
$$;
create constraint trigger verify_erasure after insert on crm_source_recovery.operation
  deferrable initially deferred for each row execute function crm_source_recovery.verify_erasure();

-- Owner only, during isolated recovery and only for an externally confirmed
-- result. A backup can predate the creation of a source subsequently erased.
create function crm_source_recovery.confirm_restored_absence(p_operation uuid)
returns bigint language plpgsql set search_path = pg_catalog as $$
declare
  v_count bigint;
begin
  if not exists (
    select 1 from crm_source_recovery.operation o
    join crm_source_recovery.checkpoint c on c.singleton and c.suspended and c.receipt = o.id
    where o.id = p_operation and o.writer = pg_current_xact_id_if_assigned()
  ) then raise exception 'Source erasure replay is not staged'; end if;
  lock table public.leads, public.archived_leads in share row exclusive mode;
  with present as materialized (
    select crm_source_recovery.source_key(id, created_at) as token from public.leads
    union all
    select crm_source_recovery.source_key(id, original_created_at) from public.archived_leads
  )
  update crm_source_recovery.erasure e set observed = true
    where e.operation_id = p_operation and not e.observed
      and not exists (select 1 from present p where p.token = e.source_token);
  get diagnostics v_count = row_count;
  return v_count;
end
$$;

create function crm_source_recovery.guard_source()
returns trigger language plpgsql security definer set search_path = pg_catalog as $$
declare
  v_token text;
begin
  -- FOR SHARE prevents an operation which started while disarmed from
  -- committing an uncaptured delete after the protection is armed.
  if not coalesce((select armed from crm_source_recovery.checkpoint where singleton for share), true) then
    if tg_op = 'DELETE' then return old; end if;
    if tg_op = 'UPDATE' then return new; end if;
    return null;
  end if;
  if tg_op = 'TRUNCATE' then raise exception 'Source truncation is blocked'; end if;
  if tg_op = 'UPDATE' then raise exception 'Source provenance is immutable'; end if;

  if tg_table_name = 'leads' then
    v_token := crm_source_recovery.source_key(old.id, old.created_at);
    if old.created_at < transaction_timestamp() - interval '3 years' and exists (
      select 1 from public.archived_leads a
      join public.campaigns c on c.id = old.campaign_id and c.merchant_id = a.merchant_id
      where a.id = old.id
        and (a.campaign_id, a.original_created_at, a.first_name, a.email, a.phone,
             a.marketing_consent, a.consent_timestamp, a.prize_id, a.status,
             a.action_confirmed, a.redemption_code, a.reward_available_at,
             a.reward_expires_at, a.redeemed_at, a.purchase_verified)
          is not distinct from
            (old.campaign_id, old.created_at, old.first_name, old.email, old.phone,
             old.marketing_consent, old.consent_timestamp, old.prize_id, old.status,
             old.action_confirmed, old.redemption_code, old.reward_available_at,
             old.reward_expires_at, old.redeemed_at, old.purchase_verified)
      for share of a
    ) then return old; end if;
  else
    v_token := crm_source_recovery.source_key(old.id, old.original_created_at);
  end if;

  update crm_source_recovery.erasure e set observed = true
    from crm_source_recovery.operation o
    join crm_source_recovery.checkpoint c on c.singleton and c.suspended and c.receipt = o.id
    where o.writer = pg_current_xact_id()
      and e.operation_id = o.id and e.source_token = v_token;
  if not found then raise exception 'Source erasure requires a staged intent'; end if;
  return old;
end
$$;

create trigger crm_guard_lead_delete after delete on public.leads
  for each row execute function crm_source_recovery.guard_source();
create trigger crm_guard_archive_delete after delete on public.archived_leads
  for each row execute function crm_source_recovery.guard_source();
create trigger crm_guard_lead_provenance before update of id, created_at on public.leads
  for each row when ((old.id, old.created_at) is distinct from (new.id, new.created_at))
  execute function crm_source_recovery.guard_source();
create trigger crm_guard_archive_provenance before update of id, original_created_at on public.archived_leads
  for each row when ((old.id, old.original_created_at) is distinct from (new.id, new.original_created_at))
  execute function crm_source_recovery.guard_source();
create trigger crm_guard_lead_truncate before truncate on public.leads
  for each statement execute function crm_source_recovery.guard_source();
create trigger crm_guard_archive_truncate before truncate on public.archived_leads
  for each statement execute function crm_source_recovery.guard_source();

revoke all on all functions in schema crm_source_recovery from public, anon, authenticated, service_role;
grant execute on function
  crm_source_recovery.source_key(text, timestamptz),
  crm_source_recovery.segment_state(text, text, uuid, bigint, uuid, timestamptz),
  crm_source_recovery.lock_segment(text, text, uuid, bigint, uuid, timestamptz),
  crm_source_recovery.source_erased(text) to service_role;

-- A concurrent first participation must either precede this check or fail its
-- foreign key after the campaign is gone. Keep the existing merchant scope.
create function public.delete_empty_campaign_1098(p_campaign_id text, p_merchant_id text)
returns text language plpgsql set search_path = pg_catalog as $$
begin
  if current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Campaign deletion requires read committed';
  end if;
  perform 1 from public.campaigns c
    where c.id = p_campaign_id and (p_merchant_id is null or c.merchant_id = p_merchant_id)
    for update;
  if not found then return 'missing'; end if;
  if exists (select 1 from public.leads where campaign_id = p_campaign_id)
    or exists (select 1 from public.archived_leads where campaign_id = p_campaign_id)
    or exists (select 1 from public.campaign_events where campaign_id = p_campaign_id
               and event_type in ('game_played', 'prize_won', 'prize_redeemed'))
    or exists (select 1 from public.archived_campaign_events where campaign_id = p_campaign_id
               and event_type in ('game_played', 'prize_won', 'prize_redeemed')) then
    return 'has_history';
  end if;
  delete from public.campaigns where id = p_campaign_id;
  return 'deleted';
end
$$;
revoke all on function public.delete_empty_campaign_1098(text, text) from public, anon, authenticated;
grant execute on function public.delete_empty_campaign_1098(text, text) to service_role;

commit;
