begin;

create function public.loyalty_home_indicators_r10(p_user text,p_workspace text,p_location text,p_scope uuid)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare v_zone text; v_day date; v_start timestamptz; v_end timestamptz;
 v_program uuid; v_shared boolean; v_configured boolean; v_cards bigint;
 v_stamps bigint; v_rewards bigint; v_days jsonb;
begin
 -- Recheck the statistics role and the complete scope in the database, then
 -- use the existing pilot site guard before touching any ledger.
 if public.loyalty_pilot_site_allowed_1066(p_workspace,p_scope,p_location,false) is not true then return null; end if;
 select coalesce(nullif(l.time_zone,''),'Europe/Paris') into v_zone
 from public.merchant_workspace_memberships m
 join public.merchants l on l.id=p_location and l.workspace_id=m.workspace_id and l.location_status='active'
 join public.customer_scopes s on s.id=p_scope and s.workspace_id=m.workspace_id and s.status='active'
 where m.merchant_user_id=p_user and m.workspace_id=p_workspace and m.status='active'
  and m.role in ('owner','admin','manager','analyst')
  and exists(select 1 from public.merchant_membership_locations ml where ml.membership_id=m.id and ml.merchant_id=p_location)
  and exists(select 1 from public.customer_scope_locations sl where sl.workspace_id=p_workspace and sl.scope_id=p_scope
   and sl.location_id=p_location and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now()))
  and not exists(select 1 from public.customer_scope_locations sl where sl.workspace_id=p_workspace and sl.scope_id=p_scope
   and not exists(select 1 from public.merchant_membership_locations ml where ml.membership_id=m.id and ml.merchant_id=sl.location_id));
 if not found or not exists(select 1 from pg_timezone_names z where z.name=v_zone) then return null; end if;

 select exists(select 1 from public.loyalty_program_sites_1051
  where workspace_id=p_workspace and scope_id=p_scope and location_id=p_location and selected)
 into v_configured;
 if not v_configured then return jsonb_build_object('state','no_program'); end if;

 select p.id into v_program from public.loyalty_programs_1051 p
 join public.loyalty_program_sites_1051 ps on ps.program_id=p.id and ps.scope_id=p.scope_id and ps.workspace_id=p.workspace_id
 where p.workspace_id=p_workspace and p.scope_id=p_scope and p.active and ps.location_id=p_location and ps.selected and ps.active;

 -- An identity with its verified linkage is one logical card for an active
 -- program, regardless of pass or device. Creation is scope-level only.
 select count(*)>1 into v_shared from public.customer_scope_locations
  where workspace_id=p_workspace and scope_id=p_scope;

 v_day := (clock_timestamp() at time zone v_zone)::date;
 v_start := (v_day-30)::timestamp at time zone v_zone;
 v_end := v_day::timestamp at time zone v_zone;

 with eligible_cards as materialized (
  select c.created_at
   from public.loyalty_identity_contacts_1058 l
   join public.crm_contacts c on c.workspace_id=l.workspace_id and c.scope_id=l.scope_id and c.id=l.contact_id
   left join public.loyalty_identity_restrictions_1066 x on x.workspace_id=l.workspace_id and x.scope_id=l.scope_id and x.identity_id=l.identity_id
  where l.workspace_id=p_workspace and l.scope_id=p_scope and x.identity_id is null
 ), card_days as (
  select (created_at at time zone v_zone)::date as activity_day,count(*) as amount from eligible_cards
   where created_at>=v_start and created_at<v_end group by 1
 ), stamp_days as (
  select (created_at at time zone v_zone)::date as activity_day,count(*) as amount from public.loyalty_stamps_1051
   where workspace_id=p_workspace and scope_id=p_scope and location_id=p_location and created_at>=v_start and created_at<v_end group by 1
 )
 select case when v_program is null then 0 else (select count(*) from eligible_cards) end,
  jsonb_agg(jsonb_build_object('date',v_day-n,'cards',coalesce(c.amount,0),'stamps',coalesce(s.amount,0)) order by n desc)
 into v_cards,v_days
 from generate_series(1,30) n left join card_days c on c.activity_day=v_day-n left join stamp_days s on s.activity_day=v_day-n;

 select count(*) into v_stamps from public.loyalty_stamps_1051
  where workspace_id=p_workspace and scope_id=p_scope and location_id=p_location;
 select count(*) into v_rewards from public.loyalty_reward_redemptions_1062
  where workspace_id=p_workspace and scope_id=p_scope and location_id=p_location;

 return jsonb_build_object('state','ready','cards',v_cards,'shared',v_shared,
  'stamps',v_stamps,'rewards',v_rewards,'days',v_days);
end $$;

revoke all on function public.loyalty_home_indicators_r10(text,text,text,uuid) from public,anon,authenticated,service_role;
grant execute on function public.loyalty_home_indicators_r10(text,text,text,uuid) to service_role;
commit;
