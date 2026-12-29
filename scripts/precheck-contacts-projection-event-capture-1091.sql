-- Read-only catalogue check; does not enable capture or modify data.
select to_regclass('public.campaign_events') is not null and to_regclass('public.archived_leads') is not null
  and to_regclass('public.leads') is not null and to_regclass('public.contacts_projection_sources_1091') is not null
  and to_regclass('public.contacts_projection_pending_1091') is not null and to_regclass('public.contacts_projection_capture_1091') is not null
  and to_regclass('public.contacts_projection_revision_1091') is not null as dependencies_present,
  not exists(select 1 from (values ('campaign_events','id'),('campaign_events','campaign_id'),('campaign_events','lead_id'),
    ('campaign_events','event_type'),('campaign_events','metadata'),('archived_leads','id'),('leads','id'),('leads','campaign_id'),
    ('contacts_projection_sources_1091','source_id'),('contacts_projection_sources_1091','source_kind'),('contacts_projection_sources_1091','source_parent_id'),
    ('contacts_projection_pending_1091','lead_id'),('contacts_projection_pending_1091','campaign_id'),('contacts_projection_pending_1091','priority')) expected(t,c)
    where not exists(select 1 from information_schema.columns x where x.table_schema='public' and x.table_name=expected.t and x.column_name=expected.c)) as columns_present,
  to_regclass('public.contacts_projection_event_session_1091') is null
    and to_regprocedure('public.contacts_projection_enqueue_event_sources_1091(text,text,text)') is null
    and to_regprocedure('public.contacts_projection_capture_event_1091()') is null
    and to_regprocedure('public.contacts_projection_enqueue_archived_source_1091(text)') is null
    and to_regprocedure('public.contacts_projection_capture_archive_1091()') is null
    and not exists(select 1 from pg_trigger where not tgisinternal and
      ((tgrelid=to_regclass('public.campaign_events') and tgname='contacts_projection_capture_event_1091')
        or (tgrelid=to_regclass('public.archived_leads') and tgname='contacts_projection_capture_archive_1091'))) as objects_absent,
  exists(select 1 from information_schema.columns where table_schema='public' and table_name='campaign_events'
    and column_name='metadata' and data_type='jsonb')
    and exists(select 1 from information_schema.columns where table_schema='public' and table_name='contacts_projection_sources_1091'
      and column_name='source_parent_id' and data_type='text') as types_compatible;
