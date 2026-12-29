select to_regprocedure('public.wallet_projection_1076(uuid)') is not null as projection_presente,
 not has_function_privilege('anon','public.wallet_projection_1076(uuid)','execute') as anon_refuse,
 not has_function_privilege('authenticated','public.wallet_projection_1076(uuid)','execute') as client_refuse,
 not has_function_privilege('service_role','public.wallet_projection_1076(uuid)','execute') as service_refuse;
