-- Lecture seule. Vérifier visuellement les résultats avant la migration.
begin transaction read only;
select current_database() as database_name, current_user as execution_role,
  current_setting('server_version_num')::integer >= 150000 as postgres_15_or_newer,
  has_schema_privilege(current_user, 'public', 'CREATE') as can_create_in_public;
select to_regclass('public.crm_contacts') as contacts,
  to_regclass('public.crm_contact_points') as contact_points,
  to_regclass('public.customer_scopes') as customer_scopes;
select c.relname, c.relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relname in ('crm_contacts','crm_contact_points','customer_scopes')
order by c.relname;
select c.relname, pg_has_role(current_user, c.relowner, 'USAGE') as can_modify_point_table
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relname='crm_contact_points';
select conname, pg_get_constraintdef(oid) as definition from pg_constraint
where conname in ('crm_contacts_scope_fk_1033','crm_contacts_scope_id_1033','crm_contact_points_contact_fk_1033')
and conrelid in (to_regclass('public.crm_contacts'),to_regclass('public.crm_contact_points')) order by conname;
select rolname from pg_roles where rolname in ('anon','authenticated','service_role') order by rolname;
select to_regclass('public.crm_consent_events') as events,
  to_regclass('public.crm_consent_events_event_sequence_seq') as event_sequence,
  to_regclass('public.crm_consent_preferences') as preferences,
  to_regclass('public.crm_contact_points_tenant_id_1033_idx') as point_index,
  to_regclass('public.crm_consent_events_point_1033_idx') as event_index,
  to_regprocedure('public.record_crm_consent_1033(uuid,text,uuid,uuid,uuid,text,text,text,text,timestamptz)') as record_function,
  to_regprocedure('public.protect_crm_contact_point_value_1033()') as guard_function;
select t.tgname from pg_trigger t where t.tgrelid=to_regclass('public.crm_contact_points')
  and t.tgname='crm_contact_point_value_guard_1033' and not t.tgisinternal;
rollback;
