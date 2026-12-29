-- Read-only. Before correction, identify the excess privileges individually.
-- After correction, every output must be true.
with target as (select to_regclass('public.crm_lead_qualification') as oid)
select oid is not null as qualification_present,
  coalesce((select relrowsecurity from pg_class where pg_class.oid=target.oid),false) as rls_enabled,
  coalesce(has_table_privilege('service_role',oid,'SELECT'),false) as service_select,
  coalesce(has_table_privilege('service_role',oid,'INSERT'),false) as service_insert,
  coalesce(has_table_privilege('service_role',oid,'UPDATE'),false) as service_update,
  coalesce(not has_table_privilege('service_role',oid,'DELETE'),false) as service_without_delete,
  coalesce(not has_table_privilege('service_role',oid,'TRUNCATE'),false) as service_without_truncate,
  coalesce(not has_table_privilege('service_role',oid,'REFERENCES'),false) as service_without_references,
  coalesce(not has_table_privilege('service_role',oid,'TRIGGER'),false) as service_without_trigger
from target;
