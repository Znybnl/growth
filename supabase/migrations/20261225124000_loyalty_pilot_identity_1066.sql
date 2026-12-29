begin;
set local search_path=pg_catalog,public;

-- All affected sites must be explicitly entitled; suspension only permits
-- an already authenticated customer to read previously acquired rights.
create function public.loyalty_pilot_public_scope_1066(p_scope uuid,p_read_only boolean)
returns boolean language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare w text; site text; n integer:=0;
begin
 if p_scope is null or p_read_only is null then return false; end if;
 select workspace_id into w from public.customer_scopes where id=p_scope and status='active' for update;
 if not found then return false; end if;
 if not p_read_only then return public.loyalty_pilot_scope_allowed_1066(w,p_scope); end if;
 for site in select x from (
  select location_id x from public.customer_scope_locations where workspace_id=w and scope_id=p_scope
  union select location_id x from public.loyalty_program_sites_1051 where workspace_id=w and scope_id=p_scope
  union select location_id x from public.loyalty_stamps_1051 where workspace_id=w and scope_id=p_scope
  union select location_id x from public.loyalty_reward_redemptions_1062 where workspace_id=w and scope_id=p_scope
 ) sites order by x loop
   n:=n+1;
   if not public.loyalty_pilot_site_allowed_1066(w,p_scope,site,true) then return false; end if;
 end loop;
 return n>0;
end $$;
revoke all on function public.loyalty_pilot_public_scope_1066(uuid,boolean) from public,anon,authenticated,service_role;
grant execute on function public.loyalty_pilot_public_scope_1066(uuid,boolean) to service_role;

create or replace function public.issue_loyalty_challenge(p_id uuid, p_scope uuid, p_email text, p_digest text)
returns boolean language plpgsql security definer set search_path = public, pg_catalog as $$
declare v_workspace text;
begin
  select workspace_id into v_workspace from public.customer_scopes where id=p_scope and status='active';
  if v_workspace is null or not public.loyalty_pilot_scope_allowed_1066(v_workspace,p_scope) then return false; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_scope::text, 1049));
  select workspace_id into v_workspace from public.customer_scopes where id = p_scope and status = 'active';
  if v_workspace is null then return false; end if;
  if (select count(*) from public.loyalty_challenges where scope_id = p_scope and email = p_email and created_at > now() - interval '1 hour') >= 3
     or (select count(*) from public.loyalty_challenges where scope_id = p_scope and created_at > now() - interval '1 hour') >= 100 then
    return false;
  end if;
  update public.loyalty_challenges set consumed_at = now() where scope_id = p_scope and email = p_email and consumed_at is null;
  insert into public.loyalty_challenges(id, workspace_id, scope_id, email, code_digest, expires_at)
    values(p_id, v_workspace, p_scope, p_email, p_digest, now() + interval '10 minutes');
  return true;
end $$;

create or replace function public.consume_loyalty_challenge(p_id uuid, p_scope uuid, p_digest text, p_session_digest text)
returns boolean language plpgsql security definer set search_path = public, pg_catalog as $$
declare c public.loyalty_challenges%rowtype; v_identity uuid; v_contact uuid; v_workspace text;
begin
  select workspace_id into v_workspace from public.customer_scopes where id=p_scope and status='active';
  if v_workspace is null or not public.loyalty_pilot_scope_allowed_1066(v_workspace,p_scope) then return false; end if;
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
-- Direct table writes must not bypass issuance/consumption. Logout retains
-- only the existing ability to mark a session revoked.
revoke insert,update,delete on public.loyalty_identities,public.loyalty_challenges,public.loyalty_sessions from service_role;
grant update(revoked_at) on public.loyalty_sessions to service_role;
commit;
