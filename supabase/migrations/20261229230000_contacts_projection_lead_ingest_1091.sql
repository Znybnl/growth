begin;
set local search_path = pg_catalog, public;

-- Candidate ingestion only. No reader, scheduler, public grant or readiness
-- assertion is installed. The existing erasure guard remains authoritative.
alter table public.contacts_projection_sources_1091 add column source_parent_id text;

-- Re-running an initial page must not overwrite a newer captured event.
create function public.contacts_projection_seed_leads_1091(p_location text,p_after text,p_limit integer)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare count_rows integer; last_id text;
begin
  if p_limit is null or p_limit<1 or p_limit>500 or p_location is null or length(p_location)>200
    or length(coalesce(p_after,''))>200 then raise exception 'Invalid seed request'; end if;
  if public.contacts_history_erasure_unverified_1091() then
    return jsonb_build_object('status','blocked','count',0,'cursor',p_after);
  end if;
  with selected as materialized (
    select l.id::text as lead_id,l.campaign_id::text as campaign_id
    from public.leads l join public.campaigns c on c.id=l.campaign_id
    join public.merchants m on m.id=c.merchant_id and m.location_status='active'
    where c.merchant_id=p_location and public.contacts_history_lead_visible_1091(m.workspace_id,l.id::text) is true and (p_after is null or l.id::text>p_after)
      and not exists(select 1 from public.archived_leads a where a.id=l.id)
    order by l.id::text limit p_limit
  ), queued as (
    insert into public.contacts_projection_pending_1091(lead_id,campaign_id,priority)
    select lead_id,campaign_id,1 from selected on conflict (lead_id,campaign_id) do nothing returning 1
  )
  select count(*)::integer,max(lead_id) into count_rows,last_id from selected;
  return jsonb_build_object('status','seeded','count',count_rows,'cursor',coalesce(last_id,p_after));
end $$;

-- Recompute one group from authoritative game and admissible manual CRM facts.
create function public.contacts_projection_refresh_lead_group_1091(p_workspace text,p_location text,p_group text)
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
    join public.crm_contacts c on c.id::text=s.source_parent_id and c.workspace_id=s.workspace_id and c.source='manual'
    join public.customer_scopes sc on sc.id=c.scope_id and sc.workspace_id=c.workspace_id and sc.status='active'
    join public.customer_scope_locations sl on sl.scope_id=sc.id and sl.workspace_id=sc.workspace_id
      and sl.location_id=s.location_id and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now())
    left join public.crm_contact_points cp on cp.contact_id=c.id and cp.workspace_id=c.workspace_id and cp.scope_id=c.scope_id
      and cp.kind='email' and s.source_id=c.id::text||':'||cp.id::text
    where s.workspace_id=p_workspace and s.location_id=p_location and s.group_key=p_group and s.source_kind='crm'
      and not public.contacts_history_is_projection_1091(c.id)
      and (cp.id is not null or (s.source_id=c.id::text||':none' and not exists(
        select 1 from public.crm_contact_points anycp where anycp.contact_id=c.id and anycp.workspace_id=c.workspace_id
          and anycp.scope_id=c.scope_id and anycp.kind='email')))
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
      (array_agg(btrim(first_name) order by source_at desc,source_id desc) filter(where length(btrim(coalesce(first_name,'')))>0))[1],
      min(source_at),max(source_at),count(*),(select count(*) from plays),count(*) filter(where prize_id is not null),
      (array_agg(source_id order by source_at desc,source_id desc))[1],
      (select min(created_at) from plays),(select max(created_at) from plays)
    from visible having count(*)>0;
end $$;

-- Consume a single authoritative lead event, in the same transaction as the
-- revision-checked acknowledgement. A stale event cannot delete a projection
-- already moved to another campaign. Capture is independently disabled by default.
create function public.contacts_projection_ingest_lead_1091()
returns text language plpgsql security definer set search_path=pg_catalog,public as $$
declare item public.contacts_projection_pending_1091%rowtype; fact record; canonical text; has_fact boolean;
  changed_groups jsonb; entry record;
begin
  if public.contacts_history_erasure_unverified_1091() then return 'blocked'; end if;
  select * into item from public.contacts_projection_pending_1091 order by priority,queued_at,lead_id,campaign_id
    for update skip locked limit 1;
  if not found then return 'idle'; end if;
  perform pg_advisory_xact_lock(hashtextextended('contacts-lead:'||item.lead_id,0));
  select m.workspace_id::text as workspace_id,m.id::text as location_id,l.id::text as source_id,
    l.first_name,l.email,l.created_at
  into fact from public.leads l join public.campaigns c on c.id=l.campaign_id
  join public.merchants m on m.id=c.merchant_id and m.location_status='active'
  where l.id::text=item.lead_id and l.campaign_id::text=item.campaign_id
    and public.contacts_history_lead_visible_1091(m.workspace_id,l.id::text) is true
    and not exists(select 1 from public.archived_leads a where a.id=l.id);
  has_fact:=found;
  select coalesce(jsonb_agg(jsonb_build_object('workspace_id',s.workspace_id,'location_id',s.location_id,'group_key',s.group_key)),'[]'::jsonb)
    into changed_groups from public.contacts_projection_sources_1091 s where s.source_kind='lead' and s.source_id=item.lead_id;
  if has_fact then
    canonical:=public.contacts_history_email_1091(fact.email);
    changed_groups:=changed_groups||jsonb_build_array(jsonb_build_object('workspace_id',fact.workspace_id,'location_id',fact.location_id,
      'group_key',case when canonical is null then 'source:legacy:'||fact.source_id else 'email:'||canonical end));
  end if;
  -- A deterministic order prevents cross-group moves from taking locks in
  -- opposite orders; no lock is taken on the customer game path.
  for entry in select distinct x.workspace_id,x.location_id,x.group_key
    from jsonb_to_recordset(changed_groups) as x(workspace_id text,location_id text,group_key text)
    order by x.workspace_id,x.location_id,x.group_key loop
    perform pg_advisory_xact_lock(hashtextextended(jsonb_build_array('contacts-group',entry.workspace_id,entry.location_id,entry.group_key)::text,0));
  end loop;
  if has_fact then
    delete from public.contacts_projection_sources_1091 s
      where s.source_kind='lead' and s.source_id=item.lead_id
        and (s.workspace_id,s.location_id) is distinct from (fact.workspace_id,fact.location_id);
    insert into public.contacts_projection_sources_1091
      (workspace_id,location_id,source_kind,source_id,group_key,source_revision,source_at,first_name,email,source_parent_id)
    values(fact.workspace_id,fact.location_id,'lead',fact.source_id,
      case when canonical is null then 'source:legacy:'||fact.source_id else 'email:'||canonical end,
      item.revision,fact.created_at,fact.first_name,fact.email,item.campaign_id)
    on conflict(workspace_id,location_id,source_kind,source_id) do update set
      group_key=excluded.group_key,source_revision=excluded.source_revision,source_at=excluded.source_at,
      first_name=excluded.first_name,email=excluded.email,source_parent_id=excluded.source_parent_id
      where public.contacts_projection_sources_1091.source_revision<excluded.source_revision;
  else
    delete from public.contacts_projection_sources_1091 s where s.source_kind='lead'
      and s.source_id=item.lead_id and s.source_parent_id=item.campaign_id;
  end if;
  for entry in select distinct x.workspace_id,x.location_id,x.group_key
    from jsonb_to_recordset(changed_groups) as x(workspace_id text,location_id text,group_key text)
    order by x.workspace_id,x.location_id,x.group_key loop
    perform public.contacts_projection_refresh_lead_group_1091(entry.workspace_id,entry.location_id,entry.group_key);
  end loop;
  delete from public.contacts_projection_pending_1091 where lead_id=item.lead_id
    and campaign_id=item.campaign_id and revision=item.revision;
  return 'processed';
end $$;
revoke all on function public.contacts_projection_seed_leads_1091(text,text,integer) from public,anon,authenticated,service_role;
revoke all on function public.contacts_projection_ingest_lead_1091() from public,anon,authenticated,service_role;
revoke all on function public.contacts_projection_refresh_lead_group_1091(text,text,text) from public,anon,authenticated,service_role;
commit;
