begin;
set local search_path = pg_catalog, public;

-- Composite FK prevents a redemption from being attributed to another scope.
create unique index loyalty_rewards_scope_id_1062 on public.loyalty_rewards_1051(id,workspace_id,scope_id);
create table public.loyalty_reward_redemptions_1062 (
 reward_id uuid primary key,
 workspace_id text not null,
 scope_id uuid not null,
 action_id uuid not null,
 actor_id text not null references public.merchant_users(id) on delete restrict,
 location_id text not null,
 used_at timestamptz not null default clock_timestamp(),
 unique(workspace_id,scope_id,action_id),
 foreign key(reward_id,workspace_id,scope_id) references public.loyalty_rewards_1051(id,workspace_id,scope_id) on delete restrict,
 foreign key(workspace_id,location_id) references public.merchants(workspace_id,id) on delete restrict
);
alter table public.loyalty_reward_redemptions_1062 enable row level security;
revoke all on public.loyalty_reward_redemptions_1062 from public,anon,authenticated,service_role;
-- P1-10 may read status only for reward IDs obtained from the verified session.
grant select(reward_id,used_at) on public.loyalty_reward_redemptions_1062 to service_role;

-- Trusted server only. P1-11B must bind p_user and p_identity to verified,
-- unrevoked merchant and presentation sessions before any route exposes this.
create function public.loyalty_checkout_redeem_1062(p_user text,p_workspace text,p_location text,p_scope uuid,p_program uuid,p_identity uuid,p_reward uuid,p_action uuid)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare v_contact uuid; v_redemption public.loyalty_reward_redemptions_1062%rowtype;
begin
 if p_program is null or p_identity is null or p_reward is null or p_action is null then return null; end if;
 if not public.loyalty_checkout_access_1062(p_user,p_workspace,p_location,p_scope) then return null; end if;
 select contact_id into v_contact from public.loyalty_identity_contacts_1058
 where workspace_id=p_workspace and scope_id=p_scope and identity_id=p_identity for share;
 if not found then return null; end if;
 perform 1 from public.loyalty_programs_1051 p join public.loyalty_program_sites_1051 ps
 on ps.workspace_id=p.workspace_id and ps.scope_id=p.scope_id and ps.program_id=p.id
 where p.workspace_id=p_workspace and p.scope_id=p_scope and p.id=p_program and p.active
 and ps.location_id=p_location and ps.active and ps.selected for share of p,ps;
 if not found then return null; end if;
 -- A reward row lock serializes independent validation requests. Conditions in
 -- the existing reward row are never updated or copied from the program.
 perform 1 from public.loyalty_rewards_1051 where id=p_reward and workspace_id=p_workspace
 and scope_id=p_scope and program_id=p_program and contact_id=v_contact for update;
 if not found then return null; end if;
 if not public.loyalty_checkout_access_1062(p_user,p_workspace,p_location,p_scope) then return null; end if;
 select * into v_redemption from public.loyalty_reward_redemptions_1062
 where workspace_id=p_workspace and scope_id=p_scope and action_id=p_action;
 if found and (v_redemption.reward_id is distinct from p_reward or v_redemption.actor_id is distinct from p_user or v_redemption.location_id is distinct from p_location) then
   raise exception 'action key conflict';
 end if;
 if found then
   return jsonb_build_object('status','used','used_at',v_redemption.used_at,'replayed',true);
 end if;
 select * into v_redemption from public.loyalty_reward_redemptions_1062 where reward_id=p_reward;
 if found then
   return jsonb_build_object('status','already_used','used_at',v_redemption.used_at,'replayed',false);
 end if;
 insert into public.loyalty_reward_redemptions_1062(reward_id,workspace_id,scope_id,action_id,actor_id,location_id)
 values(p_reward,p_workspace,p_scope,p_action,p_user,p_location) returning * into v_redemption;
 return jsonb_build_object('status','used','used_at',v_redemption.used_at,'replayed',false);
end $$;
revoke all on function public.loyalty_checkout_redeem_1062(text,text,text,uuid,uuid,uuid,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.loyalty_checkout_redeem_1062(text,text,text,uuid,uuid,uuid,uuid,uuid) to service_role;
commit;
