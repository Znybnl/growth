-- Read-only catalog diagnostics. No contact rows, credentials or migration
-- history entries are read. Presence alone does not establish safety to apply.
with history as (
  select n.oid schema_oid, c.oid table_oid
  from (select 1) anchor
  left join pg_catalog.pg_namespace n on n.nspname = 'supabase_migrations'
  left join pg_catalog.pg_class c on c.relnamespace = n.oid and c.relname = 'schema_migrations' and c.relkind in ('r', 'p')
)
select
  schema_oid is not null as migration_schema_exists,
  table_oid is not null as migration_history_exists,
  coalesce(pg_catalog.has_schema_privilege(current_user, schema_oid, 'USAGE'), false) as migration_schema_accessible,
  coalesce(pg_catalog.has_table_privilege(current_user, table_oid, 'SELECT'), false) as migration_history_readable,
  to_regclass('public.customer_scopes') is not null as scopes_present,
  to_regclass('public.customer_scope_locations') is not null as scope_locations_present,
  to_regclass('public.crm_contacts') is not null as contacts_present,
  to_regclass('public.crm_contact_points') is not null as contact_points_present,
  to_regclass('public.crm_consent_events') is not null as consent_events_present,
  to_regclass('public.crm_consent_preferences') is not null as consent_preferences_present,
  exists(select 1 from pg_catalog.pg_attribute a where a.attrelid=to_regclass('public.crm_contacts') and a.attname='source' and a.attnum>0 and not a.attisdropped) as contacts_source_present,
  to_regprocedure('public.list_crm_contacts_1044(text,text,text,uuid,text,text,text,integer,integer,boolean,uuid)') is not null as list_function_present,
  to_regprocedure('public.create_crm_contact_1044(text,text,text,uuid,text)') is not null as create_function_present
from history;
