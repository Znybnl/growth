-- Read-only postcheck; every result must be true.
select (select relrowsecurity from pg_class where oid='public.loyalty_pilot_authorizations_1066'::regclass) as rls_enabled,
       not has_table_privilege('anon','public.loyalty_pilot_authorizations_1066','select,insert,update,delete') as anon_denied,
       not has_table_privilege('authenticated','public.loyalty_pilot_authorizations_1066','select,insert,update,delete') as authenticated_denied,
       not has_table_privilege('service_role','public.loyalty_pilot_authorizations_1066','select,insert,update,delete') as service_denied,
       not exists(select 1 from public.loyalty_pilot_authorizations_1066) as initially_empty;
