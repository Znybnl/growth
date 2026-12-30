-- Read-only catalogue check; emits no customer or token data.
with f as (select to_regprocedure('public.contacts_projection_enqueue_event_sources_1091(text,text,text)') as event_helper,
  to_regprocedure('public.contacts_projection_capture_event_1091()') as event_trigger,
  to_regprocedure('public.contacts_projection_enqueue_archived_source_1091(text)') as archive_helper,
  to_regprocedure('public.contacts_projection_capture_archive_1091()') as archive_trigger)
select to_regclass('public.contacts_projection_event_session_1091') is not null as index_present,
  event_helper is not null and event_trigger is not null and archive_helper is not null and archive_trigger is not null as functions_present,
  not coalesce(has_function_privilege('service_role',event_helper,'execute'),true)
    and not coalesce(has_function_privilege('service_role',archive_helper,'execute'),true) as helpers_private,
  exists(select 1 from pg_trigger where tgrelid=to_regclass('public.campaign_events') and tgname='contacts_projection_capture_event_1091' and not tgisinternal)
    and exists(select 1 from pg_trigger where tgrelid=to_regclass('public.archived_leads') and tgname='contacts_projection_capture_archive_1091' and not tgisinternal) as triggers_present
from f;
