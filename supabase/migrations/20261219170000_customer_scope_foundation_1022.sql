begin;
set local search_path = public, extensions, pg_catalog;

-- GiST enforces non-overlapping historical assignments even under concurrency.
create extension if not exists btree_gist;

-- A composite FK must prove that a site belongs to the same workspace.
create unique index merchants_workspace_id_id_1022_idx
  on public.merchants (workspace_id, id);

create table public.customer_scopes (
  id uuid primary key default gen_random_uuid(),
  workspace_id text not null references public.merchant_workspaces(id) on delete restrict,
  display_name text not null check (length(btrim(display_name)) > 0),
  legal_controller_label text not null check (length(btrim(legal_controller_label)) > 0),
  privacy_notice_url text,
  time_zone text not null default 'Europe/Paris',
  status text not null default 'draft' check (status in ('draft', 'active', 'archived')),
  verified_config_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint customer_scopes_active_verified_1022 check (status <> 'active' or verified_config_at is not null),
  constraint customer_scopes_workspace_id_id_1022 unique (workspace_id, id)
);

create table public.customer_scope_locations (
  id uuid primary key default gen_random_uuid(),
  workspace_id text not null,
  scope_id uuid not null,
  location_id text not null,
  valid_from timestamptz not null,
  valid_until timestamptz,
  created_at timestamptz not null default now(),
  constraint customer_scope_locations_period_1022 check (valid_until is null or valid_until > valid_from),
  constraint customer_scope_locations_scope_fk_1022 foreign key (workspace_id, scope_id)
    references public.customer_scopes(workspace_id, id) on delete restrict,
  constraint customer_scope_locations_site_fk_1022 foreign key (workspace_id, location_id)
    references public.merchants(workspace_id, id) on delete restrict,
  constraint customer_scope_locations_no_overlap_1022 exclude using gist
    (location_id with =, tstzrange(valid_from, valid_until, '[)') with &&)
);

create index customer_scopes_workspace_status_1022_idx on public.customer_scopes(workspace_id, status);
create index customer_scope_locations_scope_1022_idx on public.customer_scope_locations(workspace_id, scope_id);
create index customer_scope_locations_location_1022_idx on public.customer_scope_locations(workspace_id, location_id);

alter table public.customer_scopes enable row level security;
alter table public.customer_scope_locations enable row level security;
revoke all on public.customer_scopes, public.customer_scope_locations from public, anon, authenticated;
grant select, insert, update, delete on public.customer_scopes, public.customer_scope_locations to service_role;

-- No existing site, lead, membership or subscription is modified or assigned.
commit;
