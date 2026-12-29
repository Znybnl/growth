select coalesce((select relrowsecurity from pg_class where oid=to_regclass('public.wallet_checkout_contexts_1076')),false) as rls_active,
 not has_table_privilege('service_role','public.wallet_checkout_contexts_1076','select,insert,update,delete') as table_privee,
 not has_function_privilege('service_role','public.wallet_checkout_begin_verified_1076(uuid,text,text,uuid,uuid,text,text,text,integer)','execute') as preuve_privee,
 not has_function_privilege('anon','public.wallet_checkout_begin_1076(uuid,text,text,uuid,uuid,text,text,integer)','execute') as emission_anon_refusee,
 not has_function_privilege('authenticated','public.wallet_checkout_begin_1076(uuid,text,text,uuid,uuid,text,text,integer)','execute') as emission_client_refusee,
 has_function_privilege('service_role','public.wallet_checkout_begin_1076(uuid,text,text,uuid,uuid,text,text,integer)','execute') as emission_serveur_autorisee,
 not has_function_privilege('anon','public.wallet_checkout_apply_1076(uuid,text,text,text,text,uuid,uuid)','execute') as anon_refuse,
 not has_function_privilege('authenticated','public.wallet_checkout_apply_1076(uuid,text,text,text,text,uuid,uuid)','execute') as client_refuse,
 has_function_privilege('service_role','public.wallet_checkout_apply_1076(uuid,text,text,text,text,uuid,uuid)','execute') as serveur_autorise;
