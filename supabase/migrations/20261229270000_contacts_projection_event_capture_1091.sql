begin;
set local search_path=pg_catalog,public;

-- Lookup of linked participation evidence; the queue stores only source IDs,
-- never a session token, address or event payload.
create index contacts_projection_event_session_1091 on public.campaign_events(campaign_id,(metadata->>'sessionId'),lead_id)
  where event_type in ('lead_created','game_played') and lead_id is not null and nullif(metadata->>'sessionId','') is not null;

create function public.contacts_projection_enqueue_event_sources_1091(p_campaign text,p_lead text,p_session text)
returns void language sql volatile security definer set search_path=pg_catalog,public as $$
  insert into public.contacts_projection_pending_1091(lead_id,campaign_id,priority)
  select distinct affected.lead_id,p_campaign,0 from (
    select p_lead as lead_id where p_lead is not null
    union
    select e.lead_id::text from public.campaign_events e
      where p_session is not null and e.campaign_id::text=p_campaign and e.event_type in ('lead_created','game_played')
        and e.lead_id is not null and nullif(e.metadata->>'sessionId','') is not null and e.metadata->>'sessionId'=p_session
  ) affected where affected.lead_id is not null and p_campaign is not null
  on conflict(lead_id,campaign_id) do update set revision=nextval('public.contacts_projection_revision_1091'),
    priority=0,queued_at=clock_timestamp();
$$;
create function public.contacts_projection_capture_event_1091()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  if not coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false) then
    if tg_op='DELETE' then return old; else return new; end if;
  end if;
  if tg_op in ('UPDATE','DELETE') and old.event_type in ('lead_created','game_played') then
    perform public.contacts_projection_enqueue_event_sources_1091(old.campaign_id::text,old.lead_id::text,nullif(old.metadata->>'sessionId',''));
  end if;
  if tg_op in ('INSERT','UPDATE') and new.event_type in ('lead_created','game_played') then
    perform public.contacts_projection_enqueue_event_sources_1091(new.campaign_id::text,new.lead_id::text,nullif(new.metadata->>'sessionId',''));
  end if;
  if tg_op='DELETE' then return old; else return new; end if;
end $$;
create trigger contacts_projection_capture_event_1091 after insert or update or delete on public.campaign_events
  for each row execute function public.contacts_projection_capture_event_1091();

create function public.contacts_projection_enqueue_archived_source_1091(p_id text)
returns void language sql volatile security definer set search_path=pg_catalog,public as $$
  insert into public.contacts_projection_pending_1091(lead_id,campaign_id,priority)
  select distinct p_id,source.campaign_id,0 from (
    select l.campaign_id::text as campaign_id from public.leads l where l.id::text=p_id
    union
    select s.source_parent_id from public.contacts_projection_sources_1091 s
      where s.source_kind='lead' and s.source_id=p_id and s.source_parent_id is not null
  ) source where p_id is not null and source.campaign_id is not null
  on conflict(lead_id,campaign_id) do update set revision=nextval('public.contacts_projection_revision_1091'),
    priority=0,queued_at=clock_timestamp();
$$;
create function public.contacts_projection_capture_archive_1091()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  if not coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false) then
    if tg_op='DELETE' then return old; else return new; end if;
  end if;
  if tg_op in ('UPDATE','DELETE') then perform public.contacts_projection_enqueue_archived_source_1091(old.id::text); end if;
  if tg_op in ('INSERT','UPDATE') and (tg_op='INSERT' or new.id is distinct from old.id) then
    perform public.contacts_projection_enqueue_archived_source_1091(new.id::text);
  end if;
  if tg_op='DELETE' then return old; else return new; end if;
end $$;
create trigger contacts_projection_capture_archive_1091 after insert or update or delete on public.archived_leads
  for each row execute function public.contacts_projection_capture_archive_1091();

revoke all on function public.contacts_projection_enqueue_event_sources_1091(text,text,text) from public,anon,authenticated,service_role;
revoke all on function public.contacts_projection_capture_event_1091() from public,anon,authenticated,service_role;
revoke all on function public.contacts_projection_enqueue_archived_source_1091(text) from public,anon,authenticated,service_role;
revoke all on function public.contacts_projection_capture_archive_1091() from public,anon,authenticated,service_role;
commit;
