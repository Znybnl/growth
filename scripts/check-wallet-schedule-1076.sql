select (select relrowsecurity from pg_class where oid='public.wallet_reconcile_control_1076'::regclass) as rls_enabled,
 not has_table_privilege('service_role','public.wallet_reconcile_control_1076','select') as direct_service_denied,
 not has_function_privilege('authenticated','public.wallet_reconcile_tick_1076(integer)','execute') as client_denied,
 has_function_privilege('service_role','public.wallet_reconcile_tick_1076(integer)','execute') as service_granted,
 has_function_privilege('service_role','public.wallet_sync_stats_1076()','execute') as stats_granted,
 has_function_privilege('service_role','public.wallet_sync_claim_provider_1076(integer,text)','execute') as provider_claim_granted,
 not has_function_privilege('authenticated','public.wallet_sync_claim_provider_1076(integer,text)','execute') as provider_claim_clients_denied;
