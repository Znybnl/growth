-- Généré par scripts/build-contacts-rollout-install-sql.mjs. Copier le fichier entier.
select
  to_regclass('crm_source_recovery.checkpoint') is not null
    and to_regclass('public.contacts_projection_capture_1091') is not null
    and to_regclass('public.archived_leads') is not null
    and to_regclass('public.customer_scope_locations') is not null as objets_requis,
  to_regprocedure('public.contacts_history_lead_visible_1091(text,text)') is not null
    and to_regprocedure('public.contacts_history_manual_visible_1091(text,uuid,uuid)') is not null
    and to_regprocedure('public.contacts_manual_save_b2(text,text,text,uuid,uuid,uuid,uuid,integer,text,text,text,boolean)') is not null
    and to_regprocedure('public.crm_legacy_history_available_1098(text,boolean,jsonb)') is not null as protections_requises,
  exists(select 1 from crm_source_recovery.checkpoint where singleton and not armed and suspended)
    as journal_desarme_suspendu,
  exists(select 1 from public.contacts_projection_capture_1091 where singleton and (
    (pilot_location is null and not enabled) or pilot_location='merchant-f0059390'
  )) as capture_existante_compatible,
  not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='crm_source_recovery' and c.relname like 'contacts_rollout%1182')
    and not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
      where n.nspname in ('public','crm_source_recovery') and p.proname like '%1182')
    and not exists(select 1 from pg_trigger where tgname like 'contacts%1182')
    and not exists(select 1 from pg_attribute where attname='contacts_assigned_at_1182' and not attisdropped)
    as aucune_installation_partielle;
