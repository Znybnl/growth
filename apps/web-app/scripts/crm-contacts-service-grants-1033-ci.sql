\set ON_ERROR_STOP on
do $$
begin
  if current_database() <> 'okado_crm_grants_ci'
    or exists (select 1 from pg_tables where schemaname = 'public') then
    raise exception 'An empty synthetic CRM grants database is required';
  end if;
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role; end if;
end $$;

create table public.merchant_workspaces(id text primary key);
create table public.merchants(id text primary key,workspace_id text not null references merchant_workspaces(id));
alter default privileges in schema public
  grant select, insert, update, delete, truncate, references, trigger on tables to service_role;

\ir ../../../supabase/migrations/20261219170000_customer_scope_foundation_1022.sql
\ir ../../../supabase/migrations/20261220170000_crm_contacts_1033.sql

create temp view fixture_grants as
  select c.oid, a.grantor, a.grantee, a.privilege_type, a.is_grantable
  from pg_class c cross join lateral aclexplode(c.relacl) a
  where c.relnamespace = 'public'::regnamespace and c.relkind = 'r';

create temp table retained_grants as
  select * from fixture_grants
  where not (
    oid in ('public.crm_contacts'::regclass, 'public.crm_contact_points'::regclass)
    and grantee = (select oid from pg_roles where rolname = 'service_role')
    and privilege_type in ('TRUNCATE','REFERENCES','TRIGGER')
  );

do $$
begin
  if (select count(*) from fixture_grants) - (select count(*) from retained_grants) <> 6 then
    raise exception 'Synthetic default privileges did not reproduce all six grants';
  end if;
end $$;

\ir ../../../supabase/migrations/20261229200000_crm_contacts_service_grants_1033.sql
\ir ../../../supabase/migrations/20261229200000_crm_contacts_service_grants_1033.sql

do $$
begin
  if exists (select * from fixture_grants except select * from retained_grants)
    or exists (select * from retained_grants except select * from fixture_grants) then
    raise exception 'The corrective migration changed privileges outside its exact scope';
  end if;
end $$;
\ir ../../../scripts/check-crm-contacts-service-grants-1033.sql
