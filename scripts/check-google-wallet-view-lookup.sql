select to_regprocedure('public.google_wallet_view_lookup(text,uuid,text,uuid)') is not null as fonction_presente,
 has_function_privilege('service_role','public.google_wallet_view_lookup(text,uuid,text,uuid)','execute') as service_autorise,
 not has_function_privilege('anon','public.google_wallet_view_lookup(text,uuid,text,uuid)','execute') as anon_refuse,
 not has_function_privilege('authenticated','public.google_wallet_view_lookup(text,uuid,text,uuid)','execute') as authenticated_refuse,
 not exists(select 1 from pg_proc p, lateral aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a where p.oid='public.google_wallet_view_lookup(text,uuid,text,uuid)'::regprocedure and a.grantee=0 and a.privilege_type='EXECUTE') as public_refuse;
