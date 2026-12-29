-- Lecture seule : chaque colonne doit être vraie après application.
select
 coalesce((select relrowsecurity from pg_class where oid=to_regclass('public.loyalty_stamp_actors_1062')),false) as rls_active,
 not exists (select 1 from unnest(array['anon','authenticated','service_role']) r,
   unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) p
   where has_table_privilege(r,'public.loyalty_stamp_actors_1062',p)) as table_privee_effective,
 not exists (select 1 from pg_class c cross join lateral aclexplode(c.relacl) acl
   where c.oid=to_regclass('public.loyalty_stamp_actors_1062')
   and acl.grantee in (0,'anon'::regrole::oid,'authenticated'::regrole::oid,'service_role'::regrole::oid)) as table_privee_directe,
 not has_function_privilege('service_role','public.loyalty_checkout_access_1062(text,text,text,uuid)','execute') as helper_prive_effectif,
 not exists (select 1 from pg_proc p cross join lateral aclexplode(p.proacl) acl
   where p.oid=to_regprocedure('public.loyalty_checkout_access_1062(text,text,text,uuid)')
   and acl.grantee in (0,'anon'::regrole::oid,'authenticated'::regrole::oid,'service_role'::regrole::oid)) as helper_prive_direct,
 has_function_privilege('service_role','public.loyalty_checkout_stamp_1062(text,text,text,uuid,uuid,uuid,uuid)','execute') as mutation_service,
 not has_function_privilege('anon','public.loyalty_checkout_stamp_1062(text,text,text,uuid,uuid,uuid,uuid)','execute') as mutation_interdite_anon,
 not has_function_privilege('authenticated','public.loyalty_checkout_stamp_1062(text,text,text,uuid,uuid,uuid,uuid)','execute') as mutation_interdite_authenticated,
 not exists (select 1 from pg_proc p cross join lateral aclexplode(p.proacl) acl
   where p.oid=to_regprocedure('public.loyalty_checkout_stamp_1062(text,text,text,uuid,uuid,uuid,uuid)')
   and acl.grantee in (0,'anon'::regrole::oid,'authenticated'::regrole::oid)) as mutation_aucun_grant_direct_public,
 not has_function_privilege('service_role','public.loyalty_stamp_1051(text,uuid,uuid,uuid,text,text)','execute') as registre_non_contournable;
