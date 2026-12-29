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
    where c.merchant_id=p_location and (p_after is null or l.id::text>p_after)
      and not exists(select 1 from public.archived_leads a where a.id=l.id)
    order by l.id::text limit p_limit
  ), queued as (
    insert into public.contacts_projection_pending_1091(lead_id,campaign_id)
    select lead_id,campaign_id from selected on conflict (lead_id,campaign_id) do nothing returning 1
  )
  select count(*)::integer,max(lead_id) into count_rows,last_id from selected;
  return jsonb_build_object('status','seeded','count',count_rows,'cursor',coalesce(last_id,p_after));
end $$;

-- Consume a single authoritative lead event, in the same transaction as the
-- revision-checked acknowledgement. A stale event cannot delete a projection
-- already moved to another campaign. Capture is independently disabled by default.
create function public.contacts_projection_ingest_lead_1091()
returns text language plpgsql security definer set search_path=pg_catalog,public as $$
declare item public.contacts_projection_pending_1091%rowtype; fact record; canonical text;
begin
  if public.contacts_history_erasure_unverified_1091() then return 'blocked'; end if;
  select * into item from public.contacts_projection_pending_1091 order by queued_at,lead_id,campaign_id
    for update skip locked limit 1;
  if not found then return 'idle'; end if;
  perform pg_advisory_xact_lock(hashtextextended('contacts-lead:'||item.lead_id,0));
  select m.workspace_id::text as workspace_id,m.id::text as location_id,l.id::text as source_id,
    l.first_name,l.email,l.created_at
  into fact from public.leads l join public.campaigns c on c.id=l.campaign_id
  join public.merchants m on m.id=c.merchant_id and m.location_status='active'
  where l.id::text=item.lead_id and l.campaign_id::text=item.campaign_id
    and not exists(select 1 from public.archived_leads a where a.id=l.id);
  if found then
    canonical:=public.contacts_history_email_1091(fact.email);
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
  delete from public.contacts_projection_pending_1091 where lead_id=item.lead_id
    and campaign_id=item.campaign_id and revision=item.revision;
  return 'processed';
end $$;
revoke all on function public.contacts_projection_seed_leads_1091(text,text,integer) from public,anon,authenticated,service_role;
revoke all on function public.contacts_projection_ingest_lead_1091() from public,anon,authenticated,service_role;
commit;
