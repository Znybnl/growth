-- Read-only. All booleans must be true. No identifiers or contact details.
select
  (select relrowsecurity from pg_class where oid='public.crm_history_links_1038'::regclass) as rls_enabled,
  not has_table_privilege('anon','public.crm_history_links_1038','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and
    not has_table_privilege('authenticated','public.crm_history_links_1038','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')    and has_table_privilege('service_role','public.crm_history_links_1038','SELECT')
    and has_table_privilege('service_role','public.crm_history_links_1038','INSERT')
    and has_table_privilege('service_role','public.crm_history_links_1038','DELETE')
    and not has_table_privilege('service_role','public.crm_history_links_1038','UPDATE,TRUNCATE,REFERENCES,TRIGGER') as private_links,
  not has_function_privilege('authenticated','public.lock_crm_history_scope_1038(text,text,text,uuid)','EXECUTE') and
    not has_function_privilege('anon','public.lock_crm_history_journal_1038()','EXECUTE') and
    has_function_privilege('service_role','public.lock_crm_history_scope_1038(text,text,text,uuid)','EXECUTE') and
    has_function_privilege('service_role','public.lock_crm_history_journal_1038()','EXECUTE') as private_locks,
  position('public.crm_history_links_1038' in pg_get_functiondef(
    'public.list_crm_contacts_1044(text,text,text,uuid,text,text,text,integer,integer,boolean,uuid)'::regprocedure
  )) > 0 as current_contacts_excludes_bridge,
  not exists(select 1 from public.crm_history_links_1038) as empty_on_first_application;
