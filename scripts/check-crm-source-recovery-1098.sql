-- Read-only. Run before and after the candidate, including with SQL Editor.
select to_regclass('crm_source_recovery.checkpoint') is not null as candidate_present,
  to_regclass('public.archived_leads') is not null as archive_present,
  to_regclass('public.archived_campaign_events') is not null as archived_events_present,
  to_regprocedure('public.purge_personal_data()') is not null as lifecycle_present,
  to_regprocedure('public.delete_empty_campaign_1098(text,text)') is not null as campaign_delete_present,
  (select count(*) from pg_catalog.pg_trigger
   where tgfoid = to_regprocedure('crm_source_recovery.guard_source()')
     and tgenabled in ('O', 'A')
     and tgrelid in (to_regclass('public.leads'), to_regclass('public.archived_leads'))) as source_guards,
  pg_catalog.has_schema_privilege('authenticated', to_regnamespace('crm_source_recovery'), 'usage') as browser_schema_access,
  pg_catalog.has_function_privilege('service_role',
    to_regprocedure('crm_source_recovery.stage_erasure(uuid,uuid,bigint,uuid,text[])'), 'execute') as service_can_stage,
  pg_catalog.has_function_privilege('service_role',
    to_regprocedure('crm_source_recovery.confirm_restored_absence(uuid)'), 'execute') as service_can_confirm_absence,
  pg_catalog.has_table_privilege('service_role',
    to_regclass('crm_source_recovery.erasure'), 'select,insert,update,delete,truncate,references,trigger') as service_can_access_journal,
  pg_catalog.has_function_privilege('service_role',
    to_regprocedure('crm_source_recovery.segment_state(text,text,uuid,bigint,uuid,timestamptz)'), 'execute') as service_can_check_segment,
  pg_catalog.has_function_privilege('anon',
    to_regprocedure('public.delete_empty_campaign_1098(text,text)'), 'execute') as anon_can_delete_campaign;
