-- Read-only schema/privilege checks. Does not read contact rows.
with functions as (
  select to_regprocedure('public.list_crm_contacts_1044(text,text,text,uuid,text,text,text,integer,integer,boolean,uuid)') as list_fn,
         to_regprocedure('public.create_crm_contact_1044(text,text,text,uuid,text)') as create_fn
)
select
  exists(select 1 from information_schema.columns where table_schema='public' and table_name='crm_contacts' and column_name='source' and data_type='text') as source_column_present,
  list_fn is not null and create_fn is not null as functions_present,
  coalesce(not has_function_privilege('anon', list_fn, 'execute') and not has_function_privilege('authenticated', list_fn, 'execute') and not has_function_privilege('anon', create_fn, 'execute') and not has_function_privilege('authenticated', create_fn, 'execute'), false) as browser_execute_denied,
  coalesce(has_function_privilege('service_role', list_fn, 'execute') and has_function_privilege('service_role', create_fn, 'execute'), false) as service_execute_allowed,
  coalesce((select bool_and(p.prosecdef and p.proconfig @> array['search_path=pg_catalog, public']) from pg_proc p where p.oid in (list_fn, create_fn)), false) as secured_function_configuration,
  coalesce((select bool_and(c.relrowsecurity and not has_table_privilege('anon', c.oid, 'select') and not has_table_privilege('authenticated', c.oid, 'select')) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname in ('crm_contacts','crm_contact_points') having count(*)=2), false) as contact_tables_protected
from functions;
