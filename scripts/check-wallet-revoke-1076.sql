select to_regprocedure('public.wallet_replace_1076(text,uuid,text,uuid,text,text,text)') is not null as fonction_presente,
 has_function_privilege('service_role','public.wallet_replace_1076(text,uuid,text,uuid,text,text,text)','execute') as serveur_autorise,
 not has_function_privilege('anon','public.wallet_replace_1076(text,uuid,text,uuid,text,text,text)','execute') as anon_refuse,
 not has_function_privilege('authenticated','public.wallet_replace_1076(text,uuid,text,uuid,text,text,text)','execute') as client_refuse,
 exists(select 1 from pg_constraint where conrelid=to_regclass('public.wallet_cards_1076') and contype='u' and pg_get_constraintdef(oid)='UNIQUE (replaces_id)') as remplacement_unique;
