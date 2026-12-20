-- Lecture seule, aucune donnée personnelle affichée.
begin transaction read only;
select c.relname, c.relrowsecurity,
  has_table_privilege('anon', c.oid, 'select') as anon_select,
  has_table_privilege('anon', c.oid, 'insert') as anon_insert,
  has_table_privilege('anon', c.oid, 'update') as anon_update,
  has_table_privilege('anon', c.oid, 'delete') as anon_delete,
  has_table_privilege('authenticated', c.oid, 'select') as authenticated_select,
  has_table_privilege('authenticated', c.oid, 'insert') as authenticated_insert,
  has_table_privilege('authenticated', c.oid, 'update') as authenticated_update,
  has_table_privilege('authenticated', c.oid, 'delete') as authenticated_delete,
  has_table_privilege('service_role', c.oid, 'select') and has_table_privilege('service_role', c.oid, 'insert')
    and has_table_privilege('service_role', c.oid, 'update') and has_table_privilege('service_role', c.oid, 'delete') as service_crud,
  exists(select 1 from aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) a where a.grantee = 0) as public_has_any_grant
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname in ('crm_contacts', 'crm_contact_points') order by c.relname;
select c.relname, p.polname, p.polcmd from pg_policy p join pg_class c on c.oid = p.polrelid
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname in ('crm_contacts', 'crm_contact_points');
select c.conname, c.contype, pg_get_constraintdef(c.oid) as definition
from pg_constraint c join pg_namespace n on n.oid = c.connamespace
where n.nspname = 'public' and c.conrelid in ('public.crm_contacts'::regclass, 'public.crm_contact_points'::regclass)
order by c.conname;
select tablename, indexname, indexdef from pg_indexes where schemaname = 'public'
and tablename in ('crm_contacts', 'crm_contact_points') order by tablename, indexname;
select (select count(*) from public.crm_contacts) as contacts,
       (select count(*) from public.crm_contact_points) as contact_points;
rollback;
