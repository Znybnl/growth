begin;

-- Empty, private storage only. The caller must enforce authorization and
-- perform issuance, reissue and acceptance in transactions before exposure.
create unique index merchants_workspace_id_id_1048
  on public.merchants (workspace_id, id);

create table public.merchant_team_invitations (
  id uuid primary key default gen_random_uuid(),
  workspace_id text not null references public.merchant_workspaces(id),
  issued_by text references public.merchant_users(id) on delete set null,
  email text not null check (length(email) between 3 and 320 and email = lower(btrim(email))),
  role text not null check (role in ('admin', 'manager', 'cashier', 'analyst')),
  token_digest text not null unique check (token_digest ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  accepted_at timestamptz,
  revoked_at timestamptz,
  constraint team_invitations_expiry_1048 check (expires_at = created_at + interval '7 days'),
  constraint team_invitations_terminal_1048 check (accepted_at is null or revoked_at is null),
  constraint team_invitations_workspace_id_1048 unique (workspace_id, id)
);

-- Reissue must revoke the prior row and insert the replacement atomically.
create unique index team_invitations_one_pending_1048
  on public.merchant_team_invitations (workspace_id, email)
  where accepted_at is null and revoked_at is null;

create table public.merchant_team_invitation_locations (
  workspace_id text not null,
  invitation_id uuid not null,
  merchant_id text not null,
  primary key (invitation_id, merchant_id),
  foreign key (workspace_id, invitation_id)
    references public.merchant_team_invitations(workspace_id, id) on delete cascade,
  foreign key (workspace_id, merchant_id)
    references public.merchants(workspace_id, id)
);

-- Explicit identity bindings are created only when a new invited merchant
-- identity is provisioned. Existing merchant identities are never re-linked.
create table public.merchant_team_auth_links (
  auth_user_id uuid primary key references auth.users(id) on delete cascade,
  merchant_user_id text not null unique references public.merchant_users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.merchant_team_invitations enable row level security;
alter table public.merchant_team_invitation_locations enable row level security;
alter table public.merchant_team_auth_links enable row level security;
revoke all on public.merchant_team_invitations, public.merchant_team_invitation_locations from public, anon, authenticated;
revoke all on public.merchant_team_auth_links from public, anon, authenticated, service_role;
grant select, insert, update, delete on public.merchant_team_invitations, public.merchant_team_invitation_locations to service_role;
grant select on public.merchant_team_auth_links to service_role;

-- Service-only: the server supplies a freshly verified Auth-linked actor ID.
-- Lock the membership and serialize competing issuance for this recipient.
create function public.issue_team_invitation_1048(
  p_actor text, p_workspace text, p_email text, p_role text,
  p_locations text[], p_digest text
) returns uuid
language plpgsql security definer set search_path = pg_catalog, public
as $$
declare
  v_actor record;
  v_user_email text;
  v_id uuid;
  v_now timestamptz := clock_timestamp();
begin
  if p_actor is null or p_workspace is null or p_email is null or p_email <> lower(btrim(p_email)) or
     length(p_email) not between 3 and 320 or p_role not in ('admin','manager','cashier','analyst') or
     p_locations is null or cardinality(p_locations) = 0 or cardinality(p_locations) > 100 or
     p_digest is null or p_digest !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid invitation' using errcode = '22023';
  end if;
  select m.id, m.role, m.status into v_actor
    from public.merchant_workspace_memberships m
    where m.workspace_id = p_workspace and m.merchant_user_id = p_actor for update;
  if not found or v_actor.status <> 'active' or v_actor.role not in ('owner','admin') or
     (v_actor.role = 'admin' and p_role = 'admin') then
    raise exception 'Invitation denied' using errcode = '42501';
  end if;
  select lower(btrim(email)) into v_user_email from public.merchant_users where id = p_actor;
  if v_user_email is null or v_user_email = p_email then
    raise exception 'Invitation denied' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_workspace || chr(31) || p_email, 1048));
  -- Existing memberships, including suspended ones, are never changed by an invitation.
  if exists (select 1 from public.merchant_users u join public.merchant_workspace_memberships m
    on m.merchant_user_id = u.id and m.workspace_id = p_workspace where lower(btrim(u.email)) = p_email) then
    raise exception 'Invitation denied' using errcode = '42501';
  end if;
  -- Hold the proofs until commit so deletion/archiving cannot race issuance.
  perform 1 from public.merchant_membership_locations ml join public.merchants l on l.id = ml.merchant_id
    where ml.membership_id = v_actor.id and l.id = any(p_locations) for share of ml, l;
  if (select count(distinct site)::int from unnest(p_locations) as site) <> cardinality(p_locations) or
     exists (select 1 from unnest(p_locations) as site
       where site is null or not exists (
         select 1 from public.merchants l join public.merchant_membership_locations ml on ml.merchant_id = l.id
         where l.id = site and l.workspace_id = p_workspace and l.location_status = 'active'
           and ml.membership_id = v_actor.id)) then
    raise exception 'Invitation denied' using errcode = '42501';
  end if;
  -- Reissuance modifies the previous invitation too: its entire site scope
  -- must remain within the actor's explicit permissions.
  perform 1 from public.merchant_team_invitations i
    where i.workspace_id = p_workspace and i.email = p_email and i.accepted_at is null and i.revoked_at is null for update;
  perform 1 from public.merchant_team_invitations i join public.merchant_team_invitation_locations il on il.invitation_id = i.id
    join public.merchant_membership_locations ml on ml.merchant_id = il.merchant_id and ml.membership_id = v_actor.id
    join public.merchants l on l.id = il.merchant_id and l.workspace_id = il.workspace_id
    where i.workspace_id = p_workspace and i.email = p_email and i.accepted_at is null and i.revoked_at is null
    for share of il, ml, l;
  if exists (select 1 from public.merchant_team_invitations i
    where i.workspace_id = p_workspace and i.email = p_email and i.accepted_at is null and i.revoked_at is null
      and ((v_actor.role = 'admin' and i.role = 'admin') or
        not exists (select 1 from public.merchant_team_invitation_locations il where il.invitation_id = i.id) or
        exists (select 1 from public.merchant_team_invitation_locations il where il.invitation_id = i.id and not exists (
          select 1 from public.merchant_membership_locations ml join public.merchants l on l.id = ml.merchant_id
          where ml.membership_id = v_actor.id and l.id = il.merchant_id and l.workspace_id = p_workspace)))) then
    raise exception 'Invitation denied' using errcode = '42501';
  end if;
  update public.merchant_team_invitations set revoked_at = v_now
    where workspace_id = p_workspace and email = p_email and accepted_at is null and revoked_at is null;
  insert into public.merchant_team_invitations(workspace_id,issued_by,email,role,token_digest,created_at,expires_at)
    values (p_workspace,p_actor,p_email,p_role,p_digest,v_now,v_now + interval '7 days') returning id into v_id;
  insert into public.merchant_team_invitation_locations(workspace_id,invitation_id,merchant_id)
    select p_workspace,v_id,site from unnest(p_locations) as site;
  return v_id;
end;
$$;
revoke all on function public.issue_team_invitation_1048(text,text,text,text,text[],text) from public, anon, authenticated;
grant execute on function public.issue_team_invitation_1048(text,text,text,text,text[],text) to service_role;

-- Token-bound lookup for the server-side Auth verification flow.
create function public.team_invitation_email_1048(p_invitation uuid, p_digest text)
returns text language sql security definer set search_path = pg_catalog, public
as $$
  select email from public.merchant_team_invitations
  where id=p_invitation and token_digest=p_digest and accepted_at is null and revoked_at is null
    and created_at<=clock_timestamp() and expires_at>clock_timestamp();
$$;
revoke all on function public.team_invitation_email_1048(uuid,text) from public, anon, authenticated;
grant execute on function public.team_invitation_email_1048(uuid,text) to service_role;

create function public.revoke_team_invitation_1048(p_actor text, p_workspace text, p_invitation uuid)
returns boolean language plpgsql security definer set search_path = pg_catalog, public
as $$
declare v_actor record; v_inv public.merchant_team_invitations%rowtype; v_email text;
begin
  select id,role,status into v_actor from public.merchant_workspace_memberships
    where workspace_id = p_workspace and merchant_user_id = p_actor for update;
  if not found or v_actor.status <> 'active' or v_actor.role not in ('owner','admin') then
    raise exception 'Invitation unavailable' using errcode = '42501';
  end if;
  select * into v_inv from public.merchant_team_invitations
    where id = p_invitation and workspace_id = p_workspace for update;
  if not found or v_inv.accepted_at is not null or v_inv.revoked_at is not null or
    (v_actor.role = 'admin' and v_inv.role = 'admin') then
    raise exception 'Invitation unavailable' using errcode = '42501';
  end if;
  select lower(btrim(email)) into v_email from public.merchant_users where id = p_actor;
  if v_email is null or v_email = v_inv.email then
    raise exception 'Invitation unavailable' using errcode = '42501';
  end if;
  perform 1 from public.merchant_team_invitation_locations il
    join public.merchant_membership_locations ml on ml.merchant_id = il.merchant_id and ml.membership_id = v_actor.id
    join public.merchants l on l.id = il.merchant_id and l.workspace_id = il.workspace_id
    where il.invitation_id = v_inv.id for share of il, ml, l;
  if not exists (select 1 from public.merchant_team_invitation_locations where invitation_id = v_inv.id) or
     exists (select 1 from public.merchant_team_invitation_locations il where il.invitation_id = v_inv.id and not exists (
       select 1 from public.merchant_membership_locations ml join public.merchants l on l.id = ml.merchant_id
       where ml.membership_id = v_actor.id and l.id = il.merchant_id and l.workspace_id = p_workspace)) then
    raise exception 'Invitation unavailable' using errcode = '42501';
  end if;
  update public.merchant_team_invitations set revoked_at = clock_timestamp() where id = v_inv.id;
  return true;
end;
$$;
revoke all on function public.revoke_team_invitation_1048(text,text,uuid) from public, anon, authenticated;
grant execute on function public.revoke_team_invitation_1048(text,text,uuid) to service_role;

-- Service-only: the caller must verify the live Auth identity and its
-- confirmed email and securely bind it to p_user before invoking this RPC.
create function public.accept_team_invitation_1048(p_invitation uuid, p_digest text, p_user text)
returns text language plpgsql security definer set search_path = pg_catalog, public
as $$
declare
  v_inv public.merchant_team_invitations%rowtype;
  v_issuer record;
  v_email text;
  v_membership text;
  v_count integer;
begin
  select * into v_inv from public.merchant_team_invitations where id = p_invitation for update;
  if not found or p_digest is null or v_inv.token_digest <> p_digest or v_inv.accepted_at is not null or
     v_inv.revoked_at is not null or v_inv.expires_at <= clock_timestamp() or v_inv.created_at > clock_timestamp() then
    raise exception 'Invitation unavailable' using errcode = '42501';
  end if;
  select lower(btrim(email)) into v_email from public.merchant_users where id = p_user for share;
  if v_email is null or v_email <> v_inv.email or p_user = v_inv.issued_by then
    raise exception 'Invitation unavailable' using errcode = '42501';
  end if;
  select m.id, m.role, m.status into v_issuer from public.merchant_workspace_memberships m
    where m.workspace_id = v_inv.workspace_id and m.merchant_user_id = v_inv.issued_by for share;
  if not found or v_issuer.status <> 'active' or v_issuer.role not in ('owner','admin') or
     (v_issuer.role = 'admin' and v_inv.role = 'admin') then
    raise exception 'Invitation unavailable' using errcode = '42501';
  end if;
  perform 1 from public.merchant_team_invitation_locations il
    join public.merchants l on l.id = il.merchant_id and l.workspace_id = il.workspace_id
    join public.merchant_membership_locations ml on ml.merchant_id = l.id and ml.membership_id = v_issuer.id
    where il.invitation_id = v_inv.id for share of il, l, ml;
  select count(*) into v_count from public.merchant_team_invitation_locations where invitation_id = v_inv.id;
  if v_count = 0 or exists (
    select 1 from public.merchant_team_invitation_locations il
    where il.invitation_id = v_inv.id and not exists (
      select 1 from public.merchants l join public.merchant_membership_locations ml on ml.merchant_id = l.id
      where l.id = il.merchant_id and l.workspace_id = v_inv.workspace_id and l.location_status = 'active'
        and ml.membership_id = v_issuer.id)) then
    raise exception 'Invitation unavailable' using errcode = '42501';
  end if;
  if exists (select 1 from public.merchant_workspace_memberships where workspace_id = v_inv.workspace_id and merchant_user_id = p_user) then
    raise exception 'Invitation unavailable' using errcode = '42501';
  end if;
  v_membership := 'membership-' || gen_random_uuid()::text;
  insert into public.merchant_workspace_memberships(id,workspace_id,merchant_user_id,role,status,created_at)
    values (v_membership,v_inv.workspace_id,p_user,v_inv.role,'active',clock_timestamp());
  insert into public.merchant_membership_locations(membership_id,merchant_id)
    select v_membership,merchant_id from public.merchant_team_invitation_locations where invitation_id = v_inv.id;
  update public.merchant_team_invitations set accepted_at = clock_timestamp() where id = v_inv.id;
  return v_membership;
end;
$$;
revoke all on function public.accept_team_invitation_1048(uuid,text,text) from public, anon, authenticated;
grant execute on function public.accept_team_invitation_1048(uuid,text,text) to service_role;

-- Caller must supply the ID and confirmed email returned by Auth.getUser().
-- Never attach an existing merchant record based on email alone.
create function public.accept_new_team_invitation_1048(p_invitation uuid, p_digest text, p_auth_user uuid, p_email text)
returns text language plpgsql security definer set search_path = pg_catalog, public
as $$
declare v_inv public.merchant_team_invitations%rowtype; v_site text; v_user text; v_membership text;
begin
  select * into v_inv from public.merchant_team_invitations where id=p_invitation for update;
  if not found or p_auth_user is null or p_email is null or p_email <> lower(btrim(p_email)) or
    v_inv.email <> p_email or p_digest is null or v_inv.token_digest <> p_digest or
    v_inv.revoked_at is not null or v_inv.accepted_at is not null or
    v_inv.created_at > clock_timestamp() or v_inv.expires_at <= clock_timestamp() then
    raise exception 'Invitation unavailable' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('team-auth:' || p_email, 1048));
  if exists (select 1 from public.merchant_team_auth_links where auth_user_id=p_auth_user) or
     exists (select 1 from public.merchant_users where lower(btrim(email))=p_email) then
    raise exception 'Invitation unavailable' using errcode = '42501';
  end if;
  select merchant_id into v_site from public.merchant_team_invitation_locations
    where invitation_id=v_inv.id order by merchant_id limit 1;
  if v_site is null then raise exception 'Invitation unavailable' using errcode = '42501'; end if;
  v_user := 'user-' || gen_random_uuid()::text;
  insert into public.merchant_users(id,merchant_id,first_name,last_name,email,password_hash,created_at)
    values (v_user,v_site,'','',p_email,'supabase-auth-only',clock_timestamp());
  v_membership := public.accept_team_invitation_1048(p_invitation,p_digest,v_user);
  insert into public.merchant_team_auth_links(auth_user_id,merchant_user_id) values (p_auth_user,v_user);
  return v_membership;
end;
$$;
revoke all on function public.accept_new_team_invitation_1048(uuid,text,uuid,text) from public, anon, authenticated;
grant execute on function public.accept_new_team_invitation_1048(uuid,text,uuid,text) to service_role;

-- Service-only: all identity inputs are resolved from verified server state.
create function public.change_team_access_1048(
  p_actor text, p_workspace text, p_target text, p_action text, p_role text, p_locations text[]
) returns boolean language plpgsql security definer set search_path = pg_catalog, public
as $$
declare v_actor record; v_target record;
begin
  if p_actor is null or p_workspace is null or p_target is null or p_actor = p_target or
     p_action is null or p_action not in ('update','suspend','reactivate','revoke') then
    raise exception 'Access change denied' using errcode = '42501';
  end if;
  perform 1 from public.merchant_workspace_memberships
    where workspace_id = p_workspace and merchant_user_id in (p_actor,p_target)
    order by merchant_user_id for update;
  select id,role,status into v_actor from public.merchant_workspace_memberships
    where workspace_id = p_workspace and merchant_user_id = p_actor;
  select id,role,status into v_target from public.merchant_workspace_memberships
    where workspace_id = p_workspace and merchant_user_id = p_target;
  if v_actor.id is null or v_target.id is null or v_actor.status <> 'active' or
     v_actor.role not in ('owner','admin') or v_target.role not in ('admin','manager','cashier','analyst') or
     (v_actor.role = 'admin' and v_target.role = 'admin') then
    raise exception 'Access change denied' using errcode = '42501';
  end if;
  if p_action = 'update' then
    if p_role is null or p_role not in ('admin','manager','cashier','analyst') or
       (v_actor.role = 'admin' and p_role = 'admin') or p_locations is null or
       cardinality(p_locations) = 0 or cardinality(p_locations) > 100 or
       (select count(distinct site)::int from unnest(p_locations) site) <> cardinality(p_locations) then
      raise exception 'Access change denied' using errcode = '42501';
    end if;
  elsif p_role is not null or (p_locations is not null and cardinality(p_locations) <> 0) then
    raise exception 'Access change denied' using errcode = '42501';
  end if;
  perform 1 from public.merchant_membership_locations ml join public.merchants l on l.id = ml.merchant_id
    where ml.membership_id in (v_actor.id,v_target.id) for share of ml, l;
  if exists (select 1 from public.merchant_membership_locations target_site
    where target_site.membership_id = v_target.id and not exists (
      select 1 from public.merchant_membership_locations actor_site join public.merchants l on l.id = actor_site.merchant_id
      where actor_site.membership_id = v_actor.id and actor_site.merchant_id = target_site.merchant_id
        and l.workspace_id = p_workspace)) then
    raise exception 'Access change denied' using errcode = '42501';
  end if;
  if p_action = 'update' and exists (select 1 from unnest(p_locations) site where site is null or not exists (
    select 1 from public.merchant_membership_locations actor_site join public.merchants l on l.id = actor_site.merchant_id
    where actor_site.membership_id = v_actor.id and l.id = site and l.workspace_id = p_workspace and l.location_status = 'active')) then
    raise exception 'Access change denied' using errcode = '42501';
  end if;
  if p_action = 'update' then
    update public.merchant_workspace_memberships set role = p_role where id = v_target.id;
    delete from public.merchant_membership_locations where membership_id = v_target.id;
    insert into public.merchant_membership_locations(membership_id,merchant_id) select v_target.id,site from unnest(p_locations) site;
  elsif p_action = 'suspend' then
    update public.merchant_workspace_memberships set status = 'suspended' where id = v_target.id;
  elsif p_action = 'reactivate' then
    if v_target.status <> 'suspended' then raise exception 'Access change denied' using errcode = '42501'; end if;
    update public.merchant_workspace_memberships set status = 'active' where id = v_target.id;
  else
    delete from public.merchant_membership_locations where membership_id = v_target.id;
    delete from public.merchant_workspace_memberships where id = v_target.id;
  end if;
  return true;
end;
$$;
revoke all on function public.change_team_access_1048(text,text,text,text,text,text[]) from public, anon, authenticated;
grant execute on function public.change_team_access_1048(text,text,text,text,text,text[]) to service_role;

create function public.list_team_1048(p_actor text, p_workspace text, p_offset integer)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public
as $$
declare v_actor record;
begin
  select id,role,status into v_actor from public.merchant_workspace_memberships
    where workspace_id = p_workspace and merchant_user_id = p_actor for share;
  if not found or v_actor.status <> 'active' or v_actor.role not in ('owner','admin') or
     p_offset is null or p_offset < 0 or p_offset > 100000 then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  perform 1 from public.merchant_membership_locations ml join public.merchants l on l.id = ml.merchant_id
    where ml.membership_id = v_actor.id for share of ml, l;
  if (select count(*) from public.merchant_membership_locations ml join public.merchants l on l.id=ml.merchant_id
      where ml.membership_id=v_actor.id and l.workspace_id=p_workspace and l.location_status='active') > 1000 then
    raise exception 'Access unavailable' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'role',v_actor.role,
    'locations',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',company_name) order by company_name,id) from (
      select l.id,l.company_name from public.merchants l join public.merchant_membership_locations ml on ml.merchant_id=l.id
      where ml.membership_id=v_actor.id and l.workspace_id=p_workspace and l.location_status='active' order by l.company_name,l.id limit 1000
    ) sites),'[]'::jsonb),
    'members',coalesce((select jsonb_agg(jsonb_build_object('userId',merchant_user_id,'email',email,'role',role,'status',status,'locations',sites) order by email) from (
      select m.merchant_user_id,u.email,m.role,m.status,
        coalesce((select jsonb_agg(ml.merchant_id order by ml.merchant_id) from public.merchant_membership_locations ml where ml.membership_id=m.id),'[]'::jsonb) sites
      from public.merchant_workspace_memberships m join public.merchant_users u on u.id=m.merchant_user_id
      where m.workspace_id=p_workspace and m.merchant_user_id<>p_actor and m.role in ('admin','manager','cashier','analyst')
        and (v_actor.role='owner' or m.role<>'admin')
        and not exists (select 1 from public.merchant_membership_locations target_site where target_site.membership_id=m.id and not exists (
          select 1 from public.merchant_membership_locations actor_site join public.merchants l on l.id=actor_site.merchant_id
          where actor_site.membership_id=v_actor.id and l.id=target_site.merchant_id and l.workspace_id=p_workspace and l.location_status='active'))
      order by u.email,m.id limit 101 offset p_offset
    ) visible),'[]'::jsonb),
    'invitations',coalesce((select jsonb_agg(jsonb_build_object('id',id,'email',email,'role',role,'expiresAt',expires_at,'locations',sites) order by email) from (
      select i.id,i.email,i.role,i.expires_at,
        coalesce((select jsonb_agg(il.merchant_id order by il.merchant_id) from public.merchant_team_invitation_locations il where il.invitation_id=i.id),'[]'::jsonb) sites
      from public.merchant_team_invitations i
      where i.workspace_id=p_workspace and i.revoked_at is null and i.accepted_at is null and i.expires_at>clock_timestamp()
        and (v_actor.role='owner' or i.role<>'admin')
        and exists (select 1 from public.merchant_team_invitation_locations il where il.invitation_id=i.id)
        and not exists (select 1 from public.merchant_team_invitation_locations il where il.invitation_id=i.id and not exists (
          select 1 from public.merchant_membership_locations ml join public.merchants l on l.id=ml.merchant_id
          where ml.membership_id=v_actor.id and l.id=il.merchant_id and l.workspace_id=p_workspace and l.location_status='active'))
      order by i.email,i.id limit 101 offset p_offset
    ) visible),'[]'::jsonb)
  );
end;
$$;
revoke all on function public.list_team_1048(text,text,integer) from public, anon, authenticated;
grant execute on function public.list_team_1048(text,text,integer) to service_role;

commit;
