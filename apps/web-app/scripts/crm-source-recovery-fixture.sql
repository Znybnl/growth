-- Executed only by the disposable PostgreSQL recipe. No migration or API.
create schema crm_source_recovery_fixture;
revoke all on schema crm_source_recovery_fixture from public, anon, authenticated;
grant usage on schema crm_source_recovery_fixture to service_role;

create table crm_source_recovery_fixture.checkpoint (
  singleton boolean primary key check (singleton),
  generation uuid not null,
  revision bigint not null check (revision >= 0),
  receipt uuid not null
);
create table crm_source_recovery_fixture.coverage (
  workspace_id text not null,
  segment text not null check (segment in ('leads', 'archives')),
  primary key (workspace_id, segment)
);
create table crm_source_recovery_fixture.erasure (
  source_token text primary key check (source_token ~ '^[0-9a-f]{64}$'),
  revision bigint not null unique check (revision > 0)
);
create table crm_source_recovery_fixture.historical_row (
  id text not null,
  workspace_id text not null,
  segment text not null,
  source_token text,
  email text not null,
  primary key (workspace_id, segment, id)
);

alter table crm_source_recovery_fixture.checkpoint enable row level security;
alter table crm_source_recovery_fixture.coverage enable row level security;
alter table crm_source_recovery_fixture.erasure enable row level security;
alter table crm_source_recovery_fixture.historical_row enable row level security;
revoke all on all tables in schema crm_source_recovery_fixture
  from public, anon, authenticated, service_role;
grant select on crm_source_recovery_fixture.historical_row to service_role;

-- Only a trusted server can supply a verified, current lease. The SQL
-- comparison and the source read must use the same statement snapshot.
create function crm_source_recovery_fixture.segment_state(
  p_workspace_id text, p_segment text, p_generation uuid,
  p_revision bigint, p_receipt uuid, p_expires_at timestamptz
) returns text language sql stable security definer set search_path = pg_catalog as $$
  select case
    when p_expires_at is null or not isfinite(p_expires_at)
      or p_expires_at <= statement_timestamp() then 'unavailable'
    when not exists (
      select 1 from crm_source_recovery_fixture.checkpoint c
      where c.singleton and c.generation = p_generation
        and c.revision = p_revision and c.receipt = p_receipt
    ) then 'unavailable'
    when not exists (
      select 1 from crm_source_recovery_fixture.coverage c
      where c.workspace_id = p_workspace_id and c.segment = p_segment
    ) then 'uncovered'
    else 'ready'
  end
$$;

-- source_token is derived from immutable provenance, before any address grouping.
create function crm_source_recovery_fixture.source_erased(p_source_token text)
returns boolean language sql stable security definer set search_path = pg_catalog as $$
  select case
    when p_source_token ~ '^[0-9a-f]{64}$' then exists (
      select 1 from crm_source_recovery_fixture.erasure e
      where e.source_token = p_source_token
    )
    else null
  end
$$;

revoke all on all functions in schema crm_source_recovery_fixture
  from public, anon, authenticated, service_role;
grant execute on function
  crm_source_recovery_fixture.segment_state(text, text, uuid, bigint, uuid, timestamptz),
  crm_source_recovery_fixture.source_erased(text) to service_role;
