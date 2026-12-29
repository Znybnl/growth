begin;
set local search_path=pg_catalog,public;
-- Restriction is separate from deletion: no facts, contacts or rewards are erased.
create table public.loyalty_identity_restrictions_1066 (
 workspace_id text not null, scope_id uuid not null, identity_id uuid not null,
 restricted_at timestamptz not null default clock_timestamp(),
 primary key(workspace_id,scope_id,identity_id),
 foreign key(workspace_id,scope_id,identity_id) references public.loyalty_identities(workspace_id,scope_id,id) on delete restrict
);
alter table public.loyalty_identity_restrictions_1066 enable row level security;
revoke all on public.loyalty_identity_restrictions_1066 from public,anon,authenticated,service_role;
create function public.loyalty_identity_restricted_1066(p_workspace text,p_scope uuid,p_identity uuid)
returns boolean language sql volatile security definer set search_path=pg_catalog,public as $$
 select exists(select 1 from public.loyalty_identity_restrictions_1066 where workspace_id=p_workspace and scope_id=p_scope and identity_id=p_identity)
$$;
revoke all on function public.loyalty_identity_restricted_1066(text,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.loyalty_identity_restricted_1066(text,uuid,uuid) to service_role;
-- Operator must authenticate the request separately. No public or merchant
-- endpoint, unblock RPC, automatic deletion or retention is introduced.
create function public.loyalty_restrict_identity_1066(p_workspace text,p_scope uuid,p_identity uuid)
returns boolean language plpgsql volatile security definer set search_path=pg_catalog,public as $$
begin
 if p_workspace is null or p_scope is null or p_identity is null then return false; end if;
 perform 1 from public.customer_scopes where workspace_id=p_workspace and id=p_scope for update;
 if not found then return false; end if;
 perform 1 from public.loyalty_identities where workspace_id=p_workspace and scope_id=p_scope and id=p_identity for share;
 if not found then return false; end if;
 insert into public.loyalty_identity_restrictions_1066(workspace_id,scope_id,identity_id) values(p_workspace,p_scope,p_identity) on conflict do nothing;
 return true;
end $$;
revoke all on function public.loyalty_restrict_identity_1066(text,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.loyalty_restrict_identity_1066(text,uuid,uuid) to service_role;
create or replace function public.issue_loyalty_challenge(p_id uuid, p_scope uuid, p_email text, p_digest text)
returns boolean language plpgsql security definer set search_path = public, pg_catalog as $$
declare v_workspace text;
begin
  select workspace_id into v_workspace from public.customer_scopes where id=p_scope and status='active';
  if v_workspace is null or not public.loyalty_pilot_scope_allowed_1066(v_workspace,p_scope) then return false; end if;
  if exists(select 1 from public.loyalty_identities i join public.loyalty_identity_restrictions_1066 x
    on x.workspace_id=i.workspace_id and x.scope_id=i.scope_id and x.identity_id=i.id
    where i.workspace_id=v_workspace and i.scope_id=p_scope and lower(btrim(i.email))=lower(btrim(p_email))) then return false; end if;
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
  if exists(select 1 from public.loyalty_identities i join public.loyalty_identity_restrictions_1066 x
    on x.workspace_id=i.workspace_id and x.scope_id=i.scope_id and x.identity_id=i.id
    where i.workspace_id=c.workspace_id and i.scope_id=c.scope_id and lower(btrim(i.email))=lower(btrim(c.email))) then return false; end if;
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

create or replace function public.loyalty_present_1062(p_session text,p_scope uuid,p_digest text)
returns timestamptz language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare v_workspace text; v_identity uuid;
begin
  -- Follow checkout's session-before-scope lock order. The original function
  -- rechecks expiry after any wait on the pilot authorization locks.
  select workspace_id,identity_id into v_workspace,v_identity from public.loyalty_sessions
    where token_digest=p_session and scope_id=p_scope and revoked_at is null and expires_at>clock_timestamp() for share;
  if not found or not public.loyalty_pilot_scope_allowed_1066(v_workspace,p_scope) then return null; end if;
  if public.loyalty_identity_restricted_1066(v_workspace,p_scope,v_identity) then return null; end if;
  return public.loyalty_present_base_1066(p_session,p_scope,p_digest);
end $$;

create or replace function public.loyalty_pilot_card_1066(p_scope uuid,p_digest text,p_checkout boolean)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare w text; s public.loyalty_sessions%rowtype; contact uuid; commerce text; result jsonb;
begin
 if p_scope is null or p_digest is null or p_digest !~ '^[0-9a-f]{64}$' or p_checkout is null then return null; end if;
 -- Checkout takes the session lock before the scope lock as well.
 select * into s from public.loyalty_sessions where token_digest=p_digest and scope_id=p_scope
   and revoked_at is null and expires_at>clock_timestamp() for share;
 if not found then return null; end if;
 if not public.loyalty_pilot_public_scope_1066(p_scope,true) then return null; end if;
 if public.loyalty_identity_restricted_1066(s.workspace_id,p_scope,s.identity_id) then return null; end if;
 w:=s.workspace_id;
 select display_name into commerce from public.customer_scopes where workspace_id=w and id=p_scope and status='active';
 if not found then return null; end if;
 select contact_id into contact from public.loyalty_identity_contacts_1058
   where workspace_id=w and scope_id=p_scope and identity_id=s.identity_id;
 if not found then return jsonb_build_object('reconnect',true,'programs','[]'::jsonb); end if;
 select coalesce(jsonb_agg(jsonb_build_object(
  'active',p.active,'threshold',coalesce(c.threshold,p.threshold),
  'stamps',case when c.id is null then 0 else (select count(*) from public.loyalty_stamps_1051 t where t.workspace_id=w and t.scope_id=p_scope and t.program_id=p.id and t.contact_id=contact and t.cycle_id=c.id) end,
  'reward',coalesce((coalesce(c.reward_terms,p.reward_terms))->>'reward',''),
  'conditions',coalesce((coalesce(c.reward_terms,p.reward_terms))->>'conditions',''),
  'locations',coalesce((select jsonb_agg(l.company_name) from public.loyalty_program_sites_1051 ps
   join public.customer_scope_locations sl on sl.workspace_id=ps.workspace_id and sl.scope_id=ps.scope_id and sl.location_id=ps.location_id
    and sl.valid_from<=clock_timestamp() and (sl.valid_until is null or sl.valid_until>clock_timestamp())
   join public.merchants l on l.workspace_id=ps.workspace_id and l.id=ps.location_id
   where ps.workspace_id=w and ps.scope_id=p_scope and ps.program_id=p.id and ps.active and ps.selected and l.company_name is not null),'[]'::jsonb),
  'rewards',case when p_checkout then
   coalesce((select jsonb_agg(jsonb_build_object('terms',jsonb_build_object('reward',coalesce(r.reward_terms->>'reward',''),'conditions',coalesce(r.reward_terms->>'conditions','')),'awardedAt',r.awarded_at,'status',case when d.reward_id is null then 'available' else 'used' end,'usedAt',d.used_at) order by r.awarded_at desc)
    from public.loyalty_rewards_1051 r left join public.loyalty_reward_redemptions_1062 d on d.reward_id=r.id
    where r.workspace_id=w and r.scope_id=p_scope and r.program_id=p.id and r.contact_id=contact),'[]'::jsonb)
   else coalesce((select jsonb_agg(jsonb_build_object('terms',jsonb_build_object('reward',coalesce(r.reward_terms->>'reward',''),'conditions',coalesce(r.reward_terms->>'conditions','')),'awardedAt',r.awarded_at) order by r.awarded_at desc)
    from public.loyalty_rewards_1051 r where r.workspace_id=w and r.scope_id=p_scope and r.program_id=p.id and r.contact_id=contact),'[]'::jsonb) end
 )),'[]'::jsonb) into result
 from public.loyalty_programs_1051 p left join lateral (
  select * from public.loyalty_cycles_1051 c where c.workspace_id=w and c.scope_id=p_scope and c.program_id=p.id and c.contact_id=contact and c.completed_at is null limit 1
 ) c on true
 where p.workspace_id=w and p.scope_id=p_scope and (p.active or exists(select 1 from public.loyalty_cycles_1051 h where h.workspace_id=w and h.scope_id=p_scope and h.program_id=p.id and h.contact_id=contact));
 if s.expires_at<=clock_timestamp() then return null; end if;
 return jsonb_build_object('reconnect',false,'commerce',commerce,'programs',result);
end $$;

create or replace function public.loyalty_checkout_context_1062(p_auth uuid,p_workspace text,p_location text,p_digest text)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare v_user text; v_meta jsonb; v_session_digest text; v_session public.loyalty_sessions%rowtype;
 v_presentation public.loyalty_presentations_1062%rowtype; v_program uuid; v_contact uuid;
begin
 if p_auth is null or p_workspace is null or p_location is null or p_digest !~ '^[0-9a-f]{64}$' or p_digest is null then return null; end if;
 -- A metadata update/deletion and, for team accounts, link removal must wait.
 select raw_app_meta_data into v_meta from auth.users where id=p_auth for share;
 if not found then return null; end if;
 v_user := nullif(v_meta->>'merchant_user_id','');
 if v_user is null then
   select merchant_user_id into v_user from public.merchant_team_auth_links where auth_user_id=p_auth for share;
   if not found then return null; end if;
 end if;
 -- Discover without trusting this first read, then lock session before presentation,
 -- in the same order as presentation issuance and customer logout.
 select session_digest into v_session_digest from public.loyalty_presentations_1062 where digest=p_digest;
 if not found then return null; end if;
 select * into v_session from public.loyalty_sessions where token_digest=v_session_digest for share;
 if not found then return null; end if;
 select * into v_presentation from public.loyalty_presentations_1062 where digest=p_digest and session_digest=v_session_digest for share;
 if not found or v_session.revoked_at is not null or v_session.expires_at <= clock_timestamp()
   or v_presentation.expires_at <= clock_timestamp() or v_session.workspace_id is distinct from p_workspace then return null; end if;
 if not public.loyalty_checkout_access_1062(v_user,p_workspace,p_location,v_session.scope_id) then return null; end if;
 if public.loyalty_identity_restricted_1066(p_workspace,v_session.scope_id,v_session.identity_id) then return null; end if;
 select contact_id into v_contact from public.loyalty_identity_contacts_1058 where workspace_id=p_workspace
   and scope_id=v_session.scope_id and identity_id=v_session.identity_id for share;
 if not found then return null; end if;
 select p.id into v_program from public.loyalty_programs_1051 p join public.loyalty_program_sites_1051 ps
 on ps.workspace_id=p.workspace_id and ps.scope_id=p.scope_id and ps.program_id=p.id
 where p.workspace_id=p_workspace and p.scope_id=v_session.scope_id and p.active
 and ps.location_id=p_location and ps.active and ps.selected for share of p,ps;
 if not found then return null; end if;
 -- Recheck time after every potentially blocking authorization lock.
 if v_session.expires_at <= clock_timestamp() or v_presentation.expires_at <= clock_timestamp()
   or not public.loyalty_checkout_access_1062(v_user,p_workspace,p_location,v_session.scope_id) then return null; end if;
 return jsonb_build_object('user',v_user,'scope',v_session.scope_id,'identity',v_session.identity_id,'contact',v_contact,'program',v_program);
end $$;
commit;
