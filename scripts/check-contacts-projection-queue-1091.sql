with expected(name) as (values ('contacts_projection_capture_1091'),('contacts_projection_pending_1091')),
objects as (select e.name,c.oid,c.relrowsecurity from expected e
  left join pg_catalog.pg_class c on c.oid=to_regclass('public.'||e.name))
select count(*)=2 and bool_and(oid is not null) as tables_present,
       bool_and(coalesce(relrowsecurity,false)) as rls_enabled,
       bool_and(case when oid is null then false else
         not has_table_privilege('anon',oid,'select,insert,update,delete,truncate,references,trigger')
         and not has_table_privilege('authenticated',oid,'select,insert,update,delete,truncate,references,trigger')
         and not has_table_privilege('service_role',oid,'select,insert,update,delete,truncate,references,trigger') end) as no_application_access,
       (select count(*)=1 and bool_and(not enabled) from public.contacts_projection_capture_1091) as capture_disabled,
       case when to_regclass('public.contacts_projection_revision_1091') is null then false else
         not has_sequence_privilege('anon','public.contacts_projection_revision_1091','usage,select,update')
         and not has_sequence_privilege('authenticated','public.contacts_projection_revision_1091','usage,select,update')
         and not has_sequence_privilege('service_role','public.contacts_projection_revision_1091','usage,select,update') end as sequence_private,
       exists(select 1 from pg_catalog.pg_trigger where tgrelid=to_regclass('public.leads')
         and tgname='contacts_projection_enqueue_1091' and not tgisinternal and tgenabled<>'D') as trigger_installed,
       exists(select 1 from information_schema.columns where table_schema='public' and table_name='contacts_projection_pending_1091'
         and column_name='priority' and data_type='smallint') as bounded_priority_present
from objects;
