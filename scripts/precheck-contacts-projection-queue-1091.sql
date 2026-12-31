select to_regclass('public.contacts_projection_capture_1091') is null as capture_absent,
       to_regclass('public.contacts_projection_pending_1091') is null as pending_absent,
       to_regclass('public.contacts_projection_revision_1091') is null as revision_absent,
       not exists(select 1 from pg_catalog.pg_trigger where tgrelid=to_regclass('public.leads')
         and tgname='contacts_projection_enqueue_1091' and not tgisinternal) as trigger_absent,
       to_regclass('public.leads') is not null as leads_present;
