-- Read-only. Run 03 from the installed lot first. Every row must be true.
select check_name,coalesce(ok,false) as ok from (values
  ('known_inactive_lot', (
    to_regprocedure('public.contacts_pilot_1098(text,uuid,jsonb)') is not null
    and to_regprocedure('public.contacts_with_recovery_1098(text,jsonb,jsonb)') is not null
    and to_regprocedure('public.finalize_draw_session_and_create_lead(text,text,text,text,boolean)') is not null
    and to_regprocedure('public.capture_pre_game_contact(text,uuid,text,text,text,boolean)') is not null
    and to_regprocedure('public.purge_personal_data()') is not null)),
  ('new_objects_absent', (
    to_regprocedure('public.contacts_history_pilot_1091(text,uuid,jsonb,jsonb)') is null
    and to_regprocedure('crm_source_recovery.source_tokens(text,timestamptz,timestamptz)') is null
    and to_regprocedure('public.capture_pre_game_choice_1091(text,uuid,text,text,text,boolean,text)') is null
    and to_regprocedure('public.finalize_draw_choice_1091(text,text,text,text,boolean,text)') is null
    and to_regprocedure('public.contacts_projection_pilot_work_1091(text,boolean,jsonb)') is null
    and to_regclass('crm_source_recovery.marketing_email_register_1091') is null
    and not exists(select 1 from pg_attribute
      where attrelid in ('public.leads'::regclass,'public.archived_leads'::regclass,
        'public.contacts_projection_capture_1091'::regclass)
      and attname in ('pre_game_collected_at','game_email_choice','pilot_location','pilot_current_sources') and not attisdropped))),
  ('projection_inactive', (
    select not enabled from public.contacts_projection_capture_1091 where singleton)),
  ('journal_disarmed_and_suspended', (
    select not armed and suspended from crm_source_recovery.checkpoint where singleton))
) checks(check_name,ok) order by check_name;
