-- Catalogue-only postcheck; does not read merchant or customer records.
begin transaction read only;
with expected(signature,service_allowed) as (values
 ('public.loyalty_config_access_1054(text,text,text,uuid)',false),
 ('public.loyalty_overview_1054(text,text,text,uuid)',true),
 ('public.loyalty_save_1054(text,text,text,uuid,uuid,integer,text,text,text[])',true)),
f as (select e.service_allowed,p.* from expected e left join pg_proc p on p.oid=to_regprocedure(e.signature)),
expected_tables(name) as (values ('loyalty_programs_1051'),('loyalty_program_sites_1051'),('loyalty_cycles_1051'),('loyalty_stamps_1051'),('loyalty_rewards_1051')),
tables as (select e.name,c.oid,c.relrowsecurity,c.relowner,c.relacl from expected_tables e left join pg_class c on c.oid=to_regclass('public.'||e.name)),
roles as (select count(*)=3 ok from pg_roles where rolname in ('anon','authenticated','service_role'))
select '1054-catalogue-v1' as revision_postcontrole,
exists(select 1 from pg_attribute a join pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum where a.attrelid=to_regclass('public.loyalty_program_sites_1051') and a.attname='selected' and a.attnum>0 and not a.attisdropped and a.attnotnull and format_type(a.atttypid,a.atttypmod)='boolean' and pg_get_expr(d.adbin,d.adrelid)='true') as colonne_selection_conforme,
(select count(*)=3 and coalesce(bool_and(oid is not null and prosecdef and proconfig @> array['search_path=pg_catalog, public']),false) from f) as fonctions_privees_et_search_path,
case when (select ok from roles) then (select count(*)=3 and coalesce(bool_and(oid is not null and not has_function_privilege('anon',oid,'execute') and not has_function_privilege('authenticated',oid,'execute') and has_function_privilege('service_role',oid,'execute')=service_allowed),false) from f) else false end as droits_execution_conformes,
not exists(select 1 from f cross join lateral aclexplode(coalesce(f.proacl,acldefault('f',f.proowner))) a where a.grantee not in (f.proowner,coalesce((select oid from pg_roles where rolname='service_role'),0))) as aucun_grant_fonction_inattendu,
(select coalesce(bool_and(oid is not null and relrowsecurity),false) from tables) as registre_rls,
case when (select ok from roles) then (select coalesce(bool_and(oid is not null and not has_table_privilege('anon',oid,'select,insert,update,delete') and not has_table_privilege('authenticated',oid,'select,insert,update,delete') and has_table_privilege('service_role',oid,'select')),false) from tables) else false end as registre_prive,
case when (select ok from roles) then (select count(*)=2 and coalesce(bool_and(oid is not null and has_table_privilege('service_role',oid,'insert') and has_table_privilege('service_role',oid,'update') and not has_table_privilege('service_role',oid,'delete')),false) from tables where name in ('loyalty_programs_1051','loyalty_program_sites_1051')) else false end as droits_configuration_service,
case when (select ok from roles) then (select count(*)=3 and coalesce(bool_and(oid is not null and not has_table_privilege('service_role',oid,'insert,update,delete')),false) from tables where name in ('loyalty_cycles_1051','loyalty_stamps_1051','loyalty_rewards_1051')) else false end as registre_non_modifiable_directement,
not exists(select 1 from tables t cross join lateral aclexplode(coalesce(t.relacl,acldefault('r',t.relowner))) a where a.grantee not in (t.relowner,coalesce((select oid from pg_roles where rolname='service_role'),0))) as aucun_grant_table_inattendu,
exists(select 1 from pg_index i where i.indexrelid=to_regclass('public.loyalty_one_active_program_per_site_1051') and i.indrelid=to_regclass('public.loyalty_program_sites_1051') and i.indisunique and i.indisvalid and pg_get_expr(i.indpred,i.indrelid)='active' and pg_get_indexdef(i.indexrelid,1,true)='location_id' and i.indnkeyatts=1) as unicite_site_preservee,
(select ok from roles) as roles_presents;
rollback;
