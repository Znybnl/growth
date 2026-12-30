begin;
set local search_path=pg_catalog,public;

alter table public.crm_contacts
  add column manual_first_name text check (length(manual_first_name) between 1 and 80),
  add column manual_last_name text check (length(manual_last_name) between 1 and 80),
  add column manual_revision integer not null default 0 check(manual_revision>=0);

-- Consent events keep their original email point. An obsolete point remains
-- available for audit, but cannot be selected as the current email address.
alter table public.crm_contact_points drop constraint crm_contact_points_kind_check;
alter table public.crm_contact_points add constraint crm_contact_points_kind_check
  check (kind in ('email','retired_email'));

create table public.contacts_manual_receipts_b2 (
  workspace_id text not null,
  scope_id uuid not null,
  actor_id text not null,
  request_id uuid not null,
  contact_id uuid not null references public.crm_contacts(id) on delete cascade,
  point_id uuid not null references public.crm_contact_points(id) on delete cascade,
  revision integer not null,
  primary key (workspace_id,scope_id,actor_id,request_id)
);
alter table public.contacts_manual_receipts_b2 enable row level security;
revoke all on public.contacts_manual_receipts_b2 from public,anon,authenticated,service_role;

-- Shares the scope lock with the existing restriction and bridge operations.
-- The scope is resolved by the authenticated server, never by the client.
create function public.contacts_manual_access_b2(p_user text,p_workspace text,p_location text,p_scope uuid)
returns boolean language sql volatile set search_path=pg_catalog,public as $$
  select exists(
    select 1 from public.merchant_workspace_memberships m
    join public.merchants l on l.id=p_location and l.workspace_id=m.workspace_id and l.location_status='active'
    join public.customer_scopes sc on sc.id=p_scope and sc.workspace_id=m.workspace_id and sc.status='active'
    join public.merchant_membership_locations ml on ml.membership_id=m.id and ml.merchant_id=l.id
    where m.merchant_user_id=p_user and m.workspace_id=p_workspace and m.status='active' and m.role in ('owner','admin')
      and (select count(*) from public.customer_scope_locations s
        where s.workspace_id=p_workspace and s.location_id=p_location and s.valid_from<=now()
          and (s.valid_until is null or s.valid_until>now()))=1
      and exists(select 1 from public.customer_scope_locations s where s.workspace_id=p_workspace
        and s.scope_id=p_scope and s.location_id=p_location and s.valid_from<=now()
        and (s.valid_until is null or s.valid_until>now()) for share)
      and not exists(select 1 from public.customer_scope_locations s where s.workspace_id=p_workspace and s.scope_id=p_scope
        and not exists(select 1 from public.merchant_membership_locations h
          where h.membership_id=m.id and h.merchant_id=s.location_id for share))
    for update of sc for share of m,l,ml
  )
$$;
revoke all on function public.contacts_manual_access_b2(text,text,text,uuid) from public,anon,authenticated,service_role;

create function public.contacts_manual_editor_b2(
  p_user text,p_workspace text,p_location text,p_scope uuid,p_contact uuid,p_point uuid
) returns jsonb language sql volatile security definer set search_path=pg_catalog,public as $$
  with authorized as materialized (
    select public.contacts_manual_access_b2(p_user,p_workspace,p_location,p_scope) as ok
  )
  select jsonb_build_object('firstName',coalesce(c.manual_first_name,''),'lastName',coalesce(c.manual_last_name,''),
    'email',cp.value,'revision',c.manual_revision)
  from authorized a
  join public.crm_contacts c on a.ok and c.workspace_id=p_workspace and c.scope_id=p_scope
    and c.id=p_contact and c.source='manual'
  join public.crm_contact_points cp on cp.contact_id=c.id and cp.scope_id=c.scope_id and cp.workspace_id=c.workspace_id
    and cp.id=p_point and cp.kind='email'
  where not public.contacts_history_is_projection_1091(c.id)
    and public.contacts_history_manual_visible_1091(c.workspace_id,c.scope_id,c.id)
$$;

create function public.contacts_manual_save_b2(
  p_user text,p_workspace text,p_location text,p_scope uuid,p_request uuid,p_contact uuid,p_point uuid,
  p_revision integer,p_email text,p_first_name text,p_last_name text,p_confirm_split boolean
) returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare
  existing public.contacts_manual_receipts_b2%rowtype;
  contact public.crm_contacts%rowtype;
  current_point public.crm_contact_points%rowtype;
  saved jsonb;
  duplicate_id uuid; duplicate_point uuid;
  new_point uuid;
  canonical text;
  first_name text:=nullif(btrim(p_first_name),'');
  last_name text:=nullif(btrim(p_last_name),'');
begin
  if p_request is null or p_email is null or length(p_email)>320 or p_email<>btrim(p_email)
    or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    return jsonb_build_object('code','invalid','field','email');
  end if;
  if length(first_name)>80 or first_name ~ '[[:cntrl:]]' then return jsonb_build_object('code','invalid','field','firstName'); end if;
  if length(last_name)>80 or last_name ~ '[[:cntrl:]]' then return jsonb_build_object('code','invalid','field','lastName'); end if;
  if not public.contacts_manual_access_b2(p_user,p_workspace,p_location,p_scope) then
    return jsonb_build_object('code','unavailable');
  end if;

  select * into existing from public.contacts_manual_receipts_b2
    where workspace_id=p_workspace and scope_id=p_scope and actor_id=p_user and request_id=p_request;
  if found then
    saved:=public.contacts_manual_editor_b2(p_user,p_workspace,p_location,p_scope,existing.contact_id,existing.point_id);
    if saved is null or (p_contact is not null and p_contact<>existing.contact_id)
      or saved->>'email' is distinct from p_email
      or saved->>'firstName' is distinct from coalesce(first_name,'')
      or saved->>'lastName' is distinct from coalesce(last_name,'')
      or (saved->>'revision')::integer is distinct from existing.revision
      or (p_contact is not null and p_revision is distinct from existing.revision-1) then
      return jsonb_build_object('code','conflict');
    end if;
    return jsonb_build_object('code','saved','contact',existing.contact_id,'point',existing.point_id);
  end if;

  if p_contact is not null then
    select c.* into contact from public.crm_contacts c where c.id=p_contact and c.workspace_id=p_workspace
      and c.scope_id=p_scope and c.source='manual'
      and not public.contacts_history_is_projection_1091(c.id)
      and public.contacts_history_manual_visible_1091(c.workspace_id,c.scope_id,c.id) for update;
    if not found then return jsonb_build_object('code','unavailable'); end if;
    select cp.* into current_point from public.crm_contact_points cp where cp.id=p_point and cp.contact_id=contact.id
      and cp.workspace_id=p_workspace and cp.scope_id=p_scope and cp.kind='email' for update;
    if not found or p_revision is distinct from contact.manual_revision then return jsonb_build_object('code','conflict'); end if;
    if p_email<>current_point.value and p_confirm_split is distinct from true then return jsonb_build_object('code','split'); end if;
  elsif p_point is not null or p_revision is not null then
    return jsonb_build_object('code','invalid');
  end if;

  canonical:=coalesce(public.contacts_history_email_1091(p_email),p_email);
  select c.id,cp.id into duplicate_id,duplicate_point from public.crm_contacts c
    join public.crm_contact_points cp on cp.contact_id=c.id and cp.workspace_id=c.workspace_id
      and cp.scope_id=c.scope_id and cp.kind='email'
    where c.workspace_id=p_workspace and c.scope_id=p_scope and c.source='manual'
      and c.id is distinct from p_contact and not public.contacts_history_is_projection_1091(c.id)
      and public.contacts_history_manual_visible_1091(c.workspace_id,c.scope_id,c.id)
      and coalesce(public.contacts_history_email_1091(cp.value),cp.value)=canonical
    order by c.created_at,c.id,cp.id limit 1;
  if found then
    return jsonb_build_object('code','duplicate','field','email','contact',duplicate_id,'point',duplicate_point);
  end if;

  if p_contact is null then
    insert into public.crm_contacts(workspace_id,scope_id,source,manual_first_name,manual_last_name,manual_revision)
      values(p_workspace,p_scope,'manual',first_name,last_name,1) returning * into contact;
  else
    update public.crm_contacts set manual_first_name=first_name,manual_last_name=last_name,
      manual_revision=manual_revision+1 where id=contact.id returning * into contact;
  end if;
  if current_point.id is null or current_point.value<>p_email then
    if current_point.id is not null then
      update public.crm_contact_points set kind='retired_email' where id=current_point.id;
    end if;
    insert into public.crm_contact_points(workspace_id,scope_id,contact_id,kind,value)
      values(p_workspace,p_scope,contact.id,'email',p_email) returning id into new_point;
  else
    new_point:=current_point.id;
  end if;
  insert into public.contacts_manual_receipts_b2 values
    (p_workspace,p_scope,p_user,p_request,contact.id,new_point,contact.manual_revision);
  return jsonb_build_object('code','saved','contact',contact.id,'point',new_point);
end;
$$;

revoke all on function public.contacts_manual_editor_b2(text,text,text,uuid,uuid,uuid) from public,anon,authenticated,service_role;
revoke all on function public.contacts_manual_save_b2(text,text,text,uuid,uuid,uuid,uuid,integer,text,text,text,boolean) from public,anon,authenticated,service_role;
grant execute on function public.contacts_manual_editor_b2(text,text,text,uuid,uuid,uuid) to service_role;
grant execute on function public.contacts_manual_save_b2(text,text,text,uuid,uuid,uuid,uuid,integer,text,text,text,boolean) to service_role;

-- Group display uses the latest named CRM source first. A group is still
-- a set of independent sources. The consistency fence includes the manual
-- name, so a queued or missed update cannot expose an obsolete projection.
create or replace function public.contacts_projection_refresh_lead_group_1091(p_workspace text,p_location text,p_group text)
returns void language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  delete from public.contacts_projection_groups_1091 where workspace_id=p_workspace and location_id=p_location and group_key=p_group;
  with visible as materialized (
    select 'legacy:'||s.source_id as source_id,s.source_at,s.first_name,s.email,l.campaign_id,l.prize_id
    from public.contacts_projection_sources_1091 s
    join public.leads l on l.id::text=s.source_id and l.campaign_id::text=s.source_parent_id
    join public.campaigns c on c.id=l.campaign_id and c.merchant_id=p_location
    where s.workspace_id=p_workspace and s.location_id=p_location and s.group_key=p_group and s.source_kind='lead'
      and public.contacts_history_lead_visible_1091(p_workspace,l.id::text) is true
      and not exists(select 1 from public.archived_leads a where a.id=l.id)
    union all
    select 'crm:'||s.source_id as source_id,s.source_at,s.first_name,s.email,null::text as campaign_id,null::text as prize_id
    from public.contacts_projection_sources_1091 s
    where s.workspace_id=p_workspace and s.location_id=p_location and s.group_key=p_group and s.source_kind='crm'
      and s.source_parent_id is not null

  ), play_keys as materialized (
    select campaign_id,'lead:'||substr(source_id,8) as participation_id from visible
    union
    select v.campaign_id,'session:'||(e.metadata->>'sessionId')
    from visible v join public.campaign_events e on e.campaign_id=v.campaign_id and e.lead_id=substr(v.source_id,8)
    where e.event_type in ('lead_created','game_played') and nullif(e.metadata->>'sessionId','') is not null
  ), plays as materialized (
    select distinct cp.campaign_id,cp.participation_id,cp.created_at from play_keys k
    join public.campaign_participations cp using(campaign_id,participation_id)
  )
  insert into public.contacts_projection_groups_1091(workspace_id,location_id,group_key,email,first_name,
      first_source_at,last_source_at,source_count,participation_count,prize_count,representative_id,first_participation_at,last_participation_at)
    select p_workspace,p_location,p_group,
      (array_agg(email order by source_at desc,source_id desc))[1],
      (array_agg(btrim(first_name) order by (source_id like 'crm:%') desc,source_at desc,source_id desc) filter(where length(btrim(coalesce(first_name,'')))>0))[1],
      min(source_at),max(source_at),count(*),(select count(*) from plays),count(*) filter(where prize_id is not null),
      (array_agg(source_id order by source_at desc,source_id desc))[1],
      (select min(created_at) from plays),(select max(created_at) from plays)
    from visible having count(*)>0;
end $$;

create or replace function public.contacts_projection_ingest_manual_1091()
returns text language plpgsql security definer set search_path=pg_catalog,public as $$
declare item public.contacts_projection_crm_pending_1091%rowtype; changed jsonb; facts jsonb; entry record;
begin
  if public.contacts_history_erasure_unverified_1091() then return 'blocked'; end if;
  select * into item from public.contacts_projection_crm_pending_1091 order by priority,queued_at,contact_id for update skip locked limit 1;
  if not found then return 'idle'; end if;
  perform pg_advisory_xact_lock(hashtextextended('contacts-crm:'||item.contact_id::text,0));
  -- Use one copy of the authoritative rows for both group locking and writes.
  -- If an assignment changes concurrently, the reader fences the old copy
  -- until it is reconciled. A different group must never slip past the locks.
  select coalesce(jsonb_agg(to_jsonb(f)||jsonb_build_object('display_name',nullif(concat_ws(' ',c.manual_first_name,c.manual_last_name),''))),'[]'::jsonb) into facts
    from public.contacts_projection_manual_facts_1091(null,item.contact_id) f
    join public.crm_contacts c on c.id=f.contact_id and c.scope_id=f.scope_id and c.workspace_id=f.workspace_id;
  with affected as (
    select s.workspace_id,s.location_id,s.group_key from public.contacts_projection_sources_1091 s
      where s.source_kind='crm' and s.source_parent_id=item.contact_id::text
    union
    select f.workspace_id,f.location_id,f.group_key
      from jsonb_to_recordset(facts) as f(workspace_id text,location_id text,group_key text)
  ) select coalesce(jsonb_agg(to_jsonb(affected)),'[]'::jsonb) into changed from affected;
  for entry in select distinct x.workspace_id,x.location_id,x.group_key from jsonb_to_recordset(changed) as x(workspace_id text,location_id text,group_key text)
    order by x.workspace_id,x.location_id,x.group_key loop
    perform pg_advisory_xact_lock(hashtextextended(jsonb_build_array('contacts-group',entry.workspace_id,entry.location_id,entry.group_key)::text,0));
  end loop;
  delete from public.contacts_projection_sources_1091 where source_kind='crm' and source_parent_id=item.contact_id::text;
  insert into public.contacts_projection_sources_1091(workspace_id,location_id,source_kind,source_id,group_key,source_revision,source_at,first_name,email,source_parent_id)
    select f.workspace_id,f.location_id,'crm',f.source_id,f.group_key,item.revision,f.source_at,f.display_name,f.email,f.contact_id::text
    from jsonb_to_recordset(facts) as f(workspace_id text,location_id text,source_id text,
      group_key text,source_at timestamptz,email text,contact_id uuid,display_name text);
  for entry in select distinct x.workspace_id,x.location_id,x.group_key from jsonb_to_recordset(changed) as x(workspace_id text,location_id text,group_key text)
    order by x.workspace_id,x.location_id,x.group_key loop
    perform public.contacts_projection_refresh_lead_group_1091(entry.workspace_id,entry.location_id,entry.group_key);
  end loop;
  delete from public.contacts_projection_crm_pending_1091 where contact_id=item.contact_id and revision=item.revision;
  return 'processed';
end $$;

create or replace function public.contacts_projection_b1_list_1091(
  p_user text,p_workspace text,p_location text,p_query text,p_page integer,p_limit integer,
  p_source text,p_marketing text,p_sort text
) returns jsonb language sql volatile security definer set search_path=pg_catalog,public as $$
with permitted as materialized (
  select m.id from public.merchant_workspace_memberships m
  join public.merchants l on l.id=p_location and l.workspace_id=m.workspace_id and l.location_status='active'
  join public.merchant_membership_locations ml on ml.membership_id=m.id and ml.merchant_id=l.id
  where m.merchant_user_id=p_user and m.workspace_id=p_workspace and m.status='active' and m.role in ('owner','admin','manager')
    and p_page between 1 and 99999 and (p_limit between 1 and 100 or (p_limit between 101 and 1001 and m.role in ('owner','admin'))) and length(coalesce(p_query,''))<=100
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
  select f.*, nullif(concat_ws(' ',c.manual_first_name,c.manual_last_name),'') as display_name
  from allowed_scope a join public.contacts_projection_manual_facts_1091(p_location) f on f.scope_id=a.id
  join public.crm_contacts c on c.id=f.contact_id and c.scope_id=f.scope_id and c.workspace_id=f.workspace_id
  where f.workspace_id=p_workspace
), manual_difference as (
  (select source_id,contact_id::text,source_at,email,group_key,display_name from manual_expected
  except select source_id,source_parent_id,source_at,email,group_key,first_name from public.contacts_projection_sources_1091
    where workspace_id=p_workspace and location_id=p_location and source_kind='crm')
  union all
  (select source_id,source_parent_id,source_at,email,group_key,first_name from public.contacts_projection_sources_1091
    where workspace_id=p_workspace and location_id=p_location and source_kind='crm'
  except select source_id,contact_id::text,source_at,email,group_key,display_name from manual_expected)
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

create or replace function public.contacts_history_list_1091(
  p_user text, p_workspace text, p_location text, p_query text, p_page integer, p_limit integer,
  p_crm_verified boolean, p_anchor text, p_source text, p_marketing text, p_sort text
) returns jsonb language sql volatile security definer set search_path = pg_catalog, public as $$
with permitted as materialized (
  select m.id as membership_id, m.role
  from public.merchant_workspace_memberships m
  join public.merchants l on l.id = p_location and l.workspace_id = m.workspace_id and l.location_status = 'active'
  join public.merchant_membership_locations ml on ml.membership_id = m.id and ml.merchant_id = l.id
  where m.merchant_user_id = p_user and m.workspace_id = p_workspace and m.status = 'active'
    and m.role in ('owner', 'admin', 'manager', 'cashier', 'analyst')
    and p_page between 1 and 99999 and p_limit between 1 and 1001
    and length(coalesce(p_query, '')) <= 100 and length(coalesce(p_anchor, '')) <= 200
    and p_source in ('all','game','loyalty','import','manual')
    and p_marketing in ('all','unknown','not_allowed','opposed','allowed','unreachable')
    and p_sort in ('recent','first','participations','gains','name')
  for share of m, l, ml
), crm_scope as materialized (
  select s.id as scope_id
  from permitted p
  join public.customer_scope_locations sl on sl.workspace_id=p_workspace and sl.location_id=p_location
    and sl.valid_from <= now() and (sl.valid_until is null or sl.valid_until > now())
  join public.customer_scopes s on s.workspace_id=p_workspace and s.id=sl.scope_id and s.status='active'
  where p_crm_verified is true and p.role in ('owner','admin','manager')
    and (select count(*) from public.customer_scope_locations candidate
      where candidate.workspace_id=p_workspace and candidate.location_id=p_location
        and candidate.valid_from<=now() and (candidate.valid_until is null or candidate.valid_until>now())) = 1
  for update of s for share of sl
), scope_locations as materialized (
  select historical.scope_id, historical.location_id
  from public.customer_scope_locations historical
  join crm_scope s on s.scope_id=historical.scope_id
  where historical.workspace_id=p_workspace
  for share of historical
), crm_allowed as materialized (
  select s.scope_id
  from crm_scope s cross join permitted p
  where not exists (
    select 1 from scope_locations historical
    where historical.scope_id=s.scope_id and not exists (
      select 1 from public.merchant_membership_locations ml
      where ml.membership_id=p.membership_id and ml.merchant_id=historical.location_id for share
    )
  )
), facts as materialized (
  select 'legacy:' || l.id as id, l.first_name, l.email, l.created_at, l.prize_id,
    'game'::text as source, public.contacts_history_email_1091(l.email) as canonical,
    l.id as legacy_id, l.campaign_id, c.title as campaign_title, l.contact_pending, l.status,
    coalesce(l.prize_label_snapshot, prize.label) as prize_label_snapshot, l.redeemed_at, l.marketing_consent, l.consent_timestamp,
    null::uuid as crm_contact_id, null::uuid as crm_point_id, null::uuid as crm_scope_id,
    'unknown'::text as marketing_state, l.created_at as activity_at
  from public.leads l
  join public.campaigns c on c.id = l.campaign_id and c.merchant_id = p_location
  left join public.prizes prize on prize.id=l.prize_id and prize.campaign_id=c.id
  cross join permitted
  where not public.contacts_history_erasure_unverified_1091()
    and public.contacts_history_lead_visible_1091(p_workspace,l.id::text) is true
    and not exists (select 1 from public.archived_leads a where a.id = l.id)
  union all
  select 'crm:' || c.id::text || ':' || coalesce(cp.id::text, 'none'), nullif(concat_ws(' ',c.manual_first_name,c.manual_last_name),''), cp.value,
    c.created_at, null::text, coalesce(c.source, 'unknown'), public.contacts_history_email_1091(cp.value),
    null::text, null::text, null::text, null::boolean, null::text,
    null::text, null::timestamptz, null::boolean, null::timestamptz,
    c.id, cp.id, c.scope_id,
    case when exists(select 1 from public.crm_consent_events e where e.workspace_id=c.workspace_id
      and e.scope_id=c.scope_id and e.contact_id=c.id and e.purpose='marketing_email' and e.action='opposed') then 'opposed'
    when exists(select 1 from public.crm_consent_preferences pref where pref.workspace_id=c.workspace_id
      and pref.scope_id=c.scope_id and pref.contact_id=c.id and pref.contact_point_id=cp.id
      and pref.purpose='marketing_email' and pref.latest_action in ('refused','withdrawn')) then 'not_allowed'
    else 'unknown' end,
    greatest(c.created_at,coalesce((select max(e.occurred_at) from public.crm_consent_events e
      where e.workspace_id=c.workspace_id and e.scope_id=c.scope_id and e.contact_id=c.id
        and e.contact_point_id=cp.id),c.created_at))
  from public.crm_contacts c
  join crm_allowed s on s.scope_id=c.scope_id
  left join public.crm_contact_points cp on cp.workspace_id=c.workspace_id and cp.scope_id=c.scope_id
    and cp.contact_id=c.id and cp.kind='email'
  -- CRM origin alone does not establish a right to expose a loyalty source.
  -- Exclude it before grouping, search, counts, detail and export until a
  -- per-card link and authorization are available in the same snapshot.
  where c.workspace_id=p_workspace and c.source is distinct from 'loyalty'
    and (c.source is distinct from 'manual' or public.contacts_history_manual_visible_1091(c.workspace_id,c.scope_id,c.id))
    and not public.contacts_history_is_projection_1091(c.id)
), keyed as materialized (
  select *, (case when canonical is null then 'source:' || id else 'email:' || canonical end) collate "C" as grouping_key
  from facts
), anchor_group as materialized (
  -- The anchor is resolved only among already authorized, undeleted facts.
  select grouping_key from keyed where p_anchor is not null and id=p_anchor
), scoped_keyed as materialized (
  select * from keyed k
  where p_anchor is null or exists(select 1 from anchor_group a where a.grouping_key=k.grouping_key)
), authorized_plays as materialized (
  select cp.campaign_id, cp.participation_id, cp.created_at
  from public.campaign_participations cp
  join public.campaigns c on c.id=cp.campaign_id and c.merchant_id=p_location
  cross join permitted
), lead_play_keys as materialized (
  select grouping_key, campaign_id, 'lead:' || legacy_id as participation_id
  from scoped_keyed where legacy_id is not null
), session_play_keys as materialized (
  -- Resolve source/session links first. Otherwise a planner can join every
  -- contact to every play in the campaign before testing the event evidence.
  select k.grouping_key, k.campaign_id, 'session:' || (e.metadata->>'sessionId') as participation_id
  from public.campaign_events e
  join scoped_keyed k on k.campaign_id=e.campaign_id and k.legacy_id=e.lead_id
  where k.legacy_id is not null and e.event_type in ('lead_created','game_played')
    and nullif(e.metadata->>'sessionId','') is not null
), linked_participations as materialized (
  -- Only existing lead/session evidence links a play to a contact. The
  -- canonical view de-duplicates plays and excludes unfinished forms.
  select k.grouping_key, cp.campaign_id, cp.participation_id, cp.created_at
  from lead_play_keys k join authorized_plays cp using (campaign_id, participation_id)
  union
  select k.grouping_key, cp.campaign_id, cp.participation_id, cp.created_at
  from session_play_keys k join authorized_plays cp using (campaign_id, participation_id)
), participation_stats as materialized (
  select grouping_key, count(*) as participations, min(created_at) as first_participation,
    max(created_at) as last_participation
  from linked_participations group by grouping_key
), grouped as materialized (
  select grouping_key,
    (array_agg(id order by created_at desc, id desc))[1] as representative_id,
    (array_agg(email order by created_at desc, id desc))[1] as email,
    (array_agg(btrim(first_name) order by (crm_contact_id is not null) desc, created_at desc, id desc) filter (where length(btrim(coalesce(first_name, ''))) > 0))[1] as first_name,
    count(*) as source_count,
    count(*) filter (where prize_id is not null) as prize_sources,
    array_agg(distinct source order by source) as sources,
    case when bool_or(marketing_state='opposed') then 'opposed'
      when bool_or(marketing_state='not_allowed') then 'not_allowed' else 'unknown' end as marketing,
    min(created_at) as first_at, max(activity_at) as last_at,
    min(created_at) filter(where crm_contact_id is not null) as crm_created_at,
    bool_or(coalesce(p_query, '') = '' or position(lower(p_query) in lower(coalesce(first_name, ''))) > 0
      or position(lower(p_query) in lower(coalesce(email, ''))) > 0) as matches
  from scoped_keyed group by grouping_key
), filtered as materialized (
  select g.*, coalesce(p.participations,0) as participations, p.first_participation, p.last_participation,
    greatest(g.last_at, coalesce(p.last_participation,g.last_at)) as last_activity
  from grouped g left join participation_stats p on p.grouping_key=g.grouping_key
  where g.matches and (p_source='all' or p_source=any(g.sources))
    and (p_marketing='all' or p_marketing=g.marketing)
),
page_rows as (
  select *, row_number() over (order by
    case when p_sort='name' then lower(coalesce(first_name,email,'')) end asc,
    case when p_sort='first' then first_participation end asc nulls last,
    case when p_sort='participations' then participations end desc,
    case when p_sort='gains' then prize_sources end desc,
    last_activity desc, representative_id desc) as sort_rank
  from filtered order by sort_rank
  limit p_limit offset case when p_anchor is null then (p_page - 1) * p_limit else 0 end
), selected_group as materialized (
  select grouping_key from keyed where p_anchor is not null and id=p_anchor
), history_items as materialized (
  select k.id, k.source, k.first_name, k.email, k.created_at, k.campaign_title, k.contact_pending, k.status,
    k.prize_label_snapshot, k.redeemed_at, k.marketing_consent, k.consent_timestamp,
    case when k.legacy_id is not null then 'legacy' else 'crm' end as kind,
    null::text as purpose, null::text as consent_action, null::text as notice_version,
    null::text as consent_source, null::timestamptz as recorded_at
  from scoped_keyed k join selected_group selected on selected.grouping_key=k.grouping_key
  union all
  select 'consent:' || e.id::text, 'consent'::text, null::text, null::text, e.occurred_at,
    null::text, null::boolean, null::text, null::text, null::timestamptz, null::boolean, null::timestamptz,
    'consent'::text, e.purpose, e.action, e.notice_version, e.source, e.recorded_at
  from public.crm_consent_events e
  join scoped_keyed k on k.crm_contact_id=e.contact_id and k.crm_point_id=e.contact_point_id
    and k.crm_scope_id=e.scope_id
  join selected_group selected on selected.grouping_key=k.grouping_key
  where e.workspace_id=p_workspace
  union all
  -- Only a recorded send time is evidence of an outgoing reward email. The
  -- recipient, provider identifier, subject and webhook payload stay private.
  select 'reward-email:' || d.id::text, 'email'::text, null::text, null::text, d.sent_at,
    k.campaign_title, null::boolean, 'sent'::text, null::text, null::timestamptz, null::boolean, null::timestamptz,
    'email'::text, null::text, null::text, null::text, null::text, null::timestamptz
  from scoped_keyed k join selected_group selected on selected.grouping_key=k.grouping_key
  join public.reward_email_deliveries d on d.lead_id=k.legacy_id and d.campaign_id=k.campaign_id
  where k.legacy_id is not null and d.sent_at is not null
), history_rows as (
  select * from history_items order by created_at desc, id desc limit p_limit offset (p_page - 1) * p_limit
)
select jsonb_build_object(
  'authorized', exists(select 1 from permitted),
  'historicalIncomplete', exists(select 1 from permitted) and public.contacts_history_erasure_unverified_1091(),
  'crmIncomplete', exists(select 1 from permitted)
    and exists(select 1 from public.customer_scope_locations candidate where candidate.workspace_id=p_workspace
      and candidate.location_id=p_location and candidate.valid_from<=now() and (candidate.valid_until is null or candidate.valid_until>now()))
    and not exists(select 1 from crm_allowed),
  'loyaltyIncomplete', exists(select 1 from public.crm_contacts c join crm_allowed a on a.scope_id=c.scope_id
    where c.workspace_id=p_workspace and c.source='loyalty'),
  'total', (select count(*) from filtered),
  'uniqueAddresses', (select count(*) from filtered where grouping_key like 'email:%'),
  'sources', coalesce((select sum(source_count) from filtered), 0),
  'participations', coalesce((select sum(participations) from filtered), 0),
  'rows', coalesce((select jsonb_agg(jsonb_build_object(
    'id', representative_id, 'email', email, 'firstName', first_name,
    'sources', source_count, 'sourceTypes', sources, 'marketing', marketing, 'prizeSources', prize_sources,
    'participations', participations, 'firstParticipationAt', first_participation,
    'lastParticipationAt', last_participation, 'firstSourceAt', first_at, 'lastSourceAt', last_at, 'crmCreatedAt', crm_created_at
  ) order by sort_rank) from page_rows), '[]'::jsonb),
  'historyTotal', (select count(*) from history_items),
  'history', coalesce((select jsonb_agg(jsonb_build_object(
    'id', id, 'kind', kind, 'source', source, 'firstName', first_name, 'email', email, 'createdAt', created_at,
    'campaignTitle', campaign_title, 'contactPending', contact_pending, 'status', status,
    'prizeLabel', prize_label_snapshot, 'redeemedAt', redeemed_at,
    'historicalMarketingChoice', marketing_consent, 'historicalChoiceAt', consent_timestamp,
    'purpose', purpose, 'consentAction', consent_action, 'noticeVersion', notice_version,
    'consentSource', consent_source, 'recordedAt', recorded_at
  ) order by created_at desc, id desc) from history_rows), '[]'::jsonb)
);
$$;
commit;
