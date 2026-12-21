-- Catalogue-only preflight; run on the separately verified target, never as authorization.
begin transaction read only;
do $$
declare history_oid oid; already_applied boolean; foundation_recorded boolean;
begin
 select c.oid into history_oid from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
 where n.nspname='supabase_migrations' and c.relname='schema_migrations' and c.relkind in ('r','p');
 if history_oid is not null then
   if not pg_catalog.has_schema_privilege(current_user,'supabase_migrations','usage') or not pg_catalog.has_table_privilege(current_user,history_oid,'select') then
     raise exception 'Historique des migrations présent mais illisible : arrêt';
   end if;
   execute 'select exists(select 1 from supabase_migrations.schema_migrations where version=$1)' into already_applied using '20261222110000';
   if already_applied then raise exception 'Version 20261222110000 déjà enregistrée : ne pas rejouer'; end if;
   execute 'select exists(select 1 from supabase_migrations.schema_migrations where version=$1)' into foundation_recorded using '20261222100000';
   if not foundation_recorded then raise exception 'Version du registre 20261222100000 absente de l’historique : vérification manuelle requise'; end if;
 elsif exists(select 1 from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='supabase_migrations' and c.relname='schema_migrations') then
   raise exception 'Objet historique de type inattendu : arrêt';
 end if;
end $$;
with required(table_name,column_name,column_type) as (values
 ('merchants','id','text'),('merchants','workspace_id','text'),('merchants','location_status','text'),('merchants','company_name','text'),
 ('merchant_workspace_memberships','id','text'),('merchant_workspace_memberships','workspace_id','text'),('merchant_workspace_memberships','merchant_user_id','text'),('merchant_workspace_memberships','status','text'),('merchant_workspace_memberships','role','text'),
 ('merchant_membership_locations','membership_id','text'),('merchant_membership_locations','merchant_id','text'),
 ('customer_scopes','id','uuid'),('customer_scopes','workspace_id','text'),('customer_scopes','status','text'),
 ('customer_scope_locations','workspace_id','text'),('customer_scope_locations','scope_id','uuid'),('customer_scope_locations','location_id','text'),('customer_scope_locations','valid_from','timestamp with time zone'),('customer_scope_locations','valid_until','timestamp with time zone'),
 ('loyalty_programs_1051','id','uuid'),('loyalty_programs_1051','workspace_id','text'),('loyalty_programs_1051','scope_id','uuid'),('loyalty_programs_1051','active','boolean'),('loyalty_programs_1051','threshold','integer'),('loyalty_programs_1051','reward_terms','jsonb'),
 ('loyalty_program_sites_1051','workspace_id','text'),('loyalty_program_sites_1051','scope_id','uuid'),('loyalty_program_sites_1051','program_id','uuid'),('loyalty_program_sites_1051','location_id','text'),('loyalty_program_sites_1051','active','boolean')
), expected_tables(name) as (values ('loyalty_programs_1051'),('loyalty_program_sites_1051'),('loyalty_cycles_1051'),('loyalty_stamps_1051'),('loyalty_rewards_1051')),
tables as (select e.name,c.oid,c.relrowsecurity,c.relowner,c.relacl from expected_tables e left join pg_class c on c.oid=to_regclass('public.'||e.name)),
roles as (select count(*)=3 ok from pg_roles where rolname in ('anon','authenticated','service_role'))
select '1054-catalogue-v1' as revision_precontrole,
not exists(select 1 from required r where not exists(select 1 from pg_attribute a where a.attrelid=to_regclass('public.'||r.table_name) and a.attname=r.column_name and a.attnum>0 and not a.attisdropped and format_type(a.atttypid,a.atttypmod)=r.column_type)) as colonnes_presentes,
(select coalesce(bool_and(oid is not null and relrowsecurity),false) from tables) as registre_rls,
case when (select ok from roles) then (select coalesce(bool_and(oid is not null and not has_table_privilege('anon',oid,'select,insert,update,delete') and not has_table_privilege('authenticated',oid,'select,insert,update,delete') and has_table_privilege('service_role',oid,'select')),false) from tables) else false end as registre_prive,
case when (select ok from roles) then (select count(*)=2 and coalesce(bool_and(oid is not null and has_table_privilege('service_role',oid,'insert') and has_table_privilege('service_role',oid,'update') and not has_table_privilege('service_role',oid,'delete')),false) from tables where name in ('loyalty_programs_1051','loyalty_program_sites_1051')) else false end as droits_configuration_service,
case when (select ok from roles) then (select count(*)=3 and coalesce(bool_and(oid is not null and not has_table_privilege('service_role',oid,'insert,update,delete')),false) from tables where name in ('loyalty_cycles_1051','loyalty_stamps_1051','loyalty_rewards_1051')) else false end as registre_non_modifiable_directement,
not exists(select 1 from tables t cross join lateral aclexplode(coalesce(t.relacl,acldefault('r',t.relowner))) a where a.grantee not in (t.relowner,coalesce((select oid from pg_roles where rolname='service_role'),0))) as aucun_grant_table_inattendu,
exists(select 1 from pg_index i where i.indexrelid=to_regclass('public.loyalty_one_active_program_per_site_1051') and i.indrelid=to_regclass('public.loyalty_program_sites_1051') and i.indisunique and i.indisvalid and pg_get_expr(i.indpred,i.indrelid)='active' and pg_get_indexdef(i.indexrelid,1,true)='location_id' and i.indnkeyatts=1) as unicite_site_active,
exists(select 1 from pg_constraint c where c.conrelid=to_regclass('public.loyalty_program_sites_1051') and c.contype='p' and c.convalidated and array(select a.attname::text from unnest(c.conkey) with ordinality k(num,ord) join pg_attribute a on a.attrelid=c.conrelid and a.attnum=k.num order by k.ord)=array['program_id','location_id']) as cle_programme_site,
exists(select 1 from pg_constraint c where c.conrelid=to_regclass('public.customer_scope_locations') and c.confrelid=to_regclass('public.customer_scopes') and c.contype='f' and c.convalidated and array(select a.attname::text from unnest(c.conkey) with ordinality k(num,ord) join pg_attribute a on a.attrelid=c.conrelid and a.attnum=k.num order by k.ord)=array['workspace_id','scope_id'] and array(select a.attname::text from unnest(c.confkey) with ordinality k(num,ord) join pg_attribute a on a.attrelid=c.confrelid and a.attnum=k.num order by k.ord)=array['workspace_id','id']) as liaison_scope,
case when (select ok from roles) then coalesce((select p.prosecdef and p.proconfig @> array['search_path=pg_catalog, public'] and not has_function_privilege('anon',p.oid,'execute') and not has_function_privilege('authenticated',p.oid,'execute') and has_function_privilege('service_role',p.oid,'execute') and not exists(select 1 from aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a where a.grantee not in (p.proowner,(select oid from pg_roles where rolname='service_role'))) from pg_proc p where p.oid=to_regprocedure('public.loyalty_stamp_1051(text,uuid,uuid,uuid,text,text)')),false) else false end as fonction_registre_privee,
not exists(select 1 from pg_attribute where attrelid=to_regclass('public.loyalty_program_sites_1051') and attname='selected' and attnum>0 and not attisdropped) as colonne_absente,
not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('loyalty_config_access_1054','loyalty_overview_1054','loyalty_save_1054')) as fonctions_absentes,
(select ok from roles) as roles_presents,
case when to_regclass('supabase_migrations.schema_migrations') is null then 'absent_verification_manuelle' else 'present_version_absente' end as historique;
rollback;
