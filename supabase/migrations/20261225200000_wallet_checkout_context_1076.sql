begin;
set local search_path=pg_catalog,public;

alter table public.wallet_cards_1076 add constraint wallet_checkout_card_scope_1076 unique(id,workspace_id,scope_id,program_id);
create table public.wallet_checkout_contexts_1076 (
 digest text primary key check (digest ~ '^[0-9a-f]{64}$'),
 card_id uuid not null,
 auth_user_id uuid not null references auth.users(id) on delete restrict,
 workspace_id text not null,
 scope_id uuid not null,
 program_id uuid not null,
 location_id text not null,
 created_at timestamptz not null default clock_timestamp(),
 expires_at timestamptz not null,
 check (expires_at > created_at and expires_at <= created_at + interval '10 minutes'),
 foreign key(card_id,workspace_id,scope_id,program_id) references public.wallet_cards_1076(id,workspace_id,scope_id,program_id) on delete restrict
);
alter table public.wallet_checkout_contexts_1076 enable row level security;
revoke all on public.wallet_checkout_contexts_1076 from public,anon,authenticated,service_role;

-- Apple only: Google needs an atomic proof-claim integration before it may
-- create a context. The caller must enforce application flags and generate a
-- high-entropy context token, sending only its digest.
create function public.wallet_checkout_begin_verified_1076(p_auth uuid,p_workspace text,p_location text,p_scope uuid,p_program uuid,p_provider text,p_card_digest text,p_context_digest text,p_seconds integer)
returns boolean language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare resolved jsonb; inserted boolean; v_limit public.loyalty_checkout_limits_1062%rowtype; v_now timestamptz;
begin
 if p_auth is null or p_context_digest is null or p_context_digest !~ '^[0-9a-f]{64}$' or p_context_digest=p_card_digest or p_seconds is null or p_seconds not between 1 and 600 then return false; end if;
 insert into public.loyalty_checkout_limits_1062(auth_user_id,started_at,attempts) values(p_auth,clock_timestamp(),1)
 on conflict(auth_user_id) do update set
 started_at=case when loyalty_checkout_limits_1062.started_at<=clock_timestamp()-interval '1 minute' then clock_timestamp() else loyalty_checkout_limits_1062.started_at end,
 attempts=case when loyalty_checkout_limits_1062.started_at<=clock_timestamp()-interval '1 minute' then 1 else least(loyalty_checkout_limits_1062.attempts+1,61) end returning * into v_limit;
 if v_limit.attempts>60 then return false; end if;
 resolved:=public.wallet_resolve_checkout_1076(p_auth,p_workspace,p_location,p_scope,p_program,p_provider,p_card_digest);
 if resolved is null then return false; end if;
 v_now:=clock_timestamp();
 insert into public.wallet_checkout_contexts_1076(digest,card_id,auth_user_id,workspace_id,scope_id,program_id,location_id,created_at,expires_at)
 values(p_context_digest,(resolved->>'cardId')::uuid,p_auth,p_workspace,p_scope,p_program,p_location,v_now,v_now+make_interval(secs=>p_seconds))
 on conflict(digest) do nothing returning true into inserted;
 if inserted then return true; end if;
 return exists(select 1 from public.wallet_checkout_contexts_1076 where digest=p_context_digest and card_id=(resolved->>'cardId')::uuid and auth_user_id=p_auth and workspace_id=p_workspace and scope_id=p_scope and program_id=p_program and location_id=p_location and expires_at>clock_timestamp());
end $$;
revoke all on function public.wallet_checkout_begin_verified_1076(uuid,text,text,uuid,uuid,text,text,text,integer) from public,anon,authenticated,service_role;
create function public.wallet_checkout_begin_1076(p_auth uuid,p_workspace text,p_location text,p_scope uuid,p_program uuid,p_card_digest text,p_context_digest text,p_seconds integer)
returns boolean language sql volatile security definer set search_path=pg_catalog,public as $$
 select public.wallet_checkout_begin_verified_1076(p_auth,p_workspace,p_location,p_scope,p_program,'apple',p_card_digest,p_context_digest,p_seconds)
$$;
revoke all on function public.wallet_checkout_begin_1076(uuid,text,text,uuid,uuid,text,text,integer) from public,anon,authenticated,service_role;
grant execute on function public.wallet_checkout_begin_1076(uuid,text,text,uuid,uuid,text,text,integer) to service_role;

create function public.wallet_checkout_apply_1076(p_auth uuid,p_workspace text,p_location text,p_context_digest text,p_operation text,p_action uuid,p_reward uuid)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare c public.wallet_checkout_contexts_1076%rowtype; w public.wallet_cards_1076%rowtype;
 resolved jsonb; result jsonb; actor text; meta jsonb; v_limit public.loyalty_checkout_limits_1062%rowtype; v_rewards jsonb; v_contact uuid;
begin
 if p_auth is null or p_workspace is null or p_location is null or p_context_digest is null or p_context_digest !~ '^[0-9a-f]{64}$'
  or p_operation is null or p_operation not in ('scan','stamp','redeem')
  or (p_operation='scan' and (p_action is not null or p_reward is not null))
  or (p_operation='stamp' and (p_action is null or p_reward is not null))
  or (p_operation='redeem' and (p_action is null or p_reward is null)) then return null; end if;
 insert into public.loyalty_checkout_limits_1062(auth_user_id,started_at,attempts) values(p_auth,clock_timestamp(),1)
 on conflict(auth_user_id) do update set
 started_at=case when loyalty_checkout_limits_1062.started_at<=clock_timestamp()-interval '1 minute' then clock_timestamp() else loyalty_checkout_limits_1062.started_at end,
 attempts=case when loyalty_checkout_limits_1062.started_at<=clock_timestamp()-interval '1 minute' then 1 else least(loyalty_checkout_limits_1062.attempts+1,61) end returning * into v_limit;
 if v_limit.attempts>60 then return jsonb_build_object('error','rate_limited'); end if;
 select * into c from public.wallet_checkout_contexts_1076 where digest=p_context_digest and auth_user_id=p_auth and workspace_id=p_workspace and location_id=p_location and expires_at>clock_timestamp();
 if not found then return null; end if;
 select * into w from public.wallet_cards_1076 where id=c.card_id and workspace_id=c.workspace_id and scope_id=c.scope_id and program_id=c.program_id;
 if not found then return null; end if;
 resolved:=public.wallet_resolve_checkout_1076(p_auth,p_workspace,p_location,c.scope_id,c.program_id,w.provider,w.reference_digest);
 if resolved is null or resolved->>'cardId'<>c.card_id::text then return null; end if;
 perform 1 from public.wallet_checkout_contexts_1076 where digest=c.digest and expires_at>clock_timestamp() for share;
 if not found then return null; end if;
 select raw_app_meta_data into meta from auth.users where id=p_auth for share;
 actor:=nullif(meta->>'merchant_user_id','');
 if actor is null then select merchant_user_id into actor from public.merchant_team_auth_links where auth_user_id=p_auth for share; end if;
 if actor is null then return null; end if;
 begin
  if p_operation='stamp' then result:=public.loyalty_checkout_stamp_1062(actor,p_workspace,p_location,c.scope_id,c.program_id,w.identity_id,p_action);
  elsif p_operation='redeem' then result:=public.loyalty_checkout_redeem_1062(actor,p_workspace,p_location,c.scope_id,c.program_id,w.identity_id,p_reward,p_action); end if;
  if p_operation<>'scan' and result is null then return null; end if;
  if c.expires_at<=clock_timestamp() or public.wallet_resolve_checkout_1076(p_auth,p_workspace,p_location,c.scope_id,c.program_id,w.provider,w.reference_digest) is null then raise exception 'presentation unavailable'; end if;
 exception when others then return jsonb_build_object('error','unavailable'); end;
 if p_operation='stamp' then result:=jsonb_build_object('status','stamped','rewardCreated',result->>'reward_id' is not null); end if;
 select contact_id into v_contact from public.loyalty_identity_contacts_1058 where workspace_id=p_workspace and scope_id=c.scope_id and identity_id=w.identity_id;
 select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'reward',r.reward_terms->>'reward','conditions',r.reward_terms->>'conditions','awardedAt',r.awarded_at,'status',case when d.reward_id is null then 'available' else 'used' end,'usedAt',d.used_at) order by r.awarded_at desc),'[]'::jsonb) into v_rewards
 from public.loyalty_rewards_1051 r left join public.loyalty_reward_redemptions_1062 d on d.reward_id=r.id
 where r.workspace_id=p_workspace and r.scope_id=c.scope_id and r.program_id=c.program_id and r.contact_id=v_contact;
 return jsonb_build_object('projection',public.wallet_projection_1076(w.id),'rewards',v_rewards,'result',result);
end $$;
revoke all on function public.wallet_checkout_apply_1076(uuid,text,text,text,text,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.wallet_checkout_apply_1076(uuid,text,text,text,text,uuid,uuid) to service_role;
commit;
