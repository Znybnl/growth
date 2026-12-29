select to_regclass('public.loyalty_creation_requests_1111') is not null as table_presente,
 (select relrowsecurity from pg_class where oid='public.loyalty_creation_requests_1111'::regclass) as rls_active,
 not has_table_privilege('service_role','public.loyalty_creation_requests_1111','select,insert,update,delete') as acces_table_service_refuse,
 not has_table_privilege('authenticated','public.loyalty_creation_requests_1111','select,insert,update,delete') as acces_table_auth_refuse,
 not has_function_privilege('anon','public.loyalty_create_once_1111(text,text,text,uuid,uuid,integer,text,text,text[])','execute') as anon_refuse,
 not has_function_privilege('authenticated','public.loyalty_create_once_1111(text,text,text,uuid,uuid,integer,text,text,text[])','execute') as auth_refuse,
 has_function_privilege('service_role','public.loyalty_create_once_1111(text,text,text,uuid,uuid,integer,text,text,text[])','execute') as service_autorise;
