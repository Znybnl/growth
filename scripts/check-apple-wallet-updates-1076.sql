select
 (select count(*)=3 from pg_class where oid in ('public.apple_wallet_service_passes_1076'::regclass,'public.apple_wallet_update_clock_1076'::regclass,'public.apple_wallet_registrations_1076'::regclass) and relrowsecurity) as rls_enabled,
 not has_table_privilege('anon','public.apple_wallet_registrations_1076','select') as anonymous_denied,
 not has_table_privilege('authenticated','public.apple_wallet_registrations_1076','select') as authenticated_denied,
 not has_table_privilege('service_role','public.apple_wallet_registrations_1076','select') as direct_service_denied,
 has_function_privilege('service_role','public.apple_wallet_service_read_1076(uuid)','execute') as service_rpc_granted,
 not has_function_privilege('authenticated','public.apple_wallet_service_read_1076(uuid)','execute') as client_rpc_denied,
 exists(select 1 from pg_trigger where tgname='apple_wallet_mark_update_1076' and not tgisinternal) as sync_trigger_present;
