-- Snapshot de #1043 au commit 696c9f7 ; objet de test, jamais une migration.
create table public.crm_history_links_1038 (
  workspace_id text not null,
  scope_id uuid not null,
  source_id text not null unique,
  source_token text not null check (source_token ~ '^[0-9a-f]{64}$'),
  identity_token text not null check (identity_token ~ '^[0-9a-f]{64}$'),
  location_id text not null,
  occurred_at timestamptz not null,
  contact_id uuid not null unique,
  primary key (workspace_id, scope_id, source_id),
  unique (workspace_id, scope_id, source_token),
  unique (workspace_id, scope_id, identity_token),
  foreign key (workspace_id, scope_id, contact_id)
    references public.crm_contacts(workspace_id, scope_id, id) on delete restrict
);
alter table public.crm_history_links_1038 enable row level security;
revoke all on public.crm_history_links_1038 from public, anon, authenticated, service_role;
grant select, insert, delete on public.crm_history_links_1038 to service_role;
