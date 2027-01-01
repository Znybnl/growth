-- Read-only. The result uses one table and returns no contact or proof data.
with candidate as (
  select p.oid,p.prosecdef,p.proconfig from pg_proc p
  where p.oid=to_regprocedure('public.contacts_history_pilot_1091(text,uuid,jsonb,jsonb)')
)
select check_name, coalesce(ok,false) as ok from (values
  ('service_can_execute', (select has_function_privilege('service_role',oid,'execute') from candidate)),
  ('anon_denied', (select not has_function_privilege('anon',oid,'execute') from candidate)),
  ('authenticated_denied', (select not has_function_privilege('authenticated',oid,'execute') from candidate)),
  ('fixed_search_path_and_definer',
    (select prosecdef and proconfig=array['search_path=pg_catalog'] from candidate)),
  ('projection_inactive', (select not enabled from public.contacts_projection_capture_1091 where singleton)),
  ('journal_disarmed_and_suspended', (select not armed and suspended from crm_source_recovery.checkpoint where singleton))
) checks(check_name,ok) order by check_name;
