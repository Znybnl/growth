with expected(name) as (values ('contacts_projection_groups_1091'),('contacts_projection_sources_1091'),
  ('contacts_projection_receipts_1091'),('contacts_projection_state_1091')),
objects as (select e.name,c.oid,c.relrowsecurity from expected e
  left join pg_catalog.pg_class c on c.oid=to_regclass('public.'||e.name))
select count(*)=4 and bool_and(oid is not null) as tables_present,
       bool_and(coalesce(relrowsecurity,false)) as rls_enabled,
       bool_and(case when oid is null then false else
         not has_table_privilege('anon',oid,'select') and not has_table_privilege('authenticated',oid,'select')
         and not has_table_privilege('service_role',oid,'select') end) as no_application_reads,
       bool_and(case when oid is null then false else
         not has_table_privilege('anon',oid,'insert,update,delete,truncate,references,trigger')
         and not has_table_privilege('authenticated',oid,'insert,update,delete,truncate,references,trigger')
         and not has_table_privilege('service_role',oid,'insert,update,delete,truncate,references,trigger') end) as no_application_writes
from objects;
