-- Read-only. Stop unless every result is true.
select check_name, ok from (values
  ('both_provenance_guards_enabled',
    (select count(*)=2 from pg_trigger where not tgisinternal and tgenabled='O'
      and tgfoid=to_regprocedure('crm_source_recovery.preserve_pregame_provenance()')
      and tgname in ('crm_guard_lead_provenance','crm_guard_archive_provenance'))),
  ('both_origin_columns_present',
    (select count(*)=2 from pg_attribute where attrelid in
      (to_regclass('public.leads'),to_regclass('public.archived_leads'))
      and attname='pre_game_collected_at' and atttypid='timestamptz'::regtype and not attisdropped)),
  ('archive_preserves_unknown_outcome',
    (select not attnotnull from pg_attribute where attrelid='public.archived_leads'::regclass
      and attname='status' and not attisdropped)),
  ('operator_purge_plan_private', not exists(
    select 1 from (values ('anon'),('authenticated'),('service_role')) as r(role_name)
    where has_function_privilege(r.role_name,'crm_source_recovery.plan_personal_data_purge()','execute'))),
  ('journal_disarmed_and_suspended',
    coalesce((select not armed and suspended from crm_source_recovery.checkpoint where singleton),false))
) checks(check_name,ok) order by check_name;
