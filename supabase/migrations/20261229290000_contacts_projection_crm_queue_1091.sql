begin;
set local search_path=pg_catalog,public;

-- Private change capture only. This does not grant visibility, assert erasure
-- coverage or activate the projection. Consumer and reader remain separate.
create table public.contacts_projection_crm_pending_1091 (
  contact_id uuid primary key,
  revision bigint not null default nextval('public.contacts_projection_revision_1091') check(revision>0),
  queued_at timestamptz not null default clock_timestamp()
);
alter table public.contacts_projection_crm_pending_1091 enable row level security;
revoke all on public.contacts_projection_crm_pending_1091 from public,anon,authenticated,service_role;

create function public.contacts_projection_queue_crm_id_1091(p_contact uuid)
returns void language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  if p_contact is null or not coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false) then return; end if;
  insert into public.contacts_projection_crm_pending_1091(contact_id) values(p_contact)
  on conflict(contact_id) do update set revision=nextval('public.contacts_projection_revision_1091'),queued_at=clock_timestamp();
end $$;

create function public.contacts_projection_capture_crm_1091()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  if tg_table_name='crm_contacts' then
    if tg_op in ('UPDATE','DELETE') then perform public.contacts_projection_queue_crm_id_1091(old.id); end if;
    if tg_op in ('INSERT','UPDATE') then perform public.contacts_projection_queue_crm_id_1091(new.id); end if;
  else
    if tg_op in ('UPDATE','DELETE') then perform public.contacts_projection_queue_crm_id_1091(old.contact_id); end if;
    if tg_op in ('INSERT','UPDATE') then perform public.contacts_projection_queue_crm_id_1091(new.contact_id); end if;
  end if;
  if tg_op='DELETE' then return old; else return new; end if;
end $$;
create trigger contacts_projection_capture_crm_1091 after insert or update or delete on public.crm_contacts
  for each row execute function public.contacts_projection_capture_crm_1091();
create trigger contacts_projection_capture_crm_1091 after insert or update or delete on public.crm_contact_points
  for each row execute function public.contacts_projection_capture_crm_1091();

-- Pages are restartable: a queued later revision is never replaced by seed.
create function public.contacts_projection_seed_manual_1091(p_location text,p_after text,p_limit integer)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare v_count integer; v_cursor text;
begin
  if p_location is null or length(p_location)>200 or length(coalesce(p_after,''))>200 or p_limit is null or p_limit not between 1 and 200 then raise exception 'Invalid CRM seed'; end if;
  if public.contacts_history_erasure_unverified_1091() then return jsonb_build_object('status','blocked','count',0,'cursor',p_after); end if;
  with selected as materialized (
    select c.id from public.crm_contacts c
    join public.customer_scopes sc on sc.id=c.scope_id and sc.workspace_id=c.workspace_id and sc.status='active'
    join public.customer_scope_locations sl on sl.scope_id=sc.id and sl.workspace_id=sc.workspace_id and sl.location_id=p_location
      and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now())
    join public.merchants m on m.id=sl.location_id and m.workspace_id=c.workspace_id and m.location_status='active'
    where c.source='manual' and (p_after is null or c.id::text>p_after) and not public.contacts_history_is_projection_1091(c.id)
    order by c.id::text limit p_limit
  ), queued as (insert into public.contacts_projection_crm_pending_1091(contact_id) select id from selected on conflict do nothing returning 1)
  select count(*)::integer,max(id::text) into v_count,v_cursor from selected;
  return jsonb_build_object('status','seeded','count',v_count,'cursor',coalesce(v_cursor,p_after));
end $$;

-- One identity at a time; the queue contains no address or consent. The
-- identity remains canonical in CRM and only source references are projected.
create function public.contacts_projection_ingest_manual_1091()
returns text language plpgsql security definer set search_path=pg_catalog,public as $$
declare item public.contacts_projection_crm_pending_1091%rowtype; changed jsonb; entry record;
begin
  if public.contacts_history_erasure_unverified_1091() then return 'blocked'; end if;
  select * into item from public.contacts_projection_crm_pending_1091 order by queued_at,contact_id for update skip locked limit 1;
  if not found then return 'idle'; end if;
  perform pg_advisory_xact_lock(hashtextextended('contacts-crm:'||item.contact_id::text,0));
  with facts as materialized (
    select c.workspace_id,sl.location_id,c.id::text||':'||coalesce(cp.id::text,'none') as source_id,c.created_at,cp.value as email
    from public.crm_contacts c
    join public.customer_scopes sc on sc.id=c.scope_id and sc.workspace_id=c.workspace_id and sc.status='active'
    join public.customer_scope_locations sl on sl.scope_id=sc.id and sl.workspace_id=sc.workspace_id
      and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now())
    join public.merchants m on m.id=sl.location_id and m.workspace_id=c.workspace_id and m.location_status='active'
    left join public.crm_contact_points cp on cp.contact_id=c.id and cp.scope_id=c.scope_id and cp.workspace_id=c.workspace_id and cp.kind='email'
    where c.id=item.contact_id and c.source='manual' and not public.contacts_history_is_projection_1091(c.id)
  ), affected as (
    select s.workspace_id,s.location_id,s.group_key from public.contacts_projection_sources_1091 s
      where s.source_kind='crm' and s.source_parent_id=item.contact_id::text
    union
    select workspace_id,location_id,case when public.contacts_history_email_1091(email) is null then 'source:crm:'||source_id
      else 'email:'||public.contacts_history_email_1091(email) end from facts
  ) select coalesce(jsonb_agg(jsonb_build_object('workspace_id',workspace_id,'location_id',location_id,'group_key',group_key)),'[]'::jsonb) into changed from affected;
  for entry in select distinct x.workspace_id,x.location_id,x.group_key from jsonb_to_recordset(changed) as x(workspace_id text,location_id text,group_key text)
    order by x.workspace_id,x.location_id,x.group_key loop
    perform pg_advisory_xact_lock(hashtextextended(jsonb_build_array('contacts-group',entry.workspace_id,entry.location_id,entry.group_key)::text,0));
  end loop;
  delete from public.contacts_projection_sources_1091 where source_kind='crm' and source_parent_id=item.contact_id::text;
  insert into public.contacts_projection_sources_1091(workspace_id,location_id,source_kind,source_id,group_key,source_revision,source_at,first_name,email,source_parent_id)
    select c.workspace_id,sl.location_id,'crm',c.id::text||':'||coalesce(cp.id::text,'none'),
      case when public.contacts_history_email_1091(cp.value) is null then 'source:crm:'||c.id::text||':'||coalesce(cp.id::text,'none')
        else 'email:'||public.contacts_history_email_1091(cp.value) end,
      item.revision,c.created_at,null,cp.value,c.id::text
    from public.crm_contacts c
    join public.customer_scopes sc on sc.id=c.scope_id and sc.workspace_id=c.workspace_id and sc.status='active'
    join public.customer_scope_locations sl on sl.scope_id=sc.id and sl.workspace_id=sc.workspace_id
      and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now())
    join public.merchants m on m.id=sl.location_id and m.workspace_id=c.workspace_id and m.location_status='active'
    left join public.crm_contact_points cp on cp.contact_id=c.id and cp.scope_id=c.scope_id and cp.workspace_id=c.workspace_id and cp.kind='email'
    where c.id=item.contact_id and c.source='manual' and not public.contacts_history_is_projection_1091(c.id);
  for entry in select distinct x.workspace_id,x.location_id,x.group_key from jsonb_to_recordset(changed) as x(workspace_id text,location_id text,group_key text)
    order by x.workspace_id,x.location_id,x.group_key loop
    perform public.contacts_projection_refresh_lead_group_1091(entry.workspace_id,entry.location_id,entry.group_key);
  end loop;
  delete from public.contacts_projection_crm_pending_1091 where contact_id=item.contact_id and revision=item.revision;
  return 'processed';
end $$;
revoke all on function public.contacts_projection_seed_manual_1091(text,text,integer) from public,anon,authenticated,service_role;
revoke all on function public.contacts_projection_ingest_manual_1091() from public,anon,authenticated,service_role;

-- Internal readiness only: no data is returned and no reader is enabled.
-- Authorization and every historical location are rechecked in this snapshot.
create function public.contacts_projection_manual_ready_1091(p_user text,p_workspace text,p_location text)
returns boolean language sql volatile security definer set search_path=pg_catalog,public as $$
with permitted as materialized (
  select m.id from public.merchant_workspace_memberships m
  join public.merchants l on l.id=p_location and l.workspace_id=m.workspace_id and l.location_status='active'
  join public.merchant_membership_locations ml on ml.membership_id=m.id and ml.merchant_id=l.id
  where m.merchant_user_id=p_user and m.workspace_id=p_workspace and m.status='active' and m.role in ('owner','admin','manager')
  for share of m,l,ml
), scopes as materialized (
  select sc.id from public.customer_scopes sc join public.customer_scope_locations sl on sl.workspace_id=sc.workspace_id and sl.scope_id=sc.id
  cross join permitted where sc.workspace_id=p_workspace and sc.status='active' and sl.location_id=p_location
    and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now())
  for share of sc,sl
), history_sites as materialized (
  select sl.scope_id,sl.location_id from public.customer_scope_locations sl join scopes s on s.id=sl.scope_id
  where sl.workspace_id=p_workspace for share of sl
), allowed as materialized (
  select s.id from scopes s cross join permitted p where (select count(*) from scopes)=1
    and not exists(select 1 from history_sites sl where sl.scope_id=s.id
      and not exists(select 1 from public.merchant_membership_locations ml where ml.membership_id=p.id and ml.merchant_id=sl.location_id for share))
), expected as materialized (
  select c.id::text||':'||coalesce(cp.id::text,'none') as source_id,c.id::text as parent_id,c.created_at as source_at,cp.value as email,
    case when public.contacts_history_email_1091(cp.value) is null then 'source:crm:'||c.id::text||':'||coalesce(cp.id::text,'none')
      else 'email:'||public.contacts_history_email_1091(cp.value) end as group_key
  from public.crm_contacts c join allowed a on a.id=c.scope_id
  left join public.crm_contact_points cp on cp.contact_id=c.id and cp.scope_id=c.scope_id and cp.workspace_id=c.workspace_id and cp.kind='email'
  where c.workspace_id=p_workspace and c.source='manual' and not public.contacts_history_is_projection_1091(c.id)
), actual as materialized (
  select source_id,source_parent_id as parent_id,source_at,email,group_key from public.contacts_projection_sources_1091
  where workspace_id=p_workspace and location_id=p_location and source_kind='crm'
)
select case when not exists(select 1 from permitted) or not exists(select 1 from allowed)
  or public.contacts_history_erasure_unverified_1091()
  or not coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false)
  or exists(select 1 from public.contacts_projection_crm_pending_1091)
  then false else
    not exists(select 1 from public.crm_contacts c join allowed a on a.id=c.scope_id
      where c.workspace_id=p_workspace and c.source is distinct from 'manual' and c.source is distinct from 'loyalty'
        and not public.contacts_history_is_projection_1091(c.id))
    and not exists((select * from expected except select * from actual) union all (select * from actual except select * from expected))
  end;
$$;
revoke all on function public.contacts_projection_manual_ready_1091(text,text,text) from public,anon,authenticated,service_role;
revoke all on function public.contacts_projection_queue_crm_id_1091(uuid) from public,anon,authenticated,service_role;
revoke all on function public.contacts_projection_capture_crm_1091() from public,anon,authenticated,service_role;
commit;
