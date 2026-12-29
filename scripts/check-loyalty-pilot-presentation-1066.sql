select has_function_privilege('service_role','public.loyalty_present_1062(text,uuid,text)','execute') as presentation_service,
 not has_function_privilege('anon','public.loyalty_present_1062(text,uuid,text)','execute') as presentation_interdite_anon,
 not has_function_privilege('authenticated','public.loyalty_present_1062(text,uuid,text)','execute') as presentation_interdite_authenticated,
 not has_function_privilege('service_role','public.loyalty_present_base_1066(text,uuid,text)','execute') as fonction_interne_privee,
 not exists(select 1 from pg_proc p cross join lateral aclexplode(p.proacl) acl
   where p.oid=to_regprocedure('public.loyalty_present_base_1066(text,uuid,text)')
   and acl.grantee in (0,'anon'::regrole::oid,'authenticated'::regrole::oid,'service_role'::regrole::oid)) as aucun_grant_interne_direct;
