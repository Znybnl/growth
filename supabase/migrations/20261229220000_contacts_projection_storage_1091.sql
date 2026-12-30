begin;
set local search_path = pg_catalog, public;

-- Empty, private derived storage. It creates no CRM identity and is not a
-- reader, worker, erasure witness or authorization to expose a source.
create table public.contacts_projection_groups_1091 (
  workspace_id text not null,
  location_id text not null,
  group_key text not null,
  email text,
  first_name text,
  first_source_at timestamptz not null,
  last_source_at timestamptz not null,
  source_count bigint not null check (source_count > 0),
  participation_count bigint not null check (participation_count >= 0),
  prize_count bigint not null check (prize_count >= 0),
  representative_id text,
  first_participation_at timestamptz,
  last_participation_at timestamptz,
  primary key(workspace_id,location_id,group_key)
);
create index contacts_projection_groups_recent_1091 on public.contacts_projection_groups_1091(workspace_id,location_id,last_source_at desc,group_key);
create index contacts_projection_groups_name_1091 on public.contacts_projection_groups_1091(workspace_id,location_id,lower(first_name),group_key);
create table public.contacts_projection_sources_1091 (
  workspace_id text not null,
  location_id text not null,
  source_kind text not null check (source_kind in ('lead','crm')),
  source_id text not null,
  group_key text not null,
  source_revision bigint not null check (source_revision > 0),
  source_at timestamptz not null,
  first_name text,
  email text,
  primary key(workspace_id,location_id,source_kind,source_id)
);
create index contacts_projection_sources_group_1091 on public.contacts_projection_sources_1091(workspace_id,location_id,group_key,source_at desc,source_id);
create index contacts_projection_sources_lead_1091 on public.contacts_projection_sources_1091(source_id) where source_kind='lead';
create table public.contacts_projection_receipts_1091 (
  workspace_id text not null,
  location_id text not null,
  event_id text not null,
  primary key(workspace_id,location_id,event_id)
);
create table public.contacts_projection_state_1091 (
  workspace_id text not null,
  location_id text not null,
  segment text not null check (segment in ('leads','crm')),
  state text not null check (state in ('building','ready','stale','blocked')),
  updated_at timestamptz not null default clock_timestamp(),
  primary key(workspace_id,location_id,segment)
);
alter table public.contacts_projection_groups_1091 enable row level security;
alter table public.contacts_projection_sources_1091 enable row level security;
alter table public.contacts_projection_receipts_1091 enable row level security;
alter table public.contacts_projection_state_1091 enable row level security;
revoke all on public.contacts_projection_groups_1091,public.contacts_projection_sources_1091,
  public.contacts_projection_receipts_1091,public.contacts_projection_state_1091 from public,anon,authenticated,service_role;
commit;
