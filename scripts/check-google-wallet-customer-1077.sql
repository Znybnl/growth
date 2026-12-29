select to_regprocedure('public.google_wallet_customer_material_1077(text,uuid,text,uuid,text,text,text,text)') is not null as fonction_presente,
 not has_function_privilege('anon','public.google_wallet_customer_material_1077(text,uuid,text,uuid,text,text,text,text)','execute') as anon_refuse,
 not has_function_privilege('authenticated','public.google_wallet_customer_material_1077(text,uuid,text,uuid,text,text,text,text)','execute') as authentifie_refuse,
 has_function_privilege('service_role','public.google_wallet_customer_material_1077(text,uuid,text,uuid,text,text,text,text)','execute') as serveur_autorise;
