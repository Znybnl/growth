select (select relrowsecurity from pg_class where oid='public.loyalty_pilot_audit_1066'::regclass) as rls_enabled,
 not has_table_privilege('service_role','public.loyalty_pilot_audit_1066','select,insert,update,delete') as audit_direct_denied,
 not has_function_privilege('authenticated','public.loyalty_pilot_admin_set_1066(text,text,uuid,text,text)','execute') as merchant_denied,
 not has_function_privilege('anon','public.loyalty_pilot_admin_list_1066()','execute') as anon_denied,
 has_function_privilege('service_role','public.loyalty_pilot_admin_set_1066(text,text,uuid,text,text)','execute') as server_allowed;
