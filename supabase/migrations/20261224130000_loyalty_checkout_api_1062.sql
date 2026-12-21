begin;
set local search_path=pg_catalog,public;

-- One bounded counter per authenticated merchant account; no customer data.
create table public.loyalty_checkout_limits_1062 (
 auth_user_id uuid primary key references auth.users(id) on delete cascade,
 started_at timestamptz not null default clock_timestamp(),
 attempts integer not null check (attempts between 1 and 61)
);
alter table public.loyalty_checkout_limits_1062 enable row level security;
revoke all on public.loyalty_checkout_limits_1062 from public,anon,authenticated,service_role;

-- The context is private to owner-executed RPCs. The caller supplies only the
-- Auth ID returned by getUser and the active workspace/site from its session.
create function public.loyalty_checkout_context_1062(p_auth uuid,p_workspace text,p_location text,p_digest text)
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
revoke all on function public.loyalty_checkout_context_1062(uuid,text,text,text) from public,anon,authenticated,service_role;

create function public.loyalty_checkout_api_1062(p_auth uuid,p_workspace text,p_location text,p_digest text,p_operation text,p_action uuid,p_reward uuid)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare v_ctx jsonb; v_result jsonb; v_limit public.loyalty_checkout_limits_1062%rowtype;
 v_scope uuid; v_program uuid; v_contact uuid; v_identity uuid; v_user text; v_cycle public.loyalty_cycles_1051%rowtype;
 v_threshold integer; v_count integer; v_terms jsonb; v_rewards jsonb;
begin
 if p_auth is null or p_operation not in ('scan','stamp','redeem') or p_operation is null then return null; end if;
 if (p_operation='stamp' and (p_action is null or p_reward is not null)) or
    (p_operation='redeem' and (p_action is null or p_reward is null)) or
    (p_operation='scan' and (p_action is not null or p_reward is not null)) then return null; end if;
 -- Do not raise for denied scans: their counter must commit.
 insert into public.loyalty_checkout_limits_1062(auth_user_id,started_at,attempts)
 values(p_auth,clock_timestamp(),1) on conflict(auth_user_id) do update set
 started_at=case when loyalty_checkout_limits_1062.started_at <= clock_timestamp()-interval '1 minute' then clock_timestamp() else loyalty_checkout_limits_1062.started_at end,
 attempts=case when loyalty_checkout_limits_1062.started_at <= clock_timestamp()-interval '1 minute' then 1 else least(loyalty_checkout_limits_1062.attempts+1,61) end
 returning * into v_limit;
 if v_limit.attempts>60 then return jsonb_build_object('error','rate_limited'); end if;
 v_ctx:=public.loyalty_checkout_context_1062(p_auth,p_workspace,p_location,p_digest);
 if v_ctx is null then return null; end if;
 v_user:=v_ctx->>'user'; v_scope:=(v_ctx->>'scope')::uuid; v_program:=(v_ctx->>'program')::uuid;
 v_contact:=(v_ctx->>'contact')::uuid; v_identity:=(v_ctx->>'identity')::uuid;
 -- A subtransaction rolls back a failed mutation while retaining the attempt
 -- counter. Rechecking after lock waits prevents stale presentation use.
 begin
   if p_operation='stamp' then
     v_result:=public.loyalty_checkout_stamp_1062(v_user,p_workspace,p_location,v_scope,v_program,v_identity,p_action);
   elsif p_operation='redeem' then
     v_result:=public.loyalty_checkout_redeem_1062(v_user,p_workspace,p_location,v_scope,v_program,v_identity,p_reward,p_action);
   end if;
   if p_operation<>'scan' and v_result is null then return null; end if;
   if public.loyalty_checkout_context_1062(p_auth,p_workspace,p_location,p_digest) is null then raise exception 'presentation expired'; end if;
 exception when others then
   return jsonb_build_object('error','unavailable');
 end;
 if p_operation='stamp' then v_result:=jsonb_build_object('status','stamped','rewardCreated',v_result->>'reward_id' is not null); end if;
 select * into v_cycle from public.loyalty_cycles_1051 where workspace_id=p_workspace and scope_id=v_scope
   and program_id=v_program and contact_id=v_contact and completed_at is null;
 if found then
   v_threshold:=v_cycle.threshold; v_terms:=v_cycle.reward_terms;
   select count(*) into v_count from public.loyalty_stamps_1051 where cycle_id=v_cycle.id;
 else
   select threshold,reward_terms into v_threshold,v_terms from public.loyalty_programs_1051 where id=v_program;
   v_count:=0;
 end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'reward',r.reward_terms->>'reward',
   'conditions',r.reward_terms->>'conditions','awardedAt',r.awarded_at,
   'status',case when d.reward_id is null then 'available' else 'used' end,'usedAt',d.used_at) order by r.awarded_at desc),'[]'::jsonb)
 into v_rewards from public.loyalty_rewards_1051 r left join public.loyalty_reward_redemptions_1062 d on d.reward_id=r.id
 where r.workspace_id=p_workspace and r.scope_id=v_scope and r.program_id=v_program and r.contact_id=v_contact;
 return jsonb_build_object('program',jsonb_build_object('threshold',v_threshold,'stamps',v_count,
   'reward',v_terms->>'reward','conditions',v_terms->>'conditions'),'rewards',v_rewards,'result',v_result);
end $$;
revoke all on function public.loyalty_checkout_api_1062(uuid,text,text,text,text,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.loyalty_checkout_api_1062(uuid,text,text,text,text,uuid,uuid) to service_role;
-- The service may no longer bypass session/presentation validation.
revoke all on function public.loyalty_checkout_stamp_1062(text,text,text,uuid,uuid,uuid,uuid) from service_role;
revoke all on function public.loyalty_checkout_redeem_1062(text,text,text,uuid,uuid,uuid,uuid,uuid) from service_role;
commit;
