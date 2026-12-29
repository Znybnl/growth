select not has_function_privilege('service_role','public.wallet_projection_1076(uuid)','execute') as projection_privee,
 not has_function_privilege('service_role','public.wallet_locked_projection_1076(text,uuid,uuid,text,text,uuid,boolean)','execute') as primitive_privee,
 has_function_privilege('service_role','public.wallet_read_1076(text,uuid,uuid,text,text,text)','execute') as lecture_serveur,
 has_function_privilege('service_role','public.wallet_resolve_checkout_1076(uuid,text,text,uuid,uuid,text,text)','execute') as resolution_serveur,
 not has_function_privilege('anon','public.wallet_read_1076(text,uuid,uuid,text,text,text)','execute') as lecture_anon_refusee,
 not has_function_privilege('authenticated','public.wallet_resolve_checkout_1076(uuid,text,text,uuid,uuid,text,text)','execute') as resolution_client_refusee;
