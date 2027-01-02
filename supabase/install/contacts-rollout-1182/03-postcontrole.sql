-- Généré par scripts/build-contacts-rollout-install-sql.mjs. Copier le fichier entier.
with entrypoints(signature) as (values
  ('public.contacts_rollout_history_1182(text,text,text,jsonb)'::regprocedure),
  ('public.contacts_rollout_create_1182(text,text,text,uuid,text,text,text,text)'::regprocedure)
)
select
  exists(select 1 from crm_source_recovery.checkpoint where singleton and not armed and suspended)
    as journal_desarme_suspendu,
  exists(select 1 from public.contacts_projection_capture_1091 where singleton and (
    (pilot_location is null and not enabled) or pilot_location='merchant-f0059390'
  )) as pilote_inchange,
  (select count(*)=2 and bool_and(has_function_privilege('service_role',signature,'execute')
    and not has_function_privilege('anon',signature,'execute') and not has_function_privilege('authenticated',signature,'execute'))
    from entrypoints) as rpc_reservees_au_serveur,
  not has_function_privilege('service_role',
    'crm_source_recovery.contacts_standard_history_1182(text,text,text,text,integer,integer,boolean,text,text,text,text)','execute')
    and not has_function_privilege('service_role','crm_source_recovery.track_contacts_assignment_1182()','execute')
    as fonctions_internes_privees,
  (select count(*)=2 from pg_trigger where tgname='contacts_assignment_1182'
    and tgrelid in ('public.campaigns'::regclass,'public.merchants'::regclass) and tgenabled='O')
    as rattachements_proteges,
  to_regclass('crm_source_recovery.contacts_rollout_work_1182') is null
    and to_regclass('crm_source_recovery.contacts_rollout_pending_1182') is null as aucune_projection_multisite;
