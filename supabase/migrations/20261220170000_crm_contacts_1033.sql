begin;
set local search_path = public, pg_catalog;

-- Empty additive foundation: no legacy data is read, imported or linked.
create table public.crm_contacts (
  id uuid primary key default gen_random_uuid(),
  workspace_id text not null,
  scope_id uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint crm_contacts_scope_fk_1033 foreign key (workspace_id, scope_id)
    references public.customer_scopes(workspace_id, id) on delete restrict,
  constraint crm_contacts_scope_id_1033 unique (workspace_id, scope_id, id)
);

create table public.crm_contact_points (
  id uuid primary key default gen_random_uuid(),
  workspace_id text not null,
  scope_id uuid not null,
  contact_id uuid not null,
  kind text not null check (kind in ('email')),
  value text not null check (length(btrim(value)) between 1 and 320),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint crm_contact_points_contact_fk_1033 foreign key (workspace_id, scope_id, contact_id)
    references public.crm_contacts(workspace_id, scope_id, id) on delete restrict
);

create index crm_contacts_scope_1033_idx on public.crm_contacts(workspace_id, scope_id);
create index crm_contact_points_contact_1033_idx on public.crm_contact_points(workspace_id, scope_id, contact_id);

alter table public.crm_contacts enable row level security;
alter table public.crm_contact_points enable row level security;
revoke all on public.crm_contacts, public.crm_contact_points from public, anon, authenticated;
grant select, insert, update, delete on public.crm_contacts, public.crm_contact_points to service_role;
commit;
