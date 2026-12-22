begin;
set local search_path=pg_catalog,public;

-- The P1-11 redemption table must already exist. Preserve the previously
-- validated summaries and their authorization without copying their SQL.
alter function public.loyalty_statistics_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[]) rename to loyalty_statistics_a2_1063;
revoke all on function public.loyalty_statistics_a2_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[]) from public,anon,authenticated,service_role;
alter function public.loyalty_dashboard_1063(text,text,text,uuid,date,date,uuid,text,text) rename to loyalty_dashboard_b_1063;
revoke all on function public.loyalty_dashboard_b_1063(text,text,text,uuid,date,date,uuid,text,text) from public,anon,authenticated,service_role;

create index loyalty_stats_redemptions_1063 on public.loyalty_reward_redemptions_1062(workspace_id,scope_id,used_at,location_id) include(reward_id);

create function public.loyalty_statistics_1063(p_user text,p_workspace text,p_location text,p_scope uuid,p_start timestamptz,p_end timestamptz,p_program uuid,p_sites text[])
returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public as $$
declare base jsonb; used_count bigint; available_count bigint; cohort_count bigint; cohort_used bigint;
begin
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
revoke all on function public.loyalty_statistics_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[]) from public,anon,authenticated,service_role;
grant execute on function public.loyalty_statistics_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[]) to service_role;

create function public.loyalty_dashboard_1063(p_user text,p_workspace text,p_location text,p_scope uuid,p_from date,p_until date,p_program uuid,p_site text,p_period text)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public as $$
declare base jsonb; totals jsonb; series jsonb; sites jsonb; zone text; start_at timestamptz; end_at timestamptz; step_days integer;
begin
 base:=public.loyalty_dashboard_b_1063(p_user,p_workspace,p_location,p_scope,p_from,p_until,p_program,p_site,p_period);
 if base is null then return null; end if;
 zone:=base->>'timeZone'; start_at:=(base->>'from')::date::timestamp at time zone zone; end_at:=((base->>'until')::date+1)::timestamp at time zone zone;
 -- Re-evaluate the summary by its current name even if a cached P1-12B plan
 -- still references the renamed function OID in an existing database session.
 totals:=public.loyalty_statistics_1063(p_user,p_workspace,p_location,p_scope,start_at,end_at,p_program,case when p_site is null then null else array[p_site] end);
 if totals is null then return null; end if;
 step_days:=(base->>'bucketDays')::integer;
 with used as (
  select d.location_id,d.used_at from public.loyalty_reward_redemptions_1062 d
  join public.loyalty_rewards_1051 r on r.id=d.reward_id and r.workspace_id=d.workspace_id and r.scope_id=d.scope_id
  where d.workspace_id=p_workspace and d.scope_id=p_scope and (p_program is null or r.program_id=p_program)
   and (p_site is null or d.location_id=p_site)
   and d.used_at>=((base->>'from')::date::timestamp at time zone zone) and d.used_at<end_at
 )
 select coalesce((select jsonb_agg(value || jsonb_build_object('usedRewards',
   (select count(*) from used d where d.used_at>=((value->>'date')::date::timestamp at time zone zone)
    and d.used_at<least(end_at,(((value->>'date')::date+step_days)::timestamp at time zone zone)))) order by ord)
   from jsonb_array_elements(base->'series') with ordinality as x(value,ord)),'[]'::jsonb),
  coalesce((select jsonb_agg(value || jsonb_build_object('usedRewards',
   (select count(*) from used d where d.location_id=value->>'id')) order by ord)
   from jsonb_array_elements(base->'sites') with ordinality as x(value,ord)),'[]'::jsonb)
 into series,sites;
 return base || jsonb_build_object('totals',totals,'series',series,'sites',sites);
end $$;
revoke all on function public.loyalty_dashboard_1063(text,text,text,uuid,date,date,uuid,text,text) from public,anon,authenticated,service_role;
grant execute on function public.loyalty_dashboard_1063(text,text,text,uuid,date,date,uuid,text,text) to service_role;
commit;
