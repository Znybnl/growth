select (select relrowsecurity from pg_class where oid='public.loyalty_identity_restrictions_1066'::regclass) as rls_enabled,
 not has_table_privilege('service_role','public.loyalty_identity_restrictions_1066','select,insert,update,delete') as direct_table_denied,
 not has_function_privilege('anon','public.loyalty_restrict_identity_1066(text,uuid,uuid)','execute') as anon_denied,
 not has_function_privilege('authenticated','public.loyalty_restrict_identity_1066(text,uuid,uuid)','execute') as authenticated_denied,
 has_function_privilege('service_role','public.loyalty_restrict_identity_1066(text,uuid,uuid)','execute') as service_allowed,
 not has_function_privilege('service_role','public.loyalty_checkout_context_1062(uuid,text,text,text)','execute') as checkout_internal_private;
