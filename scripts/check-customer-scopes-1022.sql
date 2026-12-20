-- Contrôles en lecture seule après application autorisée de la migration #1022.
-- Cette vérification n'applique ni migration ni rollback, et n'affiche aucun contact.
begin transaction read only;

select e.extname, n.nspname as schema_extension, e.extversion
from pg_extension e join pg_namespace n on n.oid = e.extnamespace
where e.extname = 'btree_gist';

select c.relname, c.relrowsecurity,
  has_table_privilege('anon', c.oid, 'select') as anon_select,
  has_table_privilege('authenticated', c.oid, 'select') as authenticated_select,
  has_table_privilege('service_role', c.oid, 'select')
    and has_table_privilege('service_role', c.oid, 'insert')
    and has_table_privilege('service_role', c.oid, 'update')
    and has_table_privilege('service_role', c.oid, 'delete') as service_crud,
  exists(select 1 from aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) a
    where a.grantee = 0) as public_has_any_grant
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname in ('customer_scopes', 'customer_scope_locations')
order by c.relname;

select c.relname, p.polname, p.polcmd
from pg_policy p join pg_class c on c.oid = p.polrelid
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname in ('customer_scopes', 'customer_scope_locations');

select c.conname, c.contype, pg_get_constraintdef(c.oid) as definition
from pg_constraint c join pg_namespace n on n.oid = c.connamespace
where n.nspname = 'public' and c.conrelid in
  ('public.customer_scopes'::regclass, 'public.customer_scope_locations'::regclass)
order by c.conname;

select indexname, indexdef from pg_indexes where schemaname = 'public'
  and (tablename in ('customer_scopes','customer_scope_locations')
    or indexname = 'merchants_workspace_id_id_1022_idx') order by indexname;

select (select count(*) from public.customer_scopes) as scopes,
  (select count(*) from public.customer_scope_locations) as associations;
rollback;
