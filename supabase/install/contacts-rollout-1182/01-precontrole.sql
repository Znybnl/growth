-- Généré par scripts/build-contacts-rollout-install-sql.mjs. Copier le fichier entier.
select
  to_regclass('crm_source_recovery.checkpoint') is not null
    and to_regclass('crm_source_recovery.coverage') is not null
    and to_regclass('public.contacts_projection_capture_1091') is not null
    and to_regclass('public.contacts_projection_sources_1091') is not null
    and to_regclass('public.contacts_projection_groups_1091') is not null
    and to_regclass('public.customer_scope_locations') is not null
    and to_regclass('public.crm_history_links_1038') is not null as objets_requis,
  to_regprocedure('crm_source_recovery.lock_segment(text,text,uuid,bigint,uuid,timestamp with time zone)') is not null
    and to_regprocedure('crm_source_recovery.source_tokens(text,timestamp with time zone,timestamp with time zone)') is not null
    and to_regprocedure('public.contacts_projection_refresh_lead_group_1091(text,text,text)') is not null
    and to_regprocedure('public.contacts_projection_manual_facts_1091(text,uuid)') is not null
    and to_regprocedure('public.contacts_history_list_1091(text,text,text,text,integer,integer,boolean,text,text,text,text)') is not null
    as lecteurs_et_protections_requis,
  exists(select 1 from crm_source_recovery.checkpoint where singleton and not armed and suspended)
    as journal_historique_inchange,
  exists(select 1 from public.contacts_projection_capture_1091 where singleton and (
    (pilot_location is null and not enabled) or pilot_location='merchant-f0059390'
  )) as capture_existante_compatible,
  not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='crm_source_recovery' and c.relname like 'contacts_rollout%1182')
    and not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
      where n.nspname in ('public','crm_source_recovery') and p.proname like '%rollout%1182')
    and not exists(select 1 from pg_trigger where tgname like 'contacts_rollout%1182')
    as aucune_installation_partielle;
