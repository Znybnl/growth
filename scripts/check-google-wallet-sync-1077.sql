select to_regprocedure('public.google_wallet_sync_state_1077(uuid,bigint)') is not null as fonction_presente,
 not has_function_privilege('anon','public.google_wallet_sync_state_1077(uuid,bigint)','execute') as anon_refuse,
 not has_function_privilege('authenticated','public.google_wallet_sync_state_1077(uuid,bigint)','execute') as authentifie_refuse,
 has_function_privilege('service_role','public.google_wallet_sync_state_1077(uuid,bigint)','execute') as serveur_autorise;
