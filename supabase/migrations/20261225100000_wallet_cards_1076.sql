begin;
set local search_path = pg_catalog, public;

-- Opaque references are stored only as digests; provider credentials, device
-- tokens and loyalty balances do not belong in this association table.
create table public.wallet_cards_1076 (
 id uuid primary key default gen_random_uuid(),
 workspace_id text not null,
 scope_id uuid not null,
 identity_id uuid not null,
 program_id uuid not null,
 provider text not null check (provider in ('apple', 'google')),
 reference_digest text not null unique check (reference_digest ~ '^[0-9a-f]{64}$'),
 created_at timestamptz not null default now(),
 revoked_at timestamptz,
 check (revoked_at is null or revoked_at >= created_at),
 foreign key (workspace_id, scope_id, identity_id)
   references public.loyalty_identity_contacts_1058(workspace_id, scope_id, identity_id) on delete restrict,
 foreign key (workspace_id, scope_id, program_id)
   references public.loyalty_programs_1051(workspace_id, scope_id, id) on delete restrict
);
create unique index wallet_cards_one_active_1076 on public.wallet_cards_1076
 (workspace_id, scope_id, identity_id, program_id, provider) where revoked_at is null;
alter table public.wallet_cards_1076 enable row level security;
revoke all on public.wallet_cards_1076 from public, anon, authenticated, service_role;
commit;
