begin;
do $$ begin
  if coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false)
    or exists(select 1 from public.contacts_projection_pending_1091) then
    raise exception 'Stop capture and reconcile projection queue before rollback';
  end if;
end $$;
drop trigger contacts_projection_capture_archive_1091 on public.archived_leads;
drop trigger contacts_projection_capture_event_1091 on public.campaign_events;
drop function public.contacts_projection_capture_archive_1091();
drop function public.contacts_projection_enqueue_archived_source_1091(text);
drop function public.contacts_projection_capture_event_1091();
drop function public.contacts_projection_enqueue_event_sources_1091(text,text,text);
drop index public.contacts_projection_event_session_1091;
commit;
