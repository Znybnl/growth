-- Généré par scripts/build-contacts-rollout-install-sql.mjs. Copier le fichier entier.
with controls as (
  select c.oid,c.relrowsecurity from pg_class c join pg_namespace s on s.oid=c.relnamespace
  where s.nspname='crm_source_recovery' and c.relname in (
    'contacts_rollout_control_1182','contacts_rollout_work_1182',
    'contacts_rollout_pending_1182','contacts_rollout_campaign_fence_1182'
  )
), surface as (
  select p.oid from pg_proc p where p.oid in (
    'public.contacts_rollout_select_sites_1182(text[])'::regprocedure,
    'public.contacts_rollout_discover_1182(integer)'::regprocedure,
    'public.contacts_rollout_claim_1182(integer)'::regprocedure,
    'public.contacts_rollout_finish_1182(text,text,uuid,boolean,boolean)'::regprocedure,
    'public.contacts_rollout_apply_1182(text,text,uuid,jsonb,integer)'::regprocedure,
    'public.contacts_rollout_wake_1182(text,jsonb)'::regprocedure,
    'public.contacts_rollout_history_1182(text,text,text,jsonb,jsonb)'::regprocedure
  )
)
select
  (select count(*)=1 and bool_and(mode='off') from crm_source_recovery.contacts_rollout_control_1182)
    as ouverture_generale_fermee,
  not exists(select 1 from crm_source_recovery.contacts_rollout_work_1182)
    and not exists(select 1 from crm_source_recovery.contacts_rollout_pending_1182)
    as aucun_traitement_enclenche,
  (select count(*)=4 and bool_and(relrowsecurity
    and not has_table_privilege('service_role',oid,'select')
    and not has_table_privilege('anon',oid,'select,insert,update,delete')
    and not has_table_privilege('authenticated',oid,'select,insert,update,delete'))
    from controls) as tables_privees,
  (select count(*)=7 and bool_and(has_function_privilege('service_role',oid,'execute')
    and not has_function_privilege('anon',oid,'execute') and not has_function_privilege('authenticated',oid,'execute'))
    from surface) as rpc_reservees_au_serveur,
  not has_function_privilege('service_role',
    'crm_source_recovery.lock_contacts_rollout_site_1182(text,text,text,jsonb)','execute')
    and not has_function_privilege('service_role',
    'crm_source_recovery.contacts_standard_history_1182(text,text,text,text,integer,integer,boolean,text,text,text,text)','execute')
    as fonctions_internes_privees,
  exists(select 1 from crm_source_recovery.checkpoint where singleton and not armed and suspended)
    and exists(select 1 from public.contacts_projection_capture_1091 where singleton and (
      (pilot_location is null and not enabled) or pilot_location='merchant-f0059390'
    )) as pilote_et_historique_inchanges;
