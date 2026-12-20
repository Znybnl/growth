begin;
set local search_path = pg_catalog, public;

-- Opaque keyed tokens only; neither source identifiers nor addresses are stored.
create table public.crm_erasure_journal_head (
  singleton boolean primary key default true check (singleton),
  revision bigint not null default 0 check (revision >= 0)
);
insert into public.crm_erasure_journal_head(singleton,revision) values (true,0);

create table public.crm_erasure_journal (
  revision bigint primary key check (revision > 0),
  workspace_id text not null,
  scope_id uuid not null,
  source_token text not null check (source_token ~ '^[0-9a-f]{64}$'),
  identity_token text not null check (identity_token ~ '^[0-9a-f]{64}$'),
  recorded_at timestamptz not null default clock_timestamp(),
  constraint crm_erasure_journal_scope_fk_1038 foreign key (workspace_id, scope_id)
    references public.customer_scopes(workspace_id,id) on delete restrict,
  constraint crm_erasure_journal_unique_1038 unique (workspace_id,scope_id,source_token,identity_token)
);

alter table public.crm_erasure_journal_head enable row level security;
alter table public.crm_erasure_journal enable row level security;
revoke all on public.crm_erasure_journal_head, public.crm_erasure_journal from public, anon, authenticated, service_role;
grant select on public.crm_erasure_journal_head, public.crm_erasure_journal to service_role;

-- Serializes appends and refuses stale checkpoints; no direct mutation grants.
create function public.append_crm_erasure_1038(
  p_expected bigint, p_workspace_id text, p_scope_id uuid, p_source_token text, p_identity_token text
) returns bigint language plpgsql security definer set search_path = pg_catalog, public as $$
declare current_revision bigint;
begin
  select revision into current_revision from public.crm_erasure_journal_head where singleton for update;
  if current_revision is null or p_expected is distinct from current_revision then
    raise exception 'Journal version conflict' using errcode = '40001';
  end if;
  insert into public.crm_erasure_journal(revision,workspace_id,scope_id,source_token,identity_token)
    values(current_revision + 1,p_workspace_id,p_scope_id,p_source_token,p_identity_token);
  update public.crm_erasure_journal_head set revision=current_revision + 1 where singleton;
  return current_revision + 1;
end $$;
revoke all on function public.append_crm_erasure_1038(bigint,text,uuid,text,text) from public, anon, authenticated;
grant execute on function public.append_crm_erasure_1038(bigint,text,uuid,text,text) to service_role;
commit;
