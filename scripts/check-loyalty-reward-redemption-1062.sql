-- Lecture seule, chaque résultat doit être vrai.
select coalesce((select relrowsecurity from pg_class where oid=to_regclass('public.loyalty_reward_redemptions_1062')),false) as rls_active,
 not exists (select 1 from unnest(array['anon','authenticated','service_role']) r,
  unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) p
  where has_table_privilege(r,'public.loyalty_reward_redemptions_1062',p)) as aucun_privilege_table_effectif,
 not exists (select 1 from pg_class c cross join lateral aclexplode(c.relacl) acl
  where c.oid=to_regclass('public.loyalty_reward_redemptions_1062') and acl.grantee in (0,'anon'::regrole::oid,'authenticated'::regrole::oid,'service_role'::regrole::oid)) as aucun_grant_table_direct,
 has_column_privilege('service_role','public.loyalty_reward_redemptions_1062','reward_id','SELECT') and
 has_column_privilege('service_role','public.loyalty_reward_redemptions_1062','used_at','SELECT') as statut_service,
 not exists (select 1 from unnest(array['workspace_id','scope_id','action_id','actor_id','location_id']) col
   where has_column_privilege('service_role','public.loyalty_reward_redemptions_1062',col,'SELECT')) as donnees_operation_privees,
 not exists (select 1 from unnest(array['anon','authenticated']) r, unnest(array['reward_id','used_at']) col
   where has_column_privilege(r,'public.loyalty_reward_redemptions_1062',col,'SELECT')) as statut_interdit_public,
 not exists (select 1 from pg_attribute a cross join lateral aclexplode(a.attacl) acl
   where a.attrelid=to_regclass('public.loyalty_reward_redemptions_1062') and acl.grantee in (0,'anon'::regrole::oid,'authenticated'::regrole::oid)) as aucun_grant_colonne_direct_public,
 not exists (select 1 from pg_proc p cross join lateral aclexplode(p.proacl) acl
   where p.oid=to_regprocedure('public.loyalty_checkout_redeem_1062(text,text,text,uuid,uuid,uuid,uuid,uuid)')
   and acl.grantee in (0,'anon'::regrole::oid,'authenticated'::regrole::oid)) as aucun_grant_fonction_direct_public,
 has_function_privilege('service_role','public.loyalty_checkout_redeem_1062(text,text,text,uuid,uuid,uuid,uuid,uuid)','execute') as fonction_service,
 not has_function_privilege('anon','public.loyalty_checkout_redeem_1062(text,text,text,uuid,uuid,uuid,uuid,uuid)','execute') and
 not has_function_privilege('authenticated','public.loyalty_checkout_redeem_1062(text,text,text,uuid,uuid,uuid,uuid,uuid)','execute') as fonction_interdite_public;
