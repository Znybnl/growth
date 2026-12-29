begin;
set local search_path = pg_catalog, public;

-- No matching against CRM addresses or historical leads. Composite keys enforce
-- the same workspace and scope on both ends of this private association.
create table public.loyalty_identity_contacts_1058 (
 workspace_id text not null,
 scope_id uuid not null,
 identity_id uuid not null,
 contact_id uuid not null,
 primary key (workspace_id, scope_id, identity_id),
 unique (workspace_id, scope_id, contact_id),
 foreign key (workspace_id, scope_id, identity_id)
   references public.loyalty_identities(workspace_id, scope_id, id) on delete restrict,
 foreign key (workspace_id, scope_id, contact_id)
   references public.crm_contacts(workspace_id, scope_id, id) on delete restrict
);
alter table public.loyalty_identity_contacts_1058 enable row level security;
revoke all on public.loyalty_identity_contacts_1058 from public, anon, authenticated, service_role;
grant select on public.loyalty_identity_contacts_1058 to service_role;

-- The original challenge consumer verifies the code and upserts the identity.
-- A trigger attached only to that upsert is insufficient because service_role
-- can also write identities directly. Instead provision in the consumer itself.
create or replace function public.consume_loyalty_challenge(p_id uuid, p_scope uuid, p_digest text, p_session_digest text)
returns boolean language plpgsql security definer set search_path = public, pg_catalog as $$
declare c public.loyalty_challenges%rowtype; v_identity uuid; v_contact uuid;
begin
  select * into c from public.loyalty_challenges where id = p_id and scope_id = p_scope for update;
  if not found or c.consumed_at is not null or c.expires_at <= now() or c.attempts >= 5 then return false; end if;
  update public.loyalty_challenges set attempts = attempts + 1 where id = p_id;
  if c.code_digest <> p_digest then return false; end if;
  if not exists (select 1 from public.customer_scopes where id = c.scope_id and workspace_id = c.workspace_id and status = 'active') then return false; end if;
  update public.loyalty_challenges set consumed_at = now() where id = p_id;
  -- The upsert row lock serializes different verified challenges for this identity.
  insert into public.loyalty_identities(workspace_id, scope_id, email)
    values(c.workspace_id, c.scope_id, c.email)
    on conflict (scope_id, email) do update set email = excluded.email
    returning id into v_identity;
  if not exists (select 1 from public.loyalty_identity_contacts_1058
                 where workspace_id = c.workspace_id and scope_id = c.scope_id and identity_id = v_identity) then
    insert into public.crm_contacts(workspace_id, scope_id)
      values(c.workspace_id, c.scope_id) returning id into v_contact;
    insert into public.loyalty_identity_contacts_1058(workspace_id, scope_id, identity_id, contact_id)
      values(c.workspace_id, c.scope_id, v_identity, v_contact);
  end if;
  insert into public.loyalty_sessions(token_digest, workspace_id, scope_id, identity_id, expires_at)
    values(p_session_digest, c.workspace_id, c.scope_id, v_identity, now() + interval '30 days');
  return true;
end $$;
revoke all on function public.consume_loyalty_challenge(uuid, uuid, text, text) from public, anon, authenticated, service_role;
grant execute on function public.consume_loyalty_challenge(uuid, uuid, text, text) to service_role;
commit;
