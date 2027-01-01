-- Read-only. Stop unless every result is true.
select check_name, ok from (values
  ('new_objects_absent',
    to_regprocedure('crm_source_recovery.source_tokens(text,timestamptz,timestamptz)') is null
    and to_regprocedure('crm_source_recovery.preserve_pregame_provenance()') is null
    and not exists(select 1 from pg_attribute where attrelid in
      (to_regclass('public.leads'),to_regclass('public.archived_leads'))
      and attname='pre_game_collected_at' and not attisdropped)),
  ('journal_disarmed_and_suspended',
    coalesce((select not armed and suspended from crm_source_recovery.checkpoint where singleton),false)),
  ('installed_guards_present',
    (select count(*)=2 from pg_trigger where not tgisinternal and tgenabled='O'
      and tgfoid=to_regprocedure('crm_source_recovery.guard_source()')
      and tgname in ('crm_guard_lead_provenance','crm_guard_archive_provenance'))),
  ('original_archive_status_required',
    (select attnotnull from pg_attribute where attrelid='public.archived_leads'::regclass
      and attname='status' and not attisdropped)),
  ('finalizer_present',
    to_regprocedure('public.finalize_draw_session_and_create_lead(text,text,text,text,boolean)') is not null)
) checks(check_name,ok) order by check_name;
