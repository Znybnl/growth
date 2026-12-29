-- Read-only. Effective privileges include inherited role grants.
with targets(table_name, oid) as (
  values ('crm_contacts', to_regclass('public.crm_contacts')),
         ('crm_contact_points', to_regclass('public.crm_contact_points'))
), grants as (
  select table_name, oid is not null as table_present,
    coalesce(has_table_privilege('service_role',oid,'SELECT'),false) as service_select,
    coalesce(has_table_privilege('service_role',oid,'INSERT'),false) as service_insert,
    coalesce(has_table_privilege('service_role',oid,'UPDATE'),false) as service_update,
    coalesce(has_table_privilege('service_role',oid,'DELETE'),false) as service_delete,
    coalesce(has_table_privilege('service_role',oid,'TRUNCATE'),false) as service_truncate,
    coalesce(has_table_privilege('service_role',oid,'REFERENCES'),false) as service_table_references,
    coalesce(has_any_column_privilege('service_role',oid,'REFERENCES'),false) as service_any_column_references,
    coalesce(has_table_privilege('service_role',oid,'TRIGGER'),false) as service_trigger
  from targets
)
select *,
  table_present and service_select and service_insert and service_update and service_delete
    and not (service_truncate or service_table_references or service_any_column_references or service_trigger)
    as service_grants_conform
from grants order by table_name;
