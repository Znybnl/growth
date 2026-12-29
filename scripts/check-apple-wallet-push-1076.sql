select has_function_privilege('service_role','public.apple_wallet_push_targets_1076(uuid,bigint)','execute') as targets_service_only,
 not has_function_privilege('authenticated','public.apple_wallet_push_targets_1076(uuid,bigint)','execute') as targets_clients_denied,
 has_function_privilege('service_role','public.apple_wallet_push_remove_1076(uuid,text,text,text)','execute') as removal_service_only,
 not has_function_privilege('anon','public.apple_wallet_push_remove_1076(uuid,text,text,text)','execute') as removal_clients_denied;
