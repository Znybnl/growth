select has_function_privilege('service_role','public.wallet_checkout_scan_1076(uuid,text,text,uuid,text,text,integer)','execute') as serveur_autorise,
 not has_function_privilege('anon','public.wallet_checkout_scan_1076(uuid,text,text,uuid,text,text,integer)','execute') as anon_refuse,
 not has_function_privilege('authenticated','public.wallet_checkout_scan_1076(uuid,text,text,uuid,text,text,integer)','execute') as client_refuse;
