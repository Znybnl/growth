begin;
set local search_path = pg_catalog, public;

-- Dashboard reads only aggregates. The existing function performs all access
-- checks and remains the sole source of the summary indicators.
create function public.loyalty_dashboard_1063(
 p_user text, p_workspace text, p_location text, p_scope uuid,
 p_from date, p_until date, p_program uuid, p_site text, p_period text
) returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public as $$
declare zone text; start_at timestamptz; end_at timestamptz; totals jsonb; bucket_days integer;
 result jsonb;
begin
 -- Do not return or query loyalty metadata until the existing guard has run.
 select coalesce(nullif(m.time_zone,''),'Europe/Paris') into zone from public.merchants m where m.workspace_id=p_workspace and m.id=p_location;
 if zone is null or not exists(select 1 from pg_catalog.pg_timezone_names z where z.name=zone) then return null; end if;
 if p_period not in ('today','7d','30d','month','custom') or p_period is null then raise exception 'invalid period'; end if;
 if p_period <> 'custom' then
  p_until := (now() at time zone zone)::date;
  p_from := case p_period when 'today' then p_until when '7d' then p_until-6 when '30d' then p_until-29 else date_trunc('month',p_until::timestamp)::date end;
 end if;
 if p_from is null or p_until is null or not isfinite(p_from) or not isfinite(p_until)
   or p_from > p_until or p_until-p_from>365 then raise exception 'invalid period'; end if;
 start_at:=p_from::timestamp at time zone zone;
 end_at:=(p_until+1)::timestamp at time zone zone;
 totals:=public.loyalty_statistics_1063(p_user,p_workspace,p_location,p_scope,start_at,end_at,p_program,case when p_site is null then null else array[p_site] end);
 if totals is null then return null; end if;
 bucket_days:=case when p_until-p_from<32 then 1 when p_until-p_from<93 then 7 else 30 end;
 with buckets as (
  select p_from+n*bucket_days as day from generate_series(0,(p_until-p_from)/bucket_days) n
 ), stamps as (
  select (s.created_at at time zone zone)::date as day,s.contact_id,s.location_id
  from public.loyalty_stamps_1051 s
  where s.workspace_id=p_workspace and s.scope_id=p_scope and s.created_at>=start_at and s.created_at<end_at
   and (p_program is null or s.program_id=p_program) and (p_site is null or s.location_id=p_site)
 ), awards as (
  select (r.awarded_at at time zone zone)::date as day
  from public.loyalty_rewards_1051 r
  where p_site is null and r.workspace_id=p_workspace and r.scope_id=p_scope and r.awarded_at>=start_at and r.awarded_at<end_at and (p_program is null or r.program_id=p_program)
 ), series as (
  select b.day,(select count(*) from stamps s where s.day>=b.day and s.day<b.day+bucket_days) stamps,
   (select count(distinct s.contact_id) from stamps s where s.day>=b.day and s.day<b.day+bucket_days) clients,
   case when p_site is null then (select count(*) from awards a where a.day>=b.day and a.day<b.day+bucket_days) else null end rewards
  from buckets b
 ), sites as (
  select l.id,l.company_name, count(s.contact_id) stamps,count(distinct s.contact_id) clients
  from public.merchants l
  join (select distinct sl.location_id from public.customer_scope_locations sl where sl.workspace_id=p_workspace and sl.scope_id=p_scope) authorized on authorized.location_id=l.id
  left join stamps s on s.location_id=l.id
  where l.workspace_id=p_workspace and (p_site is null or l.id=p_site)
  group by l.id,l.company_name
 )
 select jsonb_build_object('totals',totals,'timeZone',zone,'from',p_from,'until',p_until,'bucketDays',bucket_days,
 'series',coalesce((select jsonb_agg(jsonb_build_object('date',day,'stamps',stamps,'clients',clients,'rewards',rewards) order by day) from series),'[]'::jsonb),
 'sites',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',company_name,'stamps',stamps,'clients',clients) order by company_name,id) from sites),'[]'::jsonb),
 'locations',coalesce((select jsonb_agg(jsonb_build_object('id',l.id,'name',l.company_name) order by l.company_name,l.id) from public.merchants l where l.workspace_id=p_workspace and exists(select 1 from public.customer_scope_locations sl where sl.workspace_id=p_workspace and sl.scope_id=p_scope and sl.location_id=l.id)),'[]'::jsonb),
 'programs',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'active',p.active) order by p.id) from public.loyalty_programs_1051 p where p.workspace_id=p_workspace and p.scope_id=p_scope),'[]'::jsonb)) into result;
 return result;
end $$;
revoke all on function public.loyalty_dashboard_1063(text,text,text,uuid,date,date,uuid,text,text) from public,anon,authenticated,service_role;
grant execute on function public.loyalty_dashboard_1063(text,text,text,uuid,date,date,uuid,text,text) to service_role;
commit;
