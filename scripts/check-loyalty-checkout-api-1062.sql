-- Read-only postflight; every result must be true.
select
 coalesce((select relrowsecurity from pg_class where oid=to_regclass('public.loyalty_presentations_1062')),false) as presentation_rls,
 coalesce((select relrowsecurity from pg_class where oid=to_regclass('public.loyalty_checkout_limits_1062')),false) as limites_rls,
 not exists (select 1 from unnest(array['anon','authenticated','service_role']) r,
 unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) p,
 unnest(array['public.loyalty_presentations_1062','public.loyalty_checkout_limits_1062']) t
 where has_table_privilege(r,t,p)) as tables_privees,
 not exists (select 1 from pg_class c cross join lateral aclexplode(c.relacl) acl
 where c.oid in (to_regclass('public.loyalty_presentations_1062'),to_regclass('public.loyalty_checkout_limits_1062'))
 and acl.grantee in (0,'anon'::regrole::oid,'authenticated'::regrole::oid,'service_role'::regrole::oid)) as tables_sans_grants_directs,
 not has_function_privilege('service_role','public.loyalty_checkout_context_1062(uuid,text,text,text)','execute') as contexte_prive,
 not exists (select 1 from pg_proc p cross join lateral aclexplode(p.proacl) acl
 where p.oid=to_regprocedure('public.loyalty_checkout_context_1062(uuid,text,text,text)')
 and acl.grantee in (0,'anon'::regrole::oid,'authenticated'::regrole::oid,'service_role'::regrole::oid)) as contexte_sans_grants_directs,
 not exists (select 1 from pg_proc p cross join lateral aclexplode(p.proacl) acl
 where p.oid in (to_regprocedure('public.loyalty_checkout_api_1062(uuid,text,text,text,text,uuid,uuid)'),to_regprocedure('public.loyalty_present_1062(text,uuid,text)'))
 and acl.grantee in (0,'anon'::regrole::oid,'authenticated'::regrole::oid)) as fonctions_sans_grants_publics,
 not has_function_privilege('anon','public.loyalty_present_1062(text,uuid,text)','execute') and
 not has_function_privilege('authenticated','public.loyalty_present_1062(text,uuid,text)','execute') as emission_interdite_public,
 has_function_privilege('service_role','public.loyalty_present_1062(text,uuid,text)','execute') as emission_service,
 has_function_privilege('service_role','public.loyalty_checkout_api_1062(uuid,text,text,text,text,uuid,uuid)','execute') as api_service,
 not has_function_privilege('anon','public.loyalty_checkout_api_1062(uuid,text,text,text,text,uuid,uuid)','execute') and
 not has_function_privilege('authenticated','public.loyalty_checkout_api_1062(uuid,text,text,text,text,uuid,uuid)','execute') as api_interdite_public,
 not has_function_privilege('service_role','public.loyalty_checkout_stamp_1062(text,text,text,uuid,uuid,uuid,uuid)','execute') and
 not has_function_privilege('service_role','public.loyalty_checkout_redeem_1062(text,text,text,uuid,uuid,uuid,uuid,uuid)','execute') as mutations_non_contournables;
