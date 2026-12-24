begin;
set local search_path=pg_catalog,public;

-- Aggregate readers expose scope-wide data, including historical site rows.
-- Fail closed if any involved site is not currently enabled.
create function public.loyalty_pilot_scope_allowed_1066(p_workspace text,p_scope uuid)
returns boolean language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare site text; count_sites integer := 0;
begin
 perform 1 from public.customer_scopes where workspace_id=p_workspace and id=p_scope and status='active' for update;
 if not found then return false; end if;
 for site in select x from (
   select location_id x from public.customer_scope_locations where workspace_id=p_workspace and scope_id=p_scope
   union select location_id x from public.loyalty_program_sites_1051 where workspace_id=p_workspace and scope_id=p_scope
   union select location_id x from public.loyalty_stamps_1051 where workspace_id=p_workspace and scope_id=p_scope
   union select location_id x from public.loyalty_reward_redemptions_1062 where workspace_id=p_workspace and scope_id=p_scope
 ) locations order by x loop
   count_sites:=count_sites+1;
   if not public.loyalty_pilot_site_allowed_1066(p_workspace,p_scope,site,false) then return false; end if;
 end loop;
 return count_sites>0;
end $$;
revoke all on function public.loyalty_pilot_scope_allowed_1066(text,uuid) from public,anon,authenticated,service_role;


create or replace function public.loyalty_config_access_1054(p_user text,p_workspace text,p_location text,p_scope uuid)
returns boolean language plpgsql volatile security definer set search_path=pg_catalog,public as $$
begin
 -- Serialize scope link changes with authorization. The exclusive scope row
 -- lock conflicts with the FK key-share lock used by a new scope link; share
 -- locks protect existing links against removal or validity changes.
 perform 1 from public.customer_scopes where id=p_scope and workspace_id=p_workspace for update;
 if not found then return false; end if;
 if not public.loyalty_pilot_site_allowed_1066(p_workspace,p_scope,p_location,false) then return false; end if;
 perform 1 from public.customer_scope_locations where scope_id=p_scope and workspace_id=p_workspace for share;
 return exists (
 select 1 from public.merchant_workspace_memberships m
 join public.merchants l on l.id=p_location and l.workspace_id=m.workspace_id and l.location_status='active'
 join public.customer_scopes s on s.id=p_scope and s.workspace_id=m.workspace_id and s.status='active'
 where m.merchant_user_id=p_user and m.workspace_id=p_workspace and m.status='active' and m.role in ('owner','admin')
 and exists (select 1 from public.merchant_membership_locations ml where ml.membership_id=m.id and ml.merchant_id=l.id for share)
 and exists (select 1 from public.customer_scope_locations sl where sl.workspace_id=m.workspace_id and sl.scope_id=s.id and sl.location_id=l.id and sl.valid_from <= now() and (sl.valid_until is null or sl.valid_until > now()) for share)
 and not exists (select 1 from public.customer_scope_locations sl where sl.workspace_id=m.workspace_id and sl.scope_id=s.id and not exists (select 1 from public.merchant_membership_locations ml where ml.membership_id=m.id and ml.merchant_id=sl.location_id for share))
 for share of m,l
);
end $$;

create or replace function public.loyalty_save_1054(p_user text,p_workspace text,p_location text,p_scope uuid,p_program uuid,p_threshold integer,p_reward text,p_conditions text,p_sites text[])
returns uuid language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare result_id uuid; site text;
begin
 if not public.loyalty_config_access_1054(p_user,p_workspace,p_location,p_scope) then return null; end if;
 if p_threshold is null or p_threshold not between 3 and 20 or p_reward is null or length(btrim(p_reward)) not between 1 and 200 or p_conditions is null or length(p_conditions)>2000 or p_sites is null or cardinality(p_sites) not between 1 and 100 or not(p_location=any(p_sites)) or (select count(distinct x) from unnest(p_sites) x)<>cardinality(p_sites) then raise exception 'invalid program'; end if;
 -- Lock in a deterministic order, including removed sites on an existing
 -- program, since changing conditions or site selection affects them too.
 for site in select distinct x from (
   select unnest(p_sites) x
   union select ps.location_id from public.loyalty_program_sites_1051 ps
   where ps.workspace_id=p_workspace and ps.scope_id=p_scope and ps.program_id=p_program and ps.selected
 ) all_sites order by x loop
   if not public.loyalty_pilot_site_allowed_1066(p_workspace,p_scope,site,false) then return null; end if;
 end loop;
 foreach site in array p_sites loop
   perform 1 from public.merchants l join public.customer_scope_locations sl on sl.workspace_id=l.workspace_id and sl.location_id=l.id
   join public.merchant_workspace_memberships m on m.workspace_id=l.workspace_id and m.merchant_user_id=p_user and m.status='active' and m.role in ('owner','admin')
   join public.merchant_membership_locations ml on ml.membership_id=m.id and ml.merchant_id=l.id
   where l.workspace_id=p_workspace and l.id=site and l.location_status='active' and sl.scope_id=p_scope and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now()) for share of l,sl,m,ml;
   if not found then raise exception 'invalid site'; end if;
 end loop;
 if p_program is null then
   insert into public.loyalty_programs_1051(workspace_id,scope_id,active,threshold,reward_terms) values(p_workspace,p_scope,false,p_threshold,jsonb_build_object('reward',btrim(p_reward),'conditions',btrim(p_conditions))) returning id into result_id;
 else
   update public.loyalty_programs_1051 p set threshold=p_threshold,reward_terms=jsonb_build_object('reward',btrim(p_reward),'conditions',btrim(p_conditions))
   where p.id=p_program and p.workspace_id=p_workspace and p.scope_id=p_scope and exists(select 1 from public.loyalty_program_sites_1051 ps where ps.program_id=p.id and ps.location_id=p_location and ps.selected) returning p.id into result_id;
   if result_id is null then return null; end if;
   update public.loyalty_program_sites_1051 set selected=false,active=false where program_id=result_id and not(location_id=any(p_sites));
 end if;
 insert into public.loyalty_program_sites_1051(workspace_id,scope_id,program_id,location_id,active,selected)
 select p_workspace,p_scope,result_id,x,false,true from unnest(p_sites) x
 on conflict(program_id,location_id) do update set selected=true;
 return result_id;
end $$;

create or replace function public.loyalty_overview_1054(p_user text,p_workspace text,p_location text,p_scope uuid)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
begin
 if not public.loyalty_config_access_1054(p_user,p_workspace,p_location,p_scope) then return null; end if;
 if not public.loyalty_pilot_scope_allowed_1066(p_workspace,p_scope) then return null; end if;
 return jsonb_build_object(
 'locations', coalesce((select jsonb_agg(jsonb_build_object('id',l.id,'name',l.company_name) order by l.company_name,l.id)
 from public.merchants l join public.customer_scope_locations sl on sl.workspace_id=l.workspace_id and sl.location_id=l.id
 where l.workspace_id=p_workspace and sl.scope_id=p_scope and l.location_status='active' and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now())), '[]'::jsonb),
 'programs',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'threshold',p.threshold,'reward',coalesce(p.reward_terms->>'reward',''),'conditions',coalesce(p.reward_terms->>'conditions',''),'active',p.active,
 'locationIds',(select coalesce(jsonb_agg(ps.location_id order by ps.location_id),'[]'::jsonb) from public.loyalty_program_sites_1051 ps where ps.program_id=p.id and ps.selected)) order by p.id)
 from public.loyalty_programs_1051 p where p.workspace_id=p_workspace and p.scope_id=p_scope and exists(select 1 from public.loyalty_program_sites_1051 ps where ps.program_id=p.id and ps.location_id=p_location and ps.selected)), '[]'::jsonb));
end $$;

create or replace function public.loyalty_checkout_access_1062(p_user text,p_workspace text,p_location text,p_scope uuid)
returns boolean language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare m public.merchant_workspace_memberships%rowtype; l public.merchants%rowtype;
 w public.merchant_workspaces%rowtype; b public.merchant_user_billing%rowtype; t timestamptz;
begin
 if p_user is null or p_workspace is null or p_location is null or p_scope is null then return false; end if;
 perform 1 from public.customer_scopes where id=p_scope and workspace_id=p_workspace and status='active' for update;
 if not found then return false; end if;
 if not public.loyalty_pilot_site_allowed_1066(p_workspace,p_scope,p_location,false) then return false; end if;
 perform 1 from public.customer_scope_locations where scope_id=p_scope and workspace_id=p_workspace for share;
 select * into m from public.merchant_workspace_memberships where merchant_user_id=p_user and workspace_id=p_workspace for share;
 if not found or m.status is distinct from 'active' or coalesce(m.role,'') not in ('owner','admin','manager','cashier') then return false; end if;
 select * into l from public.merchants where id=p_location and workspace_id=p_workspace for share;
 if not found or l.location_status is distinct from 'active' or l.billing_user_id is null then return false; end if;
 select * into w from public.merchant_workspaces where id=p_workspace for share;
 if not found then return false; end if;
 select * into b from public.merchant_user_billing where user_id=l.billing_user_id for share;
 if not found then return false; end if;
 t := clock_timestamp();
 if not coalesce((coalesce(b.trial_end_date > t,false) or
   (coalesce(w.stripe_subscription_status,l.stripe_subscription_status) in ('active','trialing')
    and b.subscription_current_period_end is not null and b.subscription_current_period_end > t)),false) then return false; end if;
 perform 1 from public.merchant_membership_locations where membership_id=m.id and merchant_id=p_location for share;
 if not found then return false; end if;
 perform 1 from public.customer_scope_locations where workspace_id=p_workspace and scope_id=p_scope and location_id=p_location
   and valid_from <= t and (valid_until is null or valid_until > t) for share;
 if not found then return false; end if;
 -- Match the conservative P1-09 scope-wide authorization contract.
 perform 1 from public.merchant_membership_locations ml join public.customer_scope_locations sl on sl.location_id=ml.merchant_id
   where ml.membership_id=m.id and sl.workspace_id=p_workspace and sl.scope_id=p_scope for share of ml;
 if exists (select 1 from public.customer_scope_locations sl where sl.workspace_id=p_workspace and sl.scope_id=p_scope
   and not exists (select 1 from public.merchant_membership_locations ml where ml.membership_id=m.id and ml.merchant_id=sl.location_id for share)) then return false; end if;
 return true;
end $$;

create or replace function public.loyalty_statistics_1063(p_user text,p_workspace text,p_location text,p_scope uuid,p_start timestamptz,p_end timestamptz,p_program uuid,p_sites text[])
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare base jsonb; used_count bigint; available_count bigint; cohort_count bigint; cohort_used bigint;
begin
 if not public.loyalty_pilot_scope_allowed_1066(p_workspace,p_scope) then return null; end if;
 base:=public.loyalty_statistics_a2_1063(p_user,p_workspace,p_location,p_scope,p_start,p_end,p_program,p_sites);
 if base is null then return null; end if;
 select count(*) into used_count from public.loyalty_reward_redemptions_1062 d
 join public.loyalty_rewards_1051 r on r.id=d.reward_id and r.workspace_id=d.workspace_id and r.scope_id=d.scope_id
 where d.workspace_id=p_workspace and d.scope_id=p_scope and d.used_at>=p_start and d.used_at<p_end
 and (p_program is null or r.program_id=p_program) and (p_sites is null or d.location_id=any(p_sites));
 if p_sites is null then
  select count(*), count(*) filter(where d.reward_id is not null), count(*) filter(where d.reward_id is null)
  into cohort_count,cohort_used,available_count
  from public.loyalty_rewards_1051 r left join public.loyalty_reward_redemptions_1062 d
   on d.reward_id=r.id and d.workspace_id=r.workspace_id and d.scope_id=r.scope_id and d.used_at<=now()
  where r.workspace_id=p_workspace and r.scope_id=p_scope and r.awarded_at<=now() and (p_program is null or r.program_id=p_program);
 end if;
 return base || jsonb_build_object('usedRewards',used_count,'availableRewards',available_count,
  'rewardUsageRate',cohort_used::numeric/nullif(cohort_count,0));
end $$;

-- The dashboard calls the guarded statistics function. Its intermediate
-- function also calls it and must allow locking statements.
alter function public.loyalty_dashboard_b_1063(text,text,text,uuid,date,date,uuid,text,text) volatile;
alter function public.loyalty_dashboard_1063(text,text,text,uuid,date,date,uuid,text,text) volatile;
-- Writes must go through the security-definer configuration API.
revoke insert,update,delete on public.loyalty_programs_1051,public.loyalty_program_sites_1051 from service_role;
commit;
