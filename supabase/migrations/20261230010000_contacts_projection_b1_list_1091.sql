begin;
set local search_path=pg_catalog,public;

-- All authorization, consistency checks, preferences and list reads use one
-- statement snapshot. The route calls this only for a verified merchant link.
create function public.contacts_projection_b1_list_1091(
  p_user text,p_workspace text,p_location text,p_query text,p_page integer,p_limit integer,
  p_source text,p_marketing text,p_sort text
) returns jsonb language sql volatile security definer set search_path=pg_catalog,public as $$
with permitted as materialized (
  select m.id from public.merchant_workspace_memberships m
  join public.merchants l on l.id=p_location and l.workspace_id=m.workspace_id and l.location_status='active'
  join public.merchant_membership_locations ml on ml.membership_id=m.id and ml.merchant_id=l.id
  where m.merchant_user_id=p_user and m.workspace_id=p_workspace and m.status='active' and m.role in ('owner','admin','manager')
    and p_page between 1 and 99999 and p_limit between 1 and 100 and length(coalesce(p_query,''))<=100
    and p_source in ('all','game','manual') and p_marketing in ('all','unknown','not_allowed','opposed','allowed','unreachable')
    and p_sort in ('recent','first','participations','gains','name')
  for share of m,l,ml
), current_scope as materialized (
  select sc.id from public.customer_scopes sc
  join public.customer_scope_locations sl on sl.workspace_id=sc.workspace_id and sl.scope_id=sc.id
  cross join permitted
  where sc.workspace_id=p_workspace and sc.status='active' and sl.location_id=p_location
    and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now())
    and (select count(*) from public.customer_scope_locations s where s.workspace_id=p_workspace and s.location_id=p_location
      and s.valid_from<=now() and (s.valid_until is null or s.valid_until>now()))=1
  for update of sc for share of sl
), history_sites as materialized (
  select sl.location_id from public.customer_scope_locations sl join current_scope sc on sc.id=sl.scope_id
  where sl.workspace_id=p_workspace for share of sl
), allowed_scope as materialized (
  select sc.id from current_scope sc cross join permitted p
  where not exists(select 1 from history_sites h where not exists(
    select 1 from public.merchant_membership_locations ml where ml.membership_id=p.id and ml.merchant_id=h.location_id for share))
), manual_expected as materialized (
  select f.* from allowed_scope a join public.contacts_projection_manual_facts_1091(p_location) f on f.scope_id=a.id
  where f.workspace_id=p_workspace
), manual_difference as (
  (select source_id,contact_id::text,source_at,email,group_key from manual_expected
  except select source_id,source_parent_id,source_at,email,group_key from public.contacts_projection_sources_1091
    where workspace_id=p_workspace and location_id=p_location and source_kind='crm')
  union all
  (select source_id,source_parent_id,source_at,email,group_key from public.contacts_projection_sources_1091
    where workspace_id=p_workspace and location_id=p_location and source_kind='crm'
  except select source_id,contact_id::text,source_at,email,group_key from manual_expected)
), ready as materialized (
  select case when exists(select 1 from allowed_scope)
    and public.contacts_projection_readiness_1091(p_workspace,p_location) is true
    and public.contacts_projection_bootstrap_complete_1091(p_workspace,p_location) is true
    and exists(select 1 from public.contacts_projection_bootstrap_1091 b
      where b.workspace_id=p_workspace and b.location_id=p_location and b.manual_complete)
    and not public.contacts_history_erasure_unverified_1091()
    and coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false)
    and not exists(select 1 from public.contacts_projection_pending_1091)
    and not exists(select 1 from public.contacts_projection_crm_pending_1091)
  then not exists(select 1 from manual_difference)
    and not exists(select 1 from public.crm_contacts c join allowed_scope a on a.id=c.scope_id
      where c.workspace_id=p_workspace and c.source is distinct from 'manual' and c.source is distinct from 'loyalty'
        and not public.contacts_history_is_projection_1091(c.id))
    and public.contacts_projection_leads_current_1091(p_workspace,p_location) else false end as ok
), manual_preferences as materialized (
  select f.group_key,
    bool_or(exists(select 1 from public.crm_consent_events e where e.workspace_id=p_workspace and e.scope_id=f.scope_id
      and e.contact_id=f.contact_id and e.purpose='marketing_email' and e.action='opposed')) as opposed,
    bool_or(exists(select 1 from public.crm_consent_preferences pref where pref.workspace_id=p_workspace and pref.scope_id=f.scope_id
      and pref.contact_id=f.contact_id and pref.contact_point_id=f.point_id and pref.purpose='marketing_email'
      and pref.latest_action in ('refused','withdrawn'))) as not_allowed,
    count(*) as manual_count,
    max((select max(e.occurred_at) from public.crm_consent_events e where e.workspace_id=p_workspace and e.scope_id=f.scope_id
      and e.contact_id=f.contact_id and e.contact_point_id=f.point_id)) as consent_at
  from manual_expected f cross join ready where ready.ok group by f.group_key
), search_hits as materialized (
  -- Search stored source names and addresses once. A join by group key then
  -- keeps the result identical for groups with an older name or address.
  select distinct s.group_key
  from public.contacts_projection_sources_1091 s cross join ready
  where ready.ok and coalesce(p_query,'')<>'' and s.workspace_id=p_workspace and s.location_id=p_location
    and (position(lower(p_query) in lower(coalesce(s.first_name,'')))>0
      or position(lower(p_query) in lower(coalesce(s.email,'')))>0)
), groups as (
  select g.*,coalesce(p.manual_count,0) as manual_count,
    case when p.opposed then 'opposed' when p.not_allowed then 'not_allowed' else 'unknown' end as marketing,
    greatest(g.last_source_at,p.consent_at) as last_at
  from public.contacts_projection_groups_1091 g cross join ready
  left join manual_preferences p on p.group_key=g.group_key
  where ready.ok and g.workspace_id=p_workspace and g.location_id=p_location
    and (p_source='all' or (p_source='manual' and p.manual_count>0)
      or (p_source='game' and g.source_count>coalesce(p.manual_count,0)))
    and (coalesce(p_query,'')='' or g.group_key in (select group_key from search_hits))
), filtered as materialized (
  select * from groups where p_marketing='all' or marketing=p_marketing
), page_rows as (
  select *,row_number() over(order by
    case when p_sort='name' then lower(coalesce(first_name,email,'')) end,
    case when p_sort='first' then first_participation_at end asc nulls last,
    case when p_sort='participations' then participation_count end desc,
    case when p_sort='gains' then prize_count end desc,
    greatest(last_at,last_participation_at) desc, representative_id desc, group_key desc) as sort_rank
  from filtered order by sort_rank limit p_limit offset (p_page-1)*p_limit
)
select jsonb_build_object('ready',(select ok from ready),'authorized',exists(select 1 from permitted),
  'crmIncomplete',not (select ok from ready),'historicalIncomplete',not (select ok from ready),
  'loyaltyIncomplete',exists(select 1 from public.crm_contacts c join allowed_scope a on a.id=c.scope_id
    cross join ready where ready.ok and c.workspace_id=p_workspace and c.source='loyalty'),
  'total',(select count(*) from filtered),'uniqueAddresses',(select count(*) from filtered where group_key like 'email:%'),
  'sources',coalesce((select sum(source_count) from filtered),0),'participations',coalesce((select sum(participation_count) from filtered),0),
  'historyTotal',0,'history','[]'::jsonb,
  'rows',coalesce((select jsonb_agg(jsonb_build_object(
    'id',representative_id,'email',email,'firstName',first_name,'sources',source_count,
    'sourceTypes',case when manual_count=0 then jsonb_build_array('game')
      when manual_count=source_count then jsonb_build_array('manual') else jsonb_build_array('game','manual') end,
    'marketing',marketing,'prizeSources',prize_count,'participations',participation_count,
    'firstParticipationAt',first_participation_at,'lastParticipationAt',last_participation_at,
    'firstSourceAt',first_source_at,'lastSourceAt',last_at) order by sort_rank) from page_rows),'[]'::jsonb));
$$;
revoke all on function public.contacts_projection_b1_list_1091(text,text,text,text,integer,integer,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.contacts_projection_b1_list_1091(text,text,text,text,integer,integer,text,text,text) to service_role;
commit;
