begin transaction read only;
with expected(name) as (values ('loyalty_programs_1051'),('loyalty_program_sites_1051'),('loyalty_cycles_1051'),('loyalty_stamps_1051'),('loyalty_rewards_1051')),
tables as (select e.name,c.oid,c.relrowsecurity,c.relowner,c.relacl from expected e left join pg_class c on c.oid=to_regclass('public.'||e.name)),
f as (select p.* from pg_proc p where p.oid=to_regprocedure('public.loyalty_stamp_1051(text,uuid,uuid,uuid,text,text)'))
select (select bool_and(oid is not null and relrowsecurity) from tables) as tables_rls,
(select bool_and(oid is not null and not has_table_privilege('anon',oid,'select,insert,update,delete') and not has_table_privilege('authenticated',oid,'select,insert,update,delete') and has_table_privilege('service_role',oid,'select')) from tables) as tables_privees,
(select bool_and(not has_table_privilege('service_role',oid,'insert,update,delete')) from tables where name in ('loyalty_cycles_1051','loyalty_stamps_1051','loyalty_rewards_1051')) as registre_non_modifiable_directement,
coalesce((select prosecdef and proconfig @> array['search_path=pg_catalog, public'] and not has_function_privilege('anon',oid,'execute') and not has_function_privilege('authenticated',oid,'execute') and has_function_privilege('service_role',oid,'execute') from f),false) as fonction_privee,
to_regclass('public.loyalty_one_active_program_per_site_1051') is not null and to_regclass('public.loyalty_one_open_cycle_1051') is not null as index_presents,
not exists(select 1 from tables t cross join lateral aclexplode(coalesce(t.relacl,acldefault('r',t.relowner))) a where a.grantee not in (t.relowner,(select oid from pg_roles where rolname='service_role'))) as aucun_grant_table_inattendu;
rollback;
