-- Généré par node scripts/build-contacts-install-sql.mjs. Copier le fichier entier.
-- Read-only. A missing object or nonconforming role returns false.
with routines as (
  select to_regprocedure('public.contacts_history_pilot_1091(text,uuid,jsonb,jsonb)') as reader,
    to_regprocedure('public.contacts_projection_pilot_work_1091(text,boolean,jsonb)') as worker,
    to_regprocedure('public.capture_pre_game_choice_1091(text,uuid,text,text,text,boolean,text)') as collect,
    to_regprocedure('public.finalize_draw_choice_1091(text,text,text,text,boolean,text)') as draw
)
select check_name,coalesce(ok,false) as ok from routines cross join lateral (values
  ('server_rpcs_present_and_browser_denied', (
    select count(*)=4 and bool_and(
      has_function_privilege('service_role',oid,'execute') and not has_function_privilege('authenticated',oid,'execute')
      and not has_function_privilege('anon',oid,'execute'))
    from unnest(array[reader,worker,collect,draw]) oid where oid is not null)),
  ('private_consent_register',
    not has_table_privilege('service_role',to_regclass('crm_source_recovery.marketing_email_register_1091'),'select')
    and not has_table_privilege('authenticated',to_regclass('crm_source_recovery.marketing_email_register_1091'),'select')
    and not has_table_privilege('anon',to_regclass('crm_source_recovery.marketing_email_register_1091'),'select')),
  ('queue_and_worker_guards_active', (
    select count(*)=6 from pg_trigger where not tgisinternal and tgenabled='O'
      and tgfoid=to_regprocedure('public.contacts_projection_confine_write_1091()'))),
  ('capture_inactive_and_pilot_unassigned', (
    select not c.enabled and to_jsonb(c)->>'pilot_location' is null
      and to_jsonb(c)->'pilot_current_sources'='false'::jsonb
    from public.contacts_projection_capture_1091 c where c.singleton)),
  ('journal_disarmed_and_suspended', (
    select not armed and suspended from crm_source_recovery.checkpoint where singleton))
) checks(check_name,ok) order by check_name;
