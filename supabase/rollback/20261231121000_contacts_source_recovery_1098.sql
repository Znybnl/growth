begin;

lock table crm_source_recovery.checkpoint in access exclusive mode;
do $$
begin
  if exists (select 1 from crm_source_recovery.checkpoint where armed or not suspended or revision<>0)
    or exists (select 1 from crm_source_recovery.operation)
    or exists (select 1 from crm_source_recovery.coverage) then
    raise exception 'Contacts recovery has been armed; preserve integration and suspend access';
  end if;
end
$$;

drop trigger contacts_discard_erased_sources_1098 on crm_source_recovery.erasure;
drop function crm_source_recovery.discard_projected_sources();
drop index public.contacts_projection_source_erasure_1098;
drop function public.contacts_with_recovery_1098(text,jsonb,jsonb);
drop function public.crm_legacy_history_available_1098(text,boolean,jsonb);

drop function public.contacts_pilot_1098(text,uuid,jsonb);

create or replace function public.contacts_history_is_projection_1091(p_contact uuid)
returns boolean language plpgsql stable set search_path = pg_catalog as $body$
declare found_projection boolean;
begin
  if to_regclass('public.crm_history_links_1038') is null then return false; end if;
  execute 'select exists(select 1 from public.crm_history_links_1038 where contact_id = $1)'
    into found_projection using p_contact;
  return found_projection;
end $body$;
create or replace function public.contacts_history_erasure_unverified_1091()
returns boolean language sql stable set search_path = pg_catalog as $$
  select to_regclass('public.crm_erasure_journal') is not null
      or to_regclass('public.crm_history_links_1038') is not null
$$;
create or replace function public.contacts_history_lead_visible_1091(p_workspace text,p_lead text)
returns boolean language sql stable as $$ select true $$;
create or replace function public.contacts_projection_readiness_1091(p_workspace text,p_location text)
returns boolean language sql stable set search_path=pg_catalog as $$ select false $$;
create or replace function public.contacts_projection_leads_current_1091(p_workspace text,p_location text)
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
create or replace function public.contacts_projection_ingest_lead_1091()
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

drop function crm_source_recovery.contacts_covered(text);
create or replace function public.contacts_projection_reconcile_1091(p_location text,p_limit integer)
returns integer language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare v_count integer;
begin
  if p_location is null or p_limit is null or p_limit not between 1 and 200 then raise exception 'Invalid projection reconciliation'; end if;
  if public.contacts_history_erasure_unverified_1091() or not coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false) then return 0; end if;
  insert into public.contacts_projection_pending_1091(lead_id,campaign_id,priority)
  select s.source_id,s.source_parent_id,1 from public.contacts_projection_sources_1091 s
  left join public.leads l on l.id::text=s.source_id
  left join public.campaigns c on c.id=l.campaign_id and c.merchant_id=p_location
  where s.location_id=p_location and s.source_kind='lead' and s.source_parent_id is not null
    and (l.id is null or c.id is null or l.campaign_id::text is distinct from s.source_parent_id
      or l.first_name is distinct from s.first_name or l.email is distinct from s.email or l.created_at is distinct from s.source_at
      or public.contacts_history_lead_visible_1091(s.workspace_id,s.source_id) is distinct from true
      or exists(select 1 from public.archived_leads a where a.id=l.id))
  order by s.workspace_id,s.source_id limit p_limit on conflict(lead_id,campaign_id) do nothing;
  get diagnostics v_count=row_count;
  return v_count;
end $$;

commit;
