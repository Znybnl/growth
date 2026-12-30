-- Lecture seule, avant une éventuelle migration séparément autorisée.
select
  to_regclass('public.merchants') is not null
  and to_regclass('public.merchant_workspace_memberships') is not null
  and to_regclass('public.merchant_membership_locations') is not null
  and to_regclass('public.campaigns') is not null
  and to_regclass('public.prizes') is not null
  and to_regclass('public.leads') is not null
  and to_regclass('public.archived_leads') is not null
  and to_regclass('public.customer_scopes') is not null
  and to_regclass('public.customer_scope_locations') is not null
  and to_regclass('public.crm_contacts') is not null
  and to_regclass('public.crm_contact_points') is not null
  and to_regclass('public.crm_consent_events') is not null
  and to_regclass('public.crm_consent_preferences') is not null
  and to_regclass('public.campaign_participations') is not null
  and to_regclass('public.campaign_events') is not null
  and to_regclass('public.reward_email_deliveries') is not null as tables_presentes,
  not exists (
    select 1 from (values
      ('merchants','id'),('merchants','workspace_id'),('merchants','location_status'),
      ('merchant_workspace_memberships','id'),('merchant_workspace_memberships','workspace_id'),
      ('merchant_workspace_memberships','merchant_user_id'),('merchant_workspace_memberships','role'),
      ('merchant_workspace_memberships','status'),('merchant_membership_locations','membership_id'),
      ('merchant_membership_locations','merchant_id'),('campaigns','id'),('campaigns','merchant_id'),
      ('leads','id'),('leads','campaign_id'),('leads','first_name'),('leads','email'),
      ('leads','created_at'),('leads','prize_id'),('leads','status'),('leads','contact_pending'),
      ('leads','prize_label_snapshot'),('leads','redeemed_at'),('leads','marketing_consent'),('leads','consent_timestamp'),
      ('campaigns','title'),('prizes','id'),('prizes','campaign_id'),('prizes','label'),('archived_leads','id'),
      ('customer_scopes','id'),('customer_scopes','workspace_id'),('customer_scopes','status'),
      ('customer_scope_locations','scope_id'),('customer_scope_locations','workspace_id'),
      ('customer_scope_locations','location_id'),('customer_scope_locations','valid_from'),('customer_scope_locations','valid_until'),
      ('crm_contacts','id'),('crm_contacts','workspace_id'),('crm_contacts','scope_id'),('crm_contacts','source'),('crm_contacts','created_at'),
      ('crm_contact_points','id'),('crm_contact_points','workspace_id'),('crm_contact_points','scope_id'),
      ('crm_contact_points','contact_id'),('crm_contact_points','kind'),('crm_contact_points','value'),
      ('campaign_participations','campaign_id'),('campaign_participations','participation_id'),('campaign_participations','created_at'),
      ('campaign_events','campaign_id'),('campaign_events','lead_id'),('campaign_events','event_type'),('campaign_events','metadata'),
      ('reward_email_deliveries','id'),('reward_email_deliveries','campaign_id'),('reward_email_deliveries','lead_id'),('reward_email_deliveries','sent_at'),
      ('crm_consent_events','id'),('crm_consent_events','workspace_id'),('crm_consent_events','scope_id'),
      ('crm_consent_events','contact_id'),('crm_consent_events','contact_point_id'),('crm_consent_events','purpose'),
      ('crm_consent_events','action'),('crm_consent_events','notice_version'),('crm_consent_events','source'),
      ('crm_consent_events','occurred_at'),('crm_consent_events','recorded_at'),
      ('crm_consent_preferences','workspace_id'),('crm_consent_preferences','scope_id'),('crm_consent_preferences','contact_id'),
      ('crm_consent_preferences','contact_point_id'),('crm_consent_preferences','purpose'),('crm_consent_preferences','latest_action')
    ) expected(table_name,column_name)
    where not exists (select 1 from information_schema.columns c where c.table_schema='public'
      and c.table_name=expected.table_name and c.column_name=expected.column_name)
  ) as colonnes_presentes,
  not exists (
    select 1 from (values
      ('customer_scopes','id'),('customer_scope_locations','scope_id'),
      ('crm_contacts','id'),('crm_contacts','scope_id'),
      ('crm_contact_points','id'),('crm_contact_points','scope_id'),('crm_contact_points','contact_id'),
      ('crm_consent_events','id'),('crm_consent_events','scope_id'),('crm_consent_events','contact_id'),
      ('crm_consent_events','contact_point_id')
    ) expected(table_name,column_name)
    where not exists (select 1 from information_schema.columns c where c.table_schema='public'
      and c.table_name=expected.table_name and c.column_name=expected.column_name and c.data_type='uuid')
  ) as types_uuid_conformes,
  to_regprocedure('public.contacts_history_email_1091(text)') is null as normalisation_absente,
  to_regprocedure('public.contacts_history_is_projection_1091(uuid)') is null
  and to_regprocedure('public.contacts_history_erasure_unverified_1091()') is null as controles_bridge_absents,
  (to_regclass('public.crm_history_links_1038') is null or exists (
    select 1 from information_schema.columns where table_schema='public' and table_name='crm_history_links_1038'
      and column_name='contact_id' and data_type='uuid'
  )) as bridge_optionnel_compatible,
  to_regprocedure('public.contacts_history_list_1091(text,text,text,text,integer,integer,boolean,text,text,text,text)') is null as lecteur_absent,
  exists(select 1 from pg_roles where rolname='anon')
  and exists(select 1 from pg_roles where rolname='authenticated')
  and exists(select 1 from pg_roles where rolname='service_role') as roles_presents;
