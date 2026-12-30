begin;
set local search_path=pg_catalog,public;

-- Fail closed until an independently verified production adapter exists.
-- CI replaces this function only in its dedicated synthetic database.
create function public.contacts_projection_readiness_1091(p_workspace text,p_location text)
returns boolean language sql stable set search_path=pg_catalog as $$ select false $$;
revoke all on function public.contacts_projection_readiness_1091(text,text) from public,anon,authenticated,service_role;
-- The wake migration installs the actual private checkpoint lookup. Until
-- then even a test readiness adapter cannot expose an unfinished projection.
create function public.contacts_projection_bootstrap_complete_1091(p_workspace text,p_location text)
returns boolean language sql stable set search_path=pg_catalog as $$ select false $$;
revoke all on function public.contacts_projection_bootstrap_complete_1091(text,text) from public,anon,authenticated,service_role;

-- Compare the private source rows with authoritative facts without sorting
-- both sets. A keyed anti join preserves the previous exact null semantics.
-- Limit the planner settings to the consistency check. The bounded memory
-- budget avoids repeated disk batches for the hash of a large establishment.
create function public.contacts_projection_leads_current_1091(p_workspace text,p_location text)
returns boolean language sql stable set search_path=pg_catalog,public
set enable_nestloop=off set jit=off set work_mem='24MB' as $$
  select not exists (
    select 1 from public.contacts_projection_sources_1091 s
    where s.workspace_id=p_workspace and s.location_id=p_location and s.source_kind='lead'
    and not exists (
      select 1 from public.leads l join public.campaigns c on c.id=l.campaign_id and c.merchant_id=p_location
      where l.id::text=s.source_id and l.campaign_id::text=s.source_parent_id
        and l.first_name is not distinct from s.first_name and l.email is not distinct from s.email
        and l.created_at=s.source_at
        and public.contacts_history_lead_visible_1091(p_workspace,l.id::text) is true
        and not exists(select 1 from public.archived_leads a where a.id=l.id)
    )
  )
$$;
revoke all on function public.contacts_projection_leads_current_1091(text,text) from public,anon,authenticated,service_role;

-- First indexed-list slice: game contacts only, marked partial. Detail, CRM,
-- loyalty and export remain on their existing independent paths.
create function public.contacts_projection_list_1091(p_user text,p_workspace text,p_location text,p_query text,p_page integer,p_limit integer)
returns jsonb language sql volatile security definer set search_path=pg_catalog,public as $$
with permitted as materialized (
  select m.id from public.merchant_workspace_memberships m
  join public.merchants l on l.id=p_location and l.workspace_id=m.workspace_id and l.location_status='active'
  join public.merchant_membership_locations ml on ml.membership_id=m.id and ml.merchant_id=l.id
  where m.merchant_user_id=p_user and m.workspace_id=p_workspace and m.status='active'
    and m.role in ('owner','admin','manager','cashier','analyst')
    and p_page between 1 and 99999 and p_limit between 1 and 100 and length(coalesce(p_query,''))<=100
  for share of m,l,ml
), ready as materialized (
  select case when exists(select 1 from permitted)
    and public.contacts_projection_readiness_1091(p_workspace,p_location) is true
    and public.contacts_projection_bootstrap_complete_1091(p_workspace,p_location) is true
    and coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false)
    -- Until all event sources have scoped capture, any pending item closes the
    -- candidate. This is conservative and must not be presented as complete.
    and not exists(select 1 from public.contacts_projection_pending_1091)
  then not exists(select 1 from public.contacts_projection_sources_1091 s
      where s.workspace_id=p_workspace and s.location_id=p_location and s.source_kind<>'lead')
    and public.contacts_projection_leads_current_1091(p_workspace,p_location) else false end as ok
), selected as materialized (
  select g.* from public.contacts_projection_groups_1091 g cross join ready
  where ready.ok and g.workspace_id=p_workspace and g.location_id=p_location
    and (coalesce(p_query,'')='' or position(lower(p_query) in lower(coalesce(g.email,'')))>0
      or exists(select 1 from public.contacts_projection_sources_1091 s
        where s.workspace_id=g.workspace_id and s.location_id=g.location_id and s.group_key=g.group_key
          and position(lower(p_query) in lower(coalesce(s.first_name,'')))>0))
), page_rows as materialized (
  select * from selected order by last_source_at desc,group_key desc limit p_limit offset (p_page-1)*p_limit
), enriched as (
  select g.*,s.source_id from page_rows g join lateral (
    select source_id from public.contacts_projection_sources_1091 s
    where s.workspace_id=g.workspace_id and s.location_id=g.location_id and s.group_key=g.group_key and s.source_kind='lead'
    order by s.source_at desc,s.source_id desc limit 1
  ) s on true
)
select jsonb_build_object('ready',(select ok from ready),'authorized',exists(select 1 from permitted),
  'crmIncomplete',true,'historicalIncomplete',false,'loyaltyIncomplete',true,
  'total',(select count(*) from selected),'uniqueAddresses',(select count(*) from selected where group_key like 'email:%'),
  'sources',coalesce((select sum(source_count) from selected),0),
  'participations',coalesce((select sum(participation_count) from selected),0),
  'historyTotal',0,'history','[]'::jsonb,
  'rows',coalesce((select jsonb_agg(jsonb_build_object(
    'id','legacy:'||source_id,'email',email,'firstName',first_name,'sources',source_count,
    'sourceTypes',jsonb_build_array('game'),'marketing','unknown','prizeSources',prize_count,
    'participations',participation_count,'firstParticipationAt',null,'lastParticipationAt',null,
    'firstSourceAt',first_source_at,'lastSourceAt',last_source_at
  ) order by last_source_at desc,group_key desc) from enriched),'[]'::jsonb));
$$;
revoke all on function public.contacts_projection_list_1091(text,text,text,text,integer,integer) from public,anon,authenticated,service_role;
grant execute on function public.contacts_projection_list_1091(text,text,text,text,integer,integer) to service_role;
commit;
