begin transaction read only;
with required(table_name,column_name) as (values ('customer_scopes','id'),('customer_scopes','workspace_id'),('customer_scope_locations','scope_id'),('customer_scope_locations','location_id'),('customer_scope_locations','valid_from'),('customer_scope_locations','valid_until'),('merchants','workspace_id'),('merchants','id'),('crm_contacts','id'),('crm_contacts','workspace_id'),('crm_contacts','scope_id'))
select not exists(select 1 from required r where not exists(select 1 from information_schema.columns c where c.table_schema='public' and c.table_name=r.table_name and c.column_name=r.column_name)) as colonnes_presentes,
not exists(select 1 from unnest(array['loyalty_programs_1051','loyalty_program_sites_1051','loyalty_cycles_1051','loyalty_stamps_1051','loyalty_rewards_1051','loyalty_one_active_program_per_site_1051','loyalty_one_open_cycle_1051']) n where to_regclass('public.'||n) is not null) as objets_absents,
to_regprocedure('public.loyalty_stamp_1051(text,uuid,uuid,uuid,text,text)') is null as fonction_absente,
exists(select 1 from pg_roles where rolname='anon') and exists(select 1 from pg_roles where rolname='authenticated') and exists(select 1 from pg_roles where rolname='service_role') as roles_presents;
rollback;
