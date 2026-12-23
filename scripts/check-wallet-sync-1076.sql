select coalesce((select relrowsecurity from pg_class where oid=to_regclass('public.wallet_sync_jobs_1076')),false) as rls_active,
 not has_table_privilege('service_role','public.wallet_sync_jobs_1076','select,insert,update,delete') as table_privee,
 not has_function_privilege('anon','public.wallet_sync_claim_1076(integer)','execute') as anon_refuse,
 not has_function_privilege('authenticated','public.wallet_sync_claim_1076(integer)','execute') as client_refuse,
 has_function_privilege('service_role','public.wallet_sync_claim_1076(integer)','execute') as serveur_autorise,
 (select count(*)=6 from pg_trigger where tgname in ('wallet_sync_card_1076','wallet_sync_stamp_1076','wallet_sync_reward_1076','wallet_sync_redemption_1076','wallet_sync_program_1076','wallet_sync_restriction_1076') and not tgisinternal) as declencheurs_presents;
