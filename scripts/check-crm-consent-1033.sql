begin transaction read only;
select c.relname, c.relrowsecurity,
 has_table_privilege('anon', c.oid, 'select') anon_select,
 has_table_privilege('authenticated', c.oid, 'select') authenticated_select,
 has_table_privilege('anon', c.oid, 'select,insert,update,delete,truncate,references,trigger') anon_any,
 has_table_privilege('authenticated', c.oid, 'select,insert,update,delete,truncate,references,trigger') authenticated_any,
 has_table_privilege('service_role', c.oid, 'select') service_select,
 has_table_privilege('service_role', c.oid, 'insert') service_insert,
 has_table_privilege('service_role', c.oid, 'update') service_update,
 has_table_privilege('service_role', c.oid, 'delete') service_delete,
 has_table_privilege('service_role', c.oid, 'truncate,references,trigger') service_other,
 exists(select 1 from aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a where a.grantee=0) public_grant
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relname='crm_consent_events';
select c.relname, c.reloptions,
 has_table_privilege('anon', c.oid, 'select') anon_select,
 has_table_privilege('authenticated', c.oid, 'select') authenticated_select,
 has_table_privilege('anon', c.oid, 'select,insert,update,delete,truncate,references,trigger') anon_any,
 has_table_privilege('authenticated', c.oid, 'select,insert,update,delete,truncate,references,trigger') authenticated_any,
 has_table_privilege('service_role', c.oid, 'select') service_select,
 has_table_privilege('service_role', c.oid, 'insert,update,delete,truncate,references,trigger') service_write,
 exists(select 1 from aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a where a.grantee=0) public_grant
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relname='crm_consent_preferences';
select c.relname,
 has_sequence_privilege('anon', c.oid, 'usage') anon_usage,
 has_sequence_privilege('authenticated', c.oid, 'usage') authenticated_usage,
 has_sequence_privilege('service_role', c.oid, 'usage') service_usage,
 has_sequence_privilege('anon', c.oid, 'usage,select,update') anon_any,
 has_sequence_privilege('authenticated', c.oid, 'usage,select,update') authenticated_any,
 has_sequence_privilege('service_role', c.oid, 'usage,select,update') service_any,
 exists(select 1 from aclexplode(coalesce(c.relacl,acldefault('S',c.relowner))) a where a.grantee=0) public_grant
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relname='crm_consent_events_event_sequence_seq';
select p.polname,p.polcmd from pg_policy p where p.polrelid='public.crm_consent_events'::regclass;
select p.proname, p.prosecdef, p.proconfig,
 has_function_privilege('anon',p.oid,'execute') anon_execute,
 has_function_privilege('authenticated',p.oid,'execute') authenticated_execute,
 has_function_privilege('service_role',p.oid,'execute') service_execute
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname='public' and p.proname='record_crm_consent_1033';
select p.proname, p.prosecdef, p.proconfig,
 has_function_privilege('anon',p.oid,'execute') anon_execute,
 has_function_privilege('authenticated',p.oid,'execute') authenticated_execute,
 has_function_privilege('service_role',p.oid,'execute') service_execute
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname='public' and p.proname='protect_crm_contact_point_value_1033';
select t.tgname, t.tgenabled, pg_get_triggerdef(t.oid) definition
from pg_trigger t where t.tgrelid='public.crm_contact_points'::regclass
  and t.tgname='crm_contact_point_value_guard_1033' and not t.tgisinternal;
select c.conname,pg_get_constraintdef(c.oid) definition from pg_constraint c
where c.conrelid='public.crm_consent_events'::regclass order by c.conname;
select tablename,indexname,indexdef from pg_indexes where schemaname='public'
and (tablename='crm_consent_events' or indexname='crm_contact_points_tenant_id_1033_idx');
select count(*) events from public.crm_consent_events;
rollback;
