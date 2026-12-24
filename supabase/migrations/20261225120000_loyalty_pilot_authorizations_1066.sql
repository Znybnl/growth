begin;
set local search_path = pg_catalog, public;

-- One explicit authorization per location; no existing merchant is enrolled.
-- Suspended retains entitlement for eventual customer read-only access. The
-- application and transactional guards are introduced separately; the table
-- alone must never be treated as an operational pilot control.
create table public.loyalty_pilot_authorizations_1066 (
  workspace_id text not null,
  scope_id uuid not null,
  location_id text not null,
  state text not null default 'suspended' check (state in ('active', 'suspended', 'revoked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (workspace_id, scope_id, location_id),
  foreign key (workspace_id, scope_id) references public.customer_scopes(workspace_id, id) on delete restrict,
  foreign key (workspace_id, location_id) references public.merchants(workspace_id, id) on delete restrict
);
alter table public.loyalty_pilot_authorizations_1066 enable row level security;
revoke all on public.loyalty_pilot_authorizations_1066 from public, anon, authenticated, service_role;
comment on table public.loyalty_pilot_authorizations_1066 is
  'Private pilot authorization foundation. No automatic enrollment; no direct application grants.';
commit;
