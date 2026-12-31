-- Généré par node scripts/build-contacts-install-sql.mjs. Copier le fichier entier.
begin;
set local search_path = pg_catalog, public;
set local lock_timeout = '3s';
set local statement_timeout = '4min';
do $contacts_install_lock$ begin
  if not pg_try_advisory_xact_lock(1098, 1091) then raise exception 'Installation Contacts déjà en cours'; end if;
end $contacts_install_lock$;
do $contacts_install_guard$
declare failures text;
begin
  select string_agg(label, ', ' order by label) into failures
  from (values
  ('archived_campaign_events', (to_regclass('public.archived_campaign_events') is not null)),
  ('archived_leads', (to_regclass('public.archived_leads') is not null)),
  ('campaign_events', (to_regclass('public.campaign_events') is not null)),
  ('campaign_participations', (to_regclass('public.campaign_participations') is not null)),
  ('campaigns', (to_regclass('public.campaigns') is not null)),
  ('crm_consent_events', (to_regclass('public.crm_consent_events') is not null)),
  ('crm_consent_preferences', (to_regclass('public.crm_consent_preferences') is not null)),
  ('crm_contact_points', (to_regclass('public.crm_contact_points') is not null)),
  ('crm_contacts', (to_regclass('public.crm_contacts') is not null)),
  ('crm_erasure_journal', (to_regclass('public.crm_erasure_journal') is not null)),
  ('crm_history_links_1038', (to_regclass('public.crm_history_links_1038') is not null)),
  ('customer_scope_locations', (to_regclass('public.customer_scope_locations') is not null)),
  ('customer_scopes', (to_regclass('public.customer_scopes') is not null)),
  ('leads', (to_regclass('public.leads') is not null)),
  ('loyalty_cycles_1051', (to_regclass('public.loyalty_cycles_1051') is not null)),
  ('loyalty_identities', (to_regclass('public.loyalty_identities') is not null)),
  ('loyalty_identity_contacts_1058', (to_regclass('public.loyalty_identity_contacts_1058') is not null)),
  ('loyalty_identity_restrictions_1066', (to_regclass('public.loyalty_identity_restrictions_1066') is not null)),
  ('loyalty_pilot_authorizations_1066', (to_regclass('public.loyalty_pilot_authorizations_1066') is not null)),
  ('loyalty_program_sites_1051', (to_regclass('public.loyalty_program_sites_1051') is not null)),
  ('loyalty_programs_1051', (to_regclass('public.loyalty_programs_1051') is not null)),
  ('loyalty_reward_redemptions_1062', (to_regclass('public.loyalty_reward_redemptions_1062') is not null)),
  ('loyalty_rewards_1051', (to_regclass('public.loyalty_rewards_1051') is not null)),
  ('loyalty_stamps_1051', (to_regclass('public.loyalty_stamps_1051') is not null)),
  ('merchant_membership_locations', (to_regclass('public.merchant_membership_locations') is not null)),
  ('merchant_team_auth_links', (to_regclass('public.merchant_team_auth_links') is not null)),
  ('merchant_workspace_memberships', (to_regclass('public.merchant_workspace_memberships') is not null)),
  ('merchants', (to_regclass('public.merchants') is not null)),
  ('prizes', (to_regclass('public.prizes') is not null)),
  ('reward_email_deliveries', (to_regclass('public.reward_email_deliveries') is not null)),
  ('reward_email_events', (to_regclass('public.reward_email_events') is not null)),
  ('list_crm_contacts_1044(text,text,text,uuid,text,text,text,integer,integer,boolean,uuid)', (to_regprocedure('public.list_crm_contacts_1044(text,text,text,uuid,text,text,text,integer,integer,boolean,uuid)') is not null)),
  ('loyalty_checkout_access_1062(text,text,text,uuid)', (to_regprocedure('public.loyalty_checkout_access_1062(text,text,text,uuid)') is not null)),
  ('loyalty_pilot_site_allowed_1066(text,uuid,text,boolean)', (to_regprocedure('public.loyalty_pilot_site_allowed_1066(text,uuid,text,boolean)') is not null)),
  ('loyalty_identity_restricted_1066(text,uuid,uuid)', (to_regprocedure('public.loyalty_identity_restricted_1066(text,uuid,uuid)') is not null)),
  ('mutate_merchant_lead_prize_1121(text,text,text,text,boolean)', (to_regprocedure('public.mutate_merchant_lead_prize_1121(text,text,text,text,boolean)') is not null)),
  ('leads.id', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.leads') and attname='id' and attnum>0 and not attisdropped))),
  ('leads.campaign_id', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.leads') and attname='campaign_id' and attnum>0 and not attisdropped))),
  ('leads.created_at', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.leads') and attname='created_at' and attnum>0 and not attisdropped))),
  ('leads.first_name', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.leads') and attname='first_name' and attnum>0 and not attisdropped))),
  ('leads.email', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.leads') and attname='email' and attnum>0 and not attisdropped))),
  ('leads.phone', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.leads') and attname='phone' and attnum>0 and not attisdropped))),
  ('leads.marketing_consent', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.leads') and attname='marketing_consent' and attnum>0 and not attisdropped))),
  ('leads.consent_timestamp', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.leads') and attname='consent_timestamp' and attnum>0 and not attisdropped))),
  ('leads.prize_id', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.leads') and attname='prize_id' and attnum>0 and not attisdropped))),
  ('leads.status', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.leads') and attname='status' and attnum>0 and not attisdropped))),
  ('leads.action_confirmed', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.leads') and attname='action_confirmed' and attnum>0 and not attisdropped))),
  ('leads.redemption_code', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.leads') and attname='redemption_code' and attnum>0 and not attisdropped))),
  ('leads.reward_available_at', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.leads') and attname='reward_available_at' and attnum>0 and not attisdropped))),
  ('leads.reward_expires_at', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.leads') and attname='reward_expires_at' and attnum>0 and not attisdropped))),
  ('leads.redeemed_at', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.leads') and attname='redeemed_at' and attnum>0 and not attisdropped))),
  ('leads.purchase_verified', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.leads') and attname='purchase_verified' and attnum>0 and not attisdropped))),
  ('leads.contact_pending', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.leads') and attname='contact_pending' and attnum>0 and not attisdropped))),
  ('archived_leads.id', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.archived_leads') and attname='id' and attnum>0 and not attisdropped))),
  ('archived_leads.campaign_id', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.archived_leads') and attname='campaign_id' and attnum>0 and not attisdropped))),
  ('archived_leads.merchant_id', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.archived_leads') and attname='merchant_id' and attnum>0 and not attisdropped))),
  ('archived_leads.original_created_at', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.archived_leads') and attname='original_created_at' and attnum>0 and not attisdropped))),
  ('archived_leads.first_name', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.archived_leads') and attname='first_name' and attnum>0 and not attisdropped))),
  ('archived_leads.email', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.archived_leads') and attname='email' and attnum>0 and not attisdropped))),
  ('archived_leads.phone', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.archived_leads') and attname='phone' and attnum>0 and not attisdropped))),
  ('archived_leads.marketing_consent', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.archived_leads') and attname='marketing_consent' and attnum>0 and not attisdropped))),
  ('archived_leads.consent_timestamp', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.archived_leads') and attname='consent_timestamp' and attnum>0 and not attisdropped))),
  ('archived_leads.prize_id', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.archived_leads') and attname='prize_id' and attnum>0 and not attisdropped))),
  ('archived_leads.status', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.archived_leads') and attname='status' and attnum>0 and not attisdropped))),
  ('archived_leads.action_confirmed', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.archived_leads') and attname='action_confirmed' and attnum>0 and not attisdropped))),
  ('archived_leads.redemption_code', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.archived_leads') and attname='redemption_code' and attnum>0 and not attisdropped))),
  ('archived_leads.reward_available_at', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.archived_leads') and attname='reward_available_at' and attnum>0 and not attisdropped))),
  ('archived_leads.reward_expires_at', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.archived_leads') and attname='reward_expires_at' and attnum>0 and not attisdropped))),
  ('archived_leads.redeemed_at', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.archived_leads') and attname='redeemed_at' and attnum>0 and not attisdropped))),
  ('archived_leads.purchase_verified', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.archived_leads') and attname='purchase_verified' and attnum>0 and not attisdropped))),
  ('campaign_events.campaign_id', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.campaign_events') and attname='campaign_id' and attnum>0 and not attisdropped))),
  ('campaign_events.lead_id', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.campaign_events') and attname='lead_id' and attnum>0 and not attisdropped))),
  ('campaign_events.event_type', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.campaign_events') and attname='event_type' and attnum>0 and not attisdropped))),
  ('campaign_events.metadata', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.campaign_events') and attname='metadata' and attnum>0 and not attisdropped))),
  ('campaign_events.created_at', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.campaign_events') and attname='created_at' and attnum>0 and not attisdropped))),
  ('archived_campaign_events.campaign_id', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.archived_campaign_events') and attname='campaign_id' and attnum>0 and not attisdropped))),
  ('archived_campaign_events.event_type', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.archived_campaign_events') and attname='event_type' and attnum>0 and not attisdropped))),
  ('crm_contacts.id', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.crm_contacts') and attname='id' and attnum>0 and not attisdropped))),
  ('crm_contacts.workspace_id', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.crm_contacts') and attname='workspace_id' and attnum>0 and not attisdropped))),
  ('crm_contacts.scope_id', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.crm_contacts') and attname='scope_id' and attnum>0 and not attisdropped))),
  ('crm_contacts.source', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.crm_contacts') and attname='source' and attnum>0 and not attisdropped))),
  ('crm_contacts.created_at', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.crm_contacts') and attname='created_at' and attnum>0 and not attisdropped))),
  ('crm_contact_points.id', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.crm_contact_points') and attname='id' and attnum>0 and not attisdropped))),
  ('crm_contact_points.workspace_id', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.crm_contact_points') and attname='workspace_id' and attnum>0 and not attisdropped))),
  ('crm_contact_points.scope_id', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.crm_contact_points') and attname='scope_id' and attnum>0 and not attisdropped))),
  ('crm_contact_points.contact_id', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.crm_contact_points') and attname='contact_id' and attnum>0 and not attisdropped))),
  ('crm_contact_points.kind', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.crm_contact_points') and attname='kind' and attnum>0 and not attisdropped))),
  ('crm_contact_points.value', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.crm_contact_points') and attname='value' and attnum>0 and not attisdropped))),
  ('loyalty_program_sites_1051.workspace_id', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.loyalty_program_sites_1051') and attname='workspace_id' and attnum>0 and not attisdropped))),
  ('loyalty_program_sites_1051.scope_id', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.loyalty_program_sites_1051') and attname='scope_id' and attnum>0 and not attisdropped))),
  ('loyalty_program_sites_1051.program_id', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.loyalty_program_sites_1051') and attname='program_id' and attnum>0 and not attisdropped))),
  ('loyalty_program_sites_1051.location_id', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.loyalty_program_sites_1051') and attname='location_id' and attnum>0 and not attisdropped))),
  ('loyalty_program_sites_1051.selected', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.loyalty_program_sites_1051') and attname='selected' and attnum>0 and not attisdropped))),
  ('loyalty_program_sites_1051.active', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.loyalty_program_sites_1051') and attname='active' and attnum>0 and not attisdropped))),
  ('crm_contacts RLS et 20261229200000', (exists(select 1 from pg_class c where c.oid=to_regclass('public.crm_contacts') and c.relrowsecurity and not has_table_privilege('service_role', c.oid, 'TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')))),
  ('crm_contact_points RLS et 20261229200000', (exists(select 1 from pg_class c where c.oid=to_regclass('public.crm_contact_points') and c.relrowsecurity and not has_table_privilege('service_role', c.oid, 'TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER'))))
  ) checked(label, ok) where ok is distinct from true;
  if failures is not null then raise exception 'Précontrôle des prérequis — %', failures; end if;
end
$contacts_install_guard$;
do $contacts_install_guard$
declare failures text;
begin
  select string_agg(label, ', ' order by label) into failures
  from (values
  ('public.contacts_history_email_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_history_email_1091'))),
  ('public.contacts_history_erasure_unverified_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_history_erasure_unverified_1091'))),
  ('public.contacts_history_lead_visible_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_history_lead_visible_1091'))),
  ('public.contacts_history_is_projection_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_history_is_projection_1091'))),
  ('public.contacts_history_manual_visible_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_history_manual_visible_1091'))),
  ('public.contacts_history_list_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_history_list_1091'))),
  ('public.contacts_projection_enqueue_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_enqueue_1091'))),
  ('public.contacts_projection_seed_leads_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_seed_leads_1091'))),
  ('public.contacts_projection_refresh_lead_group_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_refresh_lead_group_1091'))),
  ('public.contacts_projection_ingest_lead_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_ingest_lead_1091'))),
  ('public.contacts_projection_readiness_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_readiness_1091'))),
  ('public.contacts_projection_bootstrap_complete_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_bootstrap_complete_1091'))),
  ('public.contacts_projection_leads_current_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_leads_current_1091'))),
  ('public.contacts_projection_list_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_list_1091'))),
  ('public.contacts_loyalty_summary_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_loyalty_summary_1091'))),
  ('public.contacts_projection_reconcile_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_reconcile_1091'))),
  ('public.contacts_projection_tick_manual_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_tick_manual_1091'))),
  ('public.contacts_projection_manual_needs_work_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_manual_needs_work_1091'))),
  ('public.contacts_projection_tick_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_tick_1091'))),
  ('public.contacts_projection_recover_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_recover_1091'))),
  ('public.contacts_projection_enqueue_event_sources_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_enqueue_event_sources_1091'))),
  ('public.contacts_projection_capture_event_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_capture_event_1091'))),
  ('public.contacts_projection_enqueue_archived_source_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_enqueue_archived_source_1091'))),
  ('public.contacts_projection_capture_archive_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_capture_archive_1091'))),
  ('public.contacts_projection_capture_transition_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_capture_transition_1091'))),
  ('public.contacts_projection_campaign_move_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_campaign_move_1091'))),
  ('public.contacts_projection_queue_crm_id_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_queue_crm_id_1091'))),
  ('public.contacts_projection_capture_crm_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_capture_crm_1091'))),
  ('public.contacts_projection_manual_facts_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_manual_facts_1091'))),
  ('public.contacts_projection_seed_manual_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_seed_manual_1091'))),
  ('public.contacts_projection_ingest_manual_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_ingest_manual_1091'))),
  ('public.contacts_projection_reset_manual_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_reset_manual_1091'))),
  ('public.contacts_projection_b1_list_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_b1_list_1091'))),
  ('public.contacts_manual_access_b2', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_manual_access_b2'))),
  ('public.contacts_manual_editor_b2', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_manual_editor_b2'))),
  ('public.contacts_manual_save_b2', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_manual_save_b2'))),
  ('public.contacts_loyalty_access_b2', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_loyalty_access_b2'))),
  ('public.contacts_loyalty_facts_b2', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_loyalty_facts_b2'))),
  ('public.contacts_loyalty_programs_b2', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_loyalty_programs_b2'))),
  ('public.contacts_loyalty_activity_b2', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_loyalty_activity_b2'))),
  ('public.contacts_loyalty_card_b2', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_loyalty_card_b2'))),
  ('public.contacts_projection_b2_list_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_b2_list_1091'))),
  ('public.contacts_history_detail_b2', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_history_detail_b2'))),
  ('public.contacts_projection_capture_1091', (to_regclass('public.contacts_projection_capture_1091') is null)),
  ('public.contacts_projection_pending_1091', (to_regclass('public.contacts_projection_pending_1091') is null)),
  ('public.contacts_projection_groups_1091', (to_regclass('public.contacts_projection_groups_1091') is null)),
  ('public.contacts_projection_sources_1091', (to_regclass('public.contacts_projection_sources_1091') is null)),
  ('public.contacts_projection_receipts_1091', (to_regclass('public.contacts_projection_receipts_1091') is null)),
  ('public.contacts_projection_state_1091', (to_regclass('public.contacts_projection_state_1091') is null)),
  ('public.contacts_projection_bootstrap_1091', (to_regclass('public.contacts_projection_bootstrap_1091') is null)),
  ('public.contacts_projection_crm_pending_1091', (to_regclass('public.contacts_projection_crm_pending_1091') is null)),
  ('public.contacts_manual_receipts_b2', (to_regclass('public.contacts_manual_receipts_b2') is null)),
  ('public.contacts_projection_pending_order_1091', (to_regclass('public.contacts_projection_pending_order_1091') is null)),
  ('public.contacts_projection_groups_recent_1091', (to_regclass('public.contacts_projection_groups_recent_1091') is null)),
  ('public.contacts_projection_groups_name_1091', (to_regclass('public.contacts_projection_groups_name_1091') is null)),
  ('public.contacts_projection_sources_group_1091', (to_regclass('public.contacts_projection_sources_group_1091') is null)),
  ('public.contacts_projection_sources_lead_1091', (to_regclass('public.contacts_projection_sources_lead_1091') is null)),
  ('public.contacts_projection_event_session_1091', (to_regclass('public.contacts_projection_event_session_1091') is null)),
  ('public.contacts_leads_address_b2', (to_regclass('public.contacts_leads_address_b2') is null)),
  ('public.contacts_crm_address_b2', (to_regclass('public.contacts_crm_address_b2') is null)),
  ('public.contacts_projection_revision_1091', (to_regclass('public.contacts_projection_revision_1091') is null)),
  ('public.leads.contacts_projection_enqueue_1091', (not exists(select 1 from pg_trigger where tgrelid=to_regclass('public.leads') and tgname='contacts_projection_enqueue_1091'))),
  ('public.campaign_events.contacts_projection_capture_event_1091', (not exists(select 1 from pg_trigger where tgrelid=to_regclass('public.campaign_events') and tgname='contacts_projection_capture_event_1091'))),
  ('public.archived_leads.contacts_projection_capture_archive_1091', (not exists(select 1 from pg_trigger where tgrelid=to_regclass('public.archived_leads') and tgname='contacts_projection_capture_archive_1091'))),
  ('public.contacts_projection_capture_1091.contacts_projection_capture_transition_1091', (not exists(select 1 from pg_trigger where tgrelid=to_regclass('public.contacts_projection_capture_1091') and tgname='contacts_projection_capture_transition_1091'))),
  ('public.campaigns.contacts_projection_campaign_move_1091', (not exists(select 1 from pg_trigger where tgrelid=to_regclass('public.campaigns') and tgname='contacts_projection_campaign_move_1091'))),
  ('public.crm_contacts.contacts_projection_capture_crm_1091', (not exists(select 1 from pg_trigger where tgrelid=to_regclass('public.crm_contacts') and tgname='contacts_projection_capture_crm_1091'))),
  ('public.crm_contact_points.contacts_projection_capture_crm_1091', (not exists(select 1 from pg_trigger where tgrelid=to_regclass('public.crm_contact_points') and tgname='contacts_projection_capture_crm_1091'))),
  ('public.contacts_projection_capture_1091.contacts_projection_reset_manual_1091', (not exists(select 1 from pg_trigger where tgrelid=to_regclass('public.contacts_projection_capture_1091') and tgname='contacts_projection_reset_manual_1091'))),
  ('schema crm_source_recovery', (to_regnamespace('crm_source_recovery') is null)),
  ('crm_source_recovery.source_key', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='source_key'))),
  ('crm_source_recovery.segment_state', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='segment_state'))),
  ('crm_source_recovery.source_erased', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='source_erased'))),
  ('crm_source_recovery.lock_segment', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='lock_segment'))),
  ('crm_source_recovery.stage_erasure', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='stage_erasure'))),
  ('crm_source_recovery.verify_erasure', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='verify_erasure'))),
  ('crm_source_recovery.confirm_restored_absence', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='confirm_restored_absence'))),
  ('crm_source_recovery.guard_source', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='guard_source'))),
  ('public.delete_empty_campaign_1098', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='delete_empty_campaign_1098'))),
  ('crm_source_recovery.contacts_covered', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='contacts_covered'))),
  ('public.contacts_with_recovery_1098', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_with_recovery_1098'))),
  ('public.contacts_pilot_1098', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_pilot_1098'))),
  ('public.crm_legacy_history_available_1098', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='crm_legacy_history_available_1098'))),
  ('crm_source_recovery.discard_projected_sources', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='discard_projected_sources'))),
  ('crm_source_recovery.checkpoint', (to_regclass('crm_source_recovery.checkpoint') is null)),
  ('crm_source_recovery.coverage', (to_regclass('crm_source_recovery.coverage') is null)),
  ('crm_source_recovery.operation', (to_regclass('crm_source_recovery.operation') is null)),
  ('crm_source_recovery.erasure', (to_regclass('crm_source_recovery.erasure') is null)),
  ('crm_source_recovery.erasure_operation_id_idx', (to_regclass('crm_source_recovery.erasure_operation_id_idx') is null)),
  ('public.contacts_projection_source_erasure_1098', (to_regclass('public.contacts_projection_source_erasure_1098') is null)),
  ('crm_source_recovery.operation.verify_erasure', (not exists(select 1 from pg_trigger where tgrelid=to_regclass('crm_source_recovery.operation') and tgname='verify_erasure'))),
  ('public.leads.crm_guard_lead_delete', (not exists(select 1 from pg_trigger where tgrelid=to_regclass('public.leads') and tgname='crm_guard_lead_delete'))),
  ('public.archived_leads.crm_guard_archive_delete', (not exists(select 1 from pg_trigger where tgrelid=to_regclass('public.archived_leads') and tgname='crm_guard_archive_delete'))),
  ('public.leads.crm_guard_lead_provenance', (not exists(select 1 from pg_trigger where tgrelid=to_regclass('public.leads') and tgname='crm_guard_lead_provenance'))),
  ('public.archived_leads.crm_guard_archive_provenance', (not exists(select 1 from pg_trigger where tgrelid=to_regclass('public.archived_leads') and tgname='crm_guard_archive_provenance'))),
  ('public.leads.crm_guard_lead_truncate', (not exists(select 1 from pg_trigger where tgrelid=to_regclass('public.leads') and tgname='crm_guard_lead_truncate'))),
  ('public.archived_leads.crm_guard_archive_truncate', (not exists(select 1 from pg_trigger where tgrelid=to_regclass('public.archived_leads') and tgname='crm_guard_archive_truncate'))),
  ('crm_source_recovery.erasure.contacts_discard_erased_sources_1098', (not exists(select 1 from pg_trigger where tgrelid=to_regclass('crm_source_recovery.erasure') and tgname='contacts_discard_erased_sources_1098'))),
  ('crm_contact_points.kind avant B2', (exists(select 1 from pg_constraint where conrelid=to_regclass('public.crm_contact_points') and conname='crm_contact_points_kind_check' and contype='c' and convalidated and pg_get_expr(conbin,conrelid)='(kind = ''email''::text)'))),
  ('crm_contacts.manual_first_name', (not exists(select 1 from pg_attribute where attrelid=to_regclass('public.crm_contacts') and attname='manual_first_name' and attnum>0 and not attisdropped))),
  ('crm_contacts.manual_last_name', (not exists(select 1 from pg_attribute where attrelid=to_regclass('public.crm_contacts') and attname='manual_last_name' and attnum>0 and not attisdropped))),
  ('crm_contacts.manual_revision', (not exists(select 1 from pg_attribute where attrelid=to_regclass('public.crm_contacts') and attname='manual_revision' and attnum>0 and not attisdropped)))
  ) checked(label, ok) where ok is distinct from true;
  if failures is not null then raise exception 'Catalogue inattendu avant Contacts B1 et B2 — %', failures; end if;
end
$contacts_install_guard$;

-- supabase/migrations/20261229190000_contacts_history_read_1091.sql
-- SHA-256 LF f9b2a45eb869f8d1390bbaff108a571f69fd423c63f8189210ebb0540ae03ddb
set local search_path = pg_catalog, public;

-- Canonicalization for visual grouping only, never evidence of identity.
create function public.contacts_history_email_1091(p_value text)
returns text language plpgsql immutable parallel safe set search_path = pg_catalog as $body$
declare v text; local_part text; domain_part text; label text;
begin
  if p_value is null then return null; end if;
  v := regexp_replace(p_value, '^[[:space:]]+|[[:space:]]+$', '', 'g');
  if length(v) > 254 or v !~ '^[!-~]+$' or v !~ '^[^@]+@[^@]+$' then return null; end if;
  local_part := split_part(v, '@', 1);
  domain_part := split_part(v, '@', 2);
  if length(local_part) > 64 or local_part !~ $pattern$^[A-Za-z0-9!#$%&'*+/=?^_`{|}~.\-]+$$pattern$
    or local_part like '.%' or local_part like '%.' or position('..' in local_part) > 0
    or array_length(string_to_array(domain_part, '.'), 1) < 2 then return null; end if;
  foreach label in array string_to_array(domain_part, '.') loop
    if length(label) < 1 or length(label) > 63 or label !~ '^[A-Za-z0-9-]+$'
      or label like '-%' or label like '%-' or lower(label) like 'xn--%' then return null; end if;
  end loop;
  return local_part || '@' || lower(domain_part);
end $body$;
revoke all on function public.contacts_history_email_1091(text) from public, anon, authenticated, service_role;

-- Until independent erasure coverage is integrated, historical sources must
-- not be exposed when the journal or bridge is installed. A restored journal
-- cannot prove its own freshness. Both objects can be absent before #1043.
create function public.contacts_history_erasure_unverified_1091()
returns boolean language sql stable set search_path = pg_catalog as $$
  select to_regclass('public.crm_erasure_journal') is not null
      or to_regclass('public.crm_history_links_1038') is not null
$$;
revoke all on function public.contacts_history_erasure_unverified_1091() from public, anon, authenticated, service_role;

-- Only callers that already verified the historical segment may consult this
-- hook. No journal-backed segment is verified by the default guard above.
-- Isolated tests replace it with a per-source decision from the #1106 fixture.
create function public.contacts_history_lead_visible_1091(p_workspace text,p_lead text)
returns boolean language sql stable as $$ select true $$;
revoke all on function public.contacts_history_lead_visible_1091(text,text) from public,anon,authenticated,service_role;

-- Dynamic lookup preserves compatibility before #1043 exists. The link is
-- deliberately tested before grouping; no link or token leaves the database.
create function public.contacts_history_is_projection_1091(p_contact uuid)
returns boolean language plpgsql stable set search_path = pg_catalog as $body$
declare found_projection boolean;
begin
  if to_regclass('public.crm_history_links_1038') is null then return false; end if;
  execute 'select exists(select 1 from public.crm_history_links_1038 where contact_id = $1)'
    into found_projection using p_contact;
  return found_projection;
end $body$;
revoke all on function public.contacts_history_is_projection_1091(uuid) from public, anon, authenticated, service_role;

-- Only explicit identity links can carry a restriction into the manual segment.
-- This helper also works before the loyalty tables have been installed.
create function public.contacts_history_manual_visible_1091(p_workspace text,p_scope uuid,p_contact uuid)
returns boolean language plpgsql stable set search_path=pg_catalog as $$
declare restricted boolean;
begin
  if to_regclass('public.loyalty_identity_restrictions_1066') is null then return true; end if;
  if to_regclass('public.loyalty_identity_contacts_1058') is null then return false; end if;
  execute 'select exists(select 1 from public.loyalty_identity_contacts_1058 l
    join public.loyalty_identity_restrictions_1066 r using(workspace_id,scope_id,identity_id)
    where l.workspace_id=$1 and l.scope_id=$2 and l.contact_id=$3)'
  into restricted using p_workspace,p_scope,p_contact;
  return not restricted;
end $$;
revoke all on function public.contacts_history_manual_visible_1091(text,uuid,uuid) from public,anon,authenticated,service_role;

-- This private function is a unified reader. The caller must
-- obtain p_user from a verified server-side Auth session, never from a browser.
create function public.contacts_history_list_1091(
  p_user text, p_workspace text, p_location text, p_query text, p_page integer, p_limit integer,
  p_crm_verified boolean, p_anchor text, p_source text, p_marketing text, p_sort text
) returns jsonb language sql volatile security definer set search_path = pg_catalog, public as $$
with permitted as materialized (
  select m.id as membership_id, m.role
  from public.merchant_workspace_memberships m
  join public.merchants l on l.id = p_location and l.workspace_id = m.workspace_id and l.location_status = 'active'
  join public.merchant_membership_locations ml on ml.membership_id = m.id and ml.merchant_id = l.id
  where m.merchant_user_id = p_user and m.workspace_id = p_workspace and m.status = 'active'
    and m.role in ('owner', 'admin', 'manager', 'cashier', 'analyst')
    and p_page between 1 and 99999 and p_limit between 1 and 1001
    and length(coalesce(p_query, '')) <= 100 and length(coalesce(p_anchor, '')) <= 200
    and p_source in ('all','game','loyalty','import','manual')
    and p_marketing in ('all','unknown','not_allowed','opposed','allowed','unreachable')
    and p_sort in ('recent','first','participations','gains','name')
  for share of m, l, ml
), crm_scope as materialized (
  select s.id as scope_id
  from permitted p
  join public.customer_scope_locations sl on sl.workspace_id=p_workspace and sl.location_id=p_location
    and sl.valid_from <= now() and (sl.valid_until is null or sl.valid_until > now())
  join public.customer_scopes s on s.workspace_id=p_workspace and s.id=sl.scope_id and s.status='active'
  where p_crm_verified is true and p.role in ('owner','admin','manager')
    and (select count(*) from public.customer_scope_locations candidate
      where candidate.workspace_id=p_workspace and candidate.location_id=p_location
        and candidate.valid_from<=now() and (candidate.valid_until is null or candidate.valid_until>now())) = 1
  for update of s for share of sl
), scope_locations as materialized (
  select historical.scope_id, historical.location_id
  from public.customer_scope_locations historical
  join crm_scope s on s.scope_id=historical.scope_id
  where historical.workspace_id=p_workspace
  for share of historical
), crm_allowed as materialized (
  select s.scope_id
  from crm_scope s cross join permitted p
  where not exists (
    select 1 from scope_locations historical
    where historical.scope_id=s.scope_id and not exists (
      select 1 from public.merchant_membership_locations ml
      where ml.membership_id=p.membership_id and ml.merchant_id=historical.location_id for share
    )
  )
), facts as materialized (
  select 'legacy:' || l.id as id, l.first_name, l.email, l.created_at, l.prize_id,
    'game'::text as source, public.contacts_history_email_1091(l.email) as canonical,
    l.id as legacy_id, l.campaign_id, c.title as campaign_title, l.contact_pending, l.status,
    coalesce(l.prize_label_snapshot, prize.label) as prize_label_snapshot, l.redeemed_at, l.marketing_consent, l.consent_timestamp,
    null::uuid as crm_contact_id, null::uuid as crm_point_id, null::uuid as crm_scope_id,
    'unknown'::text as marketing_state, l.created_at as activity_at
  from public.leads l
  join public.campaigns c on c.id = l.campaign_id and c.merchant_id = p_location
  left join public.prizes prize on prize.id=l.prize_id and prize.campaign_id=c.id
  cross join permitted
  where not public.contacts_history_erasure_unverified_1091()
    and public.contacts_history_lead_visible_1091(p_workspace,l.id::text) is true
    and not exists (select 1 from public.archived_leads a where a.id = l.id)
  union all
  select 'crm:' || c.id::text || ':' || coalesce(cp.id::text, 'none'), null::text, cp.value,
    c.created_at, null::text, coalesce(c.source, 'unknown'), public.contacts_history_email_1091(cp.value),
    null::text, null::text, null::text, null::boolean, null::text,
    null::text, null::timestamptz, null::boolean, null::timestamptz,
    c.id, cp.id, c.scope_id,
    case when exists(select 1 from public.crm_consent_events e where e.workspace_id=c.workspace_id
      and e.scope_id=c.scope_id and e.contact_id=c.id and e.purpose='marketing_email' and e.action='opposed') then 'opposed'
    when exists(select 1 from public.crm_consent_preferences pref where pref.workspace_id=c.workspace_id
      and pref.scope_id=c.scope_id and pref.contact_id=c.id and pref.contact_point_id=cp.id
      and pref.purpose='marketing_email' and pref.latest_action in ('refused','withdrawn')) then 'not_allowed'
    else 'unknown' end,
    greatest(c.created_at,coalesce((select max(e.occurred_at) from public.crm_consent_events e
      where e.workspace_id=c.workspace_id and e.scope_id=c.scope_id and e.contact_id=c.id
        and e.contact_point_id=cp.id),c.created_at))
  from public.crm_contacts c
  join crm_allowed s on s.scope_id=c.scope_id
  left join public.crm_contact_points cp on cp.workspace_id=c.workspace_id and cp.scope_id=c.scope_id
    and cp.contact_id=c.id and cp.kind='email'
  -- CRM origin alone does not establish a right to expose a loyalty source.
  -- Exclude it before grouping, search, counts, detail and export until a
  -- per-card link and authorization are available in the same snapshot.
  where c.workspace_id=p_workspace and c.source is distinct from 'loyalty'
    and (c.source is distinct from 'manual' or public.contacts_history_manual_visible_1091(c.workspace_id,c.scope_id,c.id))
    and not public.contacts_history_is_projection_1091(c.id)
), keyed as materialized (
  select *, (case when canonical is null then 'source:' || id else 'email:' || canonical end) collate "C" as grouping_key
  from facts
), anchor_group as materialized (
  -- The anchor is resolved only among already authorized, undeleted facts.
  select grouping_key from keyed where p_anchor is not null and id=p_anchor
), scoped_keyed as materialized (
  select * from keyed k
  where p_anchor is null or exists(select 1 from anchor_group a where a.grouping_key=k.grouping_key)
), authorized_plays as materialized (
  select cp.campaign_id, cp.participation_id, cp.created_at
  from public.campaign_participations cp
  join public.campaigns c on c.id=cp.campaign_id and c.merchant_id=p_location
  cross join permitted
), lead_play_keys as materialized (
  select grouping_key, campaign_id, 'lead:' || legacy_id as participation_id
  from scoped_keyed where legacy_id is not null
), session_play_keys as materialized (
  -- Resolve source/session links first. Otherwise a planner can join every
  -- contact to every play in the campaign before testing the event evidence.
  select k.grouping_key, k.campaign_id, 'session:' || (e.metadata->>'sessionId') as participation_id
  from public.campaign_events e
  join scoped_keyed k on k.campaign_id=e.campaign_id and k.legacy_id=e.lead_id
  where k.legacy_id is not null and e.event_type in ('lead_created','game_played')
    and nullif(e.metadata->>'sessionId','') is not null
), linked_participations as materialized (
  -- Only existing lead/session evidence links a play to a contact. The
  -- canonical view de-duplicates plays and excludes unfinished forms.
  select k.grouping_key, cp.campaign_id, cp.participation_id, cp.created_at
  from lead_play_keys k join authorized_plays cp using (campaign_id, participation_id)
  union
  select k.grouping_key, cp.campaign_id, cp.participation_id, cp.created_at
  from session_play_keys k join authorized_plays cp using (campaign_id, participation_id)
), participation_stats as materialized (
  select grouping_key, count(*) as participations, min(created_at) as first_participation,
    max(created_at) as last_participation
  from linked_participations group by grouping_key
), grouped as materialized (
  select grouping_key,
    (array_agg(id order by created_at desc, id desc))[1] as representative_id,
    (array_agg(email order by created_at desc, id desc))[1] as email,
    (array_agg(btrim(first_name) order by created_at desc, id desc) filter (where length(btrim(coalesce(first_name, ''))) > 0))[1] as first_name,
    count(*) as source_count,
    count(*) filter (where prize_id is not null) as prize_sources,
    array_agg(distinct source order by source) as sources,
    case when bool_or(marketing_state='opposed') then 'opposed'
      when bool_or(marketing_state='not_allowed') then 'not_allowed' else 'unknown' end as marketing,
    min(created_at) as first_at, max(activity_at) as last_at,
    bool_or(coalesce(p_query, '') = '' or position(lower(p_query) in lower(coalesce(first_name, ''))) > 0
      or position(lower(p_query) in lower(coalesce(email, ''))) > 0) as matches
  from scoped_keyed group by grouping_key
), filtered as materialized (
  select g.*, coalesce(p.participations,0) as participations, p.first_participation, p.last_participation,
    greatest(g.last_at, coalesce(p.last_participation,g.last_at)) as last_activity
  from grouped g left join participation_stats p on p.grouping_key=g.grouping_key
  where g.matches and (p_source='all' or p_source=any(g.sources))
    and (p_marketing='all' or p_marketing=g.marketing)
),
page_rows as (
  select *, row_number() over (order by
    case when p_sort='name' then lower(coalesce(first_name,email,'')) end asc,
    case when p_sort='first' then first_participation end asc nulls last,
    case when p_sort='participations' then participations end desc,
    case when p_sort='gains' then prize_sources end desc,
    last_activity desc, representative_id desc) as sort_rank
  from filtered order by sort_rank
  limit p_limit offset case when p_anchor is null then (p_page - 1) * p_limit else 0 end
), selected_group as materialized (
  select grouping_key from keyed where p_anchor is not null and id=p_anchor
), history_items as materialized (
  select k.id, k.source, k.first_name, k.email, k.created_at, k.campaign_title, k.contact_pending, k.status,
    k.prize_label_snapshot, k.redeemed_at, k.marketing_consent, k.consent_timestamp,
    case when k.legacy_id is not null then 'legacy' else 'crm' end as kind,
    null::text as purpose, null::text as consent_action, null::text as notice_version,
    null::text as consent_source, null::timestamptz as recorded_at
  from scoped_keyed k join selected_group selected on selected.grouping_key=k.grouping_key
  union all
  select 'consent:' || e.id::text, 'consent'::text, null::text, null::text, e.occurred_at,
    null::text, null::boolean, null::text, null::text, null::timestamptz, null::boolean, null::timestamptz,
    'consent'::text, e.purpose, e.action, e.notice_version, e.source, e.recorded_at
  from public.crm_consent_events e
  join scoped_keyed k on k.crm_contact_id=e.contact_id and k.crm_point_id=e.contact_point_id
    and k.crm_scope_id=e.scope_id
  join selected_group selected on selected.grouping_key=k.grouping_key
  where e.workspace_id=p_workspace
  union all
  -- Only a recorded send time is evidence of an outgoing reward email. The
  -- recipient, provider identifier, subject and webhook payload stay private.
  select 'reward-email:' || d.id::text, 'email'::text, null::text, null::text, d.sent_at,
    k.campaign_title, null::boolean, 'sent'::text, null::text, null::timestamptz, null::boolean, null::timestamptz,
    'email'::text, null::text, null::text, null::text, null::text, null::timestamptz
  from scoped_keyed k join selected_group selected on selected.grouping_key=k.grouping_key
  join public.reward_email_deliveries d on d.lead_id=k.legacy_id and d.campaign_id=k.campaign_id
  where k.legacy_id is not null and d.sent_at is not null
), history_rows as (
  select * from history_items order by created_at desc, id desc limit p_limit offset (p_page - 1) * p_limit
)
select jsonb_build_object(
  'authorized', exists(select 1 from permitted),
  'historicalIncomplete', exists(select 1 from permitted) and public.contacts_history_erasure_unverified_1091(),
  'crmIncomplete', exists(select 1 from permitted)
    and exists(select 1 from public.customer_scope_locations candidate where candidate.workspace_id=p_workspace
      and candidate.location_id=p_location and candidate.valid_from<=now() and (candidate.valid_until is null or candidate.valid_until>now()))
    and not exists(select 1 from crm_allowed),
  'loyaltyIncomplete', exists(select 1 from public.crm_contacts c join crm_allowed a on a.scope_id=c.scope_id
    where c.workspace_id=p_workspace and c.source='loyalty'),
  'total', (select count(*) from filtered),
  'uniqueAddresses', (select count(*) from filtered where grouping_key like 'email:%'),
  'sources', coalesce((select sum(source_count) from filtered), 0),
  'participations', coalesce((select sum(participations) from filtered), 0),
  'rows', coalesce((select jsonb_agg(jsonb_build_object(
    'id', representative_id, 'email', email, 'firstName', first_name,
    'sources', source_count, 'sourceTypes', sources, 'marketing', marketing, 'prizeSources', prize_sources,
    'participations', participations, 'firstParticipationAt', first_participation,
    'lastParticipationAt', last_participation, 'firstSourceAt', first_at, 'lastSourceAt', last_at
  ) order by sort_rank) from page_rows), '[]'::jsonb),
  'historyTotal', (select count(*) from history_items),
  'history', coalesce((select jsonb_agg(jsonb_build_object(
    'id', id, 'kind', kind, 'source', source, 'firstName', first_name, 'email', email, 'createdAt', created_at,
    'campaignTitle', campaign_title, 'contactPending', contact_pending, 'status', status,
    'prizeLabel', prize_label_snapshot, 'redeemedAt', redeemed_at,
    'historicalMarketingChoice', marketing_consent, 'historicalChoiceAt', consent_timestamp,
    'purpose', purpose, 'consentAction', consent_action, 'noticeVersion', notice_version,
    'consentSource', consent_source, 'recordedAt', recorded_at
  ) order by created_at desc, id desc) from history_rows), '[]'::jsonb)
);
$$;
revoke all on function public.contacts_history_list_1091(text,text,text,text,integer,integer,boolean,text,text,text,text) from public, anon, authenticated, service_role;
grant execute on function public.contacts_history_list_1091(text,text,text,text,integer,integer,boolean,text,text,text,text) to service_role;


-- supabase/migrations/20261229210000_contacts_projection_queue_1091.sql
-- SHA-256 LF 45a0aceab0b871808d87cc47b89c469d69c4ee361b0e01ffb60f0d400d71c94e
set local search_path = pg_catalog, public;

-- Inactive staging infrastructure only. It neither reads nor exposes a
-- contact, runs a worker, nor supplies erasure or restoration evidence.
create table public.contacts_projection_capture_1091 (
  singleton boolean primary key default true check (singleton),
  enabled boolean not null default false
);
insert into public.contacts_projection_capture_1091(singleton,enabled) values (true,false);
-- A consumed queue row can be created again. A database sequence prevents its
-- revision from restarting at one and lets workers reject stale acknowledgments.
create sequence public.contacts_projection_revision_1091 as bigint;
revoke all on sequence public.contacts_projection_revision_1091 from public, anon, authenticated, service_role;
create table public.contacts_projection_pending_1091 (
  lead_id text not null,
  campaign_id text not null,
  revision bigint not null default nextval('public.contacts_projection_revision_1091') check (revision > 0),
  priority smallint not null default 0 check(priority in (0,1)),
  queued_at timestamptz not null default clock_timestamp(),
  primary key (lead_id,campaign_id)
);
create index contacts_projection_pending_order_1091 on public.contacts_projection_pending_1091(priority,queued_at,lead_id,campaign_id);
alter table public.contacts_projection_capture_1091 enable row level security;
alter table public.contacts_projection_pending_1091 enable row level security;
revoke all on public.contacts_projection_capture_1091, public.contacts_projection_pending_1091 from public, anon, authenticated, service_role;

-- Revision is advanced transactionally with the source change. No names,
-- addresses, consent, erasure inference, or credentials enter this queue.
-- Changes of source id/campaign enqueue both old and new provenance.
create function public.contacts_projection_enqueue_1091()
returns trigger language plpgsql security definer set search_path = pg_catalog as $body$
begin
  if not coalesce((select c.enabled from public.contacts_projection_capture_1091 c where c.singleton),false) then
    if tg_op = 'DELETE' then return old; else return new; end if;
  end if;
  if tg_op in ('UPDATE','DELETE') then
    insert into public.contacts_projection_pending_1091(lead_id,campaign_id)
      values(old.id::text,old.campaign_id::text)
      on conflict (lead_id,campaign_id) do update set
        revision=nextval('public.contacts_projection_revision_1091'),priority=0,queued_at=clock_timestamp();
  end if;
  if tg_op = 'INSERT' or (tg_op = 'UPDATE' and (new.id is distinct from old.id or new.campaign_id is distinct from old.campaign_id)) then
    insert into public.contacts_projection_pending_1091(lead_id,campaign_id)
      values(new.id::text,new.campaign_id::text)
      on conflict (lead_id,campaign_id) do update set
        revision=nextval('public.contacts_projection_revision_1091'),priority=0,queued_at=clock_timestamp();
  end if;
  if tg_op = 'DELETE' then return old; else return new; end if;
end $body$;
revoke all on function public.contacts_projection_enqueue_1091() from public, anon, authenticated, service_role;
create trigger contacts_projection_enqueue_1091 after insert or update or delete on public.leads
  for each row execute function public.contacts_projection_enqueue_1091();


-- supabase/migrations/20261229220000_contacts_projection_storage_1091.sql
-- SHA-256 LF 4943cbd8dddad690559756e44aad2ed600c83bd1c9bdcc2f90eaf9f2c9427216
set local search_path = pg_catalog, public;

-- Empty, private derived storage. It creates no CRM identity and is not a
-- reader, worker, erasure witness or authorization to expose a source.
create table public.contacts_projection_groups_1091 (
  workspace_id text not null,
  location_id text not null,
  group_key text not null,
  email text,
  first_name text,
  first_source_at timestamptz not null,
  last_source_at timestamptz not null,
  source_count bigint not null check (source_count > 0),
  participation_count bigint not null check (participation_count >= 0),
  prize_count bigint not null check (prize_count >= 0),
  representative_id text,
  first_participation_at timestamptz,
  last_participation_at timestamptz,
  primary key(workspace_id,location_id,group_key)
);
create index contacts_projection_groups_recent_1091 on public.contacts_projection_groups_1091(workspace_id,location_id,last_source_at desc,group_key);
create index contacts_projection_groups_name_1091 on public.contacts_projection_groups_1091(workspace_id,location_id,lower(first_name),group_key);
create table public.contacts_projection_sources_1091 (
  workspace_id text not null,
  location_id text not null,
  source_kind text not null check (source_kind in ('lead','crm')),
  source_id text not null,
  group_key text not null,
  source_revision bigint not null check (source_revision > 0),
  source_at timestamptz not null,
  first_name text,
  email text,
  primary key(workspace_id,location_id,source_kind,source_id)
);
create index contacts_projection_sources_group_1091 on public.contacts_projection_sources_1091(workspace_id,location_id,group_key,source_at desc,source_id);
create index contacts_projection_sources_lead_1091 on public.contacts_projection_sources_1091(source_id) where source_kind='lead';
create table public.contacts_projection_receipts_1091 (
  workspace_id text not null,
  location_id text not null,
  event_id text not null,
  primary key(workspace_id,location_id,event_id)
);
create table public.contacts_projection_state_1091 (
  workspace_id text not null,
  location_id text not null,
  segment text not null check (segment in ('leads','crm')),
  state text not null check (state in ('building','ready','stale','blocked')),
  updated_at timestamptz not null default clock_timestamp(),
  primary key(workspace_id,location_id,segment)
);
alter table public.contacts_projection_groups_1091 enable row level security;
alter table public.contacts_projection_sources_1091 enable row level security;
alter table public.contacts_projection_receipts_1091 enable row level security;
alter table public.contacts_projection_state_1091 enable row level security;
revoke all on public.contacts_projection_groups_1091,public.contacts_projection_sources_1091,
  public.contacts_projection_receipts_1091,public.contacts_projection_state_1091 from public,anon,authenticated,service_role;


-- supabase/migrations/20261229230000_contacts_projection_lead_ingest_1091.sql
-- SHA-256 LF 8201429a400868fb0a6c11b41736479eda617879ca6de7ba993f2da6db828d7f
set local search_path = pg_catalog, public;

-- Candidate ingestion only. No reader, scheduler, public grant or readiness
-- assertion is installed. The existing erasure guard remains authoritative.
alter table public.contacts_projection_sources_1091 add column source_parent_id text;

-- Re-running an initial page must not overwrite a newer captured event.
create function public.contacts_projection_seed_leads_1091(p_location text,p_after text,p_limit integer)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare count_rows integer; last_id text;
begin
  if p_limit is null or p_limit<1 or p_limit>500 or p_location is null or length(p_location)>200
    or length(coalesce(p_after,''))>200 then raise exception 'Invalid seed request'; end if;
  if public.contacts_history_erasure_unverified_1091() then
    return jsonb_build_object('status','blocked','count',0,'cursor',p_after);
  end if;
  with selected as materialized (
    select l.id::text as lead_id,l.campaign_id::text as campaign_id
    from public.leads l join public.campaigns c on c.id=l.campaign_id
    join public.merchants m on m.id=c.merchant_id and m.location_status='active'
    where c.merchant_id=p_location and public.contacts_history_lead_visible_1091(m.workspace_id,l.id::text) is true and (p_after is null or l.id::text>p_after)
      and not exists(select 1 from public.archived_leads a where a.id=l.id)
    order by l.id::text limit p_limit
  ), queued as (
    insert into public.contacts_projection_pending_1091(lead_id,campaign_id,priority)
    select lead_id,campaign_id,1 from selected on conflict (lead_id,campaign_id) do nothing returning 1
  )
  select count(*)::integer,max(lead_id) into count_rows,last_id from selected;
  return jsonb_build_object('status','seeded','count',count_rows,'cursor',coalesce(last_id,p_after));
end $$;

-- Recompute one group from authoritative game and admissible manual CRM facts.
create function public.contacts_projection_refresh_lead_group_1091(p_workspace text,p_location text,p_group text)
returns void language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  delete from public.contacts_projection_groups_1091 where workspace_id=p_workspace and location_id=p_location and group_key=p_group;
  with visible as materialized (
    select 'legacy:'||s.source_id as source_id,s.source_at,s.first_name,s.email,l.campaign_id,l.prize_id
    from public.contacts_projection_sources_1091 s
    join public.leads l on l.id::text=s.source_id and l.campaign_id::text=s.source_parent_id
    join public.campaigns c on c.id=l.campaign_id and c.merchant_id=p_location
    where s.workspace_id=p_workspace and s.location_id=p_location and s.group_key=p_group and s.source_kind='lead'
      and public.contacts_history_lead_visible_1091(p_workspace,l.id::text) is true
      and not exists(select 1 from public.archived_leads a where a.id=l.id)
    union all
    select 'crm:'||s.source_id as source_id,s.source_at,s.first_name,s.email,null::text as campaign_id,null::text as prize_id
    from public.contacts_projection_sources_1091 s
    where s.workspace_id=p_workspace and s.location_id=p_location and s.group_key=p_group and s.source_kind='crm'
      and s.source_parent_id is not null

  ), play_keys as materialized (
    select campaign_id,'lead:'||substr(source_id,8) as participation_id from visible
    union
    select v.campaign_id,'session:'||(e.metadata->>'sessionId')
    from visible v join public.campaign_events e on e.campaign_id=v.campaign_id and e.lead_id=substr(v.source_id,8)
    where e.event_type in ('lead_created','game_played') and nullif(e.metadata->>'sessionId','') is not null
  ), plays as materialized (
    select distinct cp.campaign_id,cp.participation_id,cp.created_at from play_keys k
    join public.campaign_participations cp using(campaign_id,participation_id)
  )
  insert into public.contacts_projection_groups_1091(workspace_id,location_id,group_key,email,first_name,
      first_source_at,last_source_at,source_count,participation_count,prize_count,representative_id,first_participation_at,last_participation_at)
    select p_workspace,p_location,p_group,
      (array_agg(email order by source_at desc,source_id desc))[1],
      (array_agg(btrim(first_name) order by source_at desc,source_id desc) filter(where length(btrim(coalesce(first_name,'')))>0))[1],
      min(source_at),max(source_at),count(*),(select count(*) from plays),count(*) filter(where prize_id is not null),
      (array_agg(source_id order by source_at desc,source_id desc))[1],
      (select min(created_at) from plays),(select max(created_at) from plays)
    from visible having count(*)>0;
end $$;

-- Consume a single authoritative lead event, in the same transaction as the
-- revision-checked acknowledgement. A stale event cannot delete a projection
-- already moved to another campaign. Capture is independently disabled by default.
create function public.contacts_projection_ingest_lead_1091()
returns text language plpgsql security definer set search_path=pg_catalog,public as $$
declare item public.contacts_projection_pending_1091%rowtype; fact record; canonical text; has_fact boolean;
  changed_groups jsonb; entry record;
begin
  if public.contacts_history_erasure_unverified_1091() then return 'blocked'; end if;
  select * into item from public.contacts_projection_pending_1091 order by priority,queued_at,lead_id,campaign_id
    for update skip locked limit 1;
  if not found then return 'idle'; end if;
  perform pg_advisory_xact_lock(hashtextextended('contacts-lead:'||item.lead_id,0));
  select m.workspace_id::text as workspace_id,m.id::text as location_id,l.id::text as source_id,
    l.first_name,l.email,l.created_at
  into fact from public.leads l join public.campaigns c on c.id=l.campaign_id
  join public.merchants m on m.id=c.merchant_id and m.location_status='active'
  where l.id::text=item.lead_id and l.campaign_id::text=item.campaign_id
    and public.contacts_history_lead_visible_1091(m.workspace_id,l.id::text) is true
    and not exists(select 1 from public.archived_leads a where a.id=l.id);
  has_fact:=found;
  select coalesce(jsonb_agg(jsonb_build_object('workspace_id',s.workspace_id,'location_id',s.location_id,'group_key',s.group_key)),'[]'::jsonb)
    into changed_groups from public.contacts_projection_sources_1091 s where s.source_kind='lead' and s.source_id=item.lead_id;
  if has_fact then
    canonical:=public.contacts_history_email_1091(fact.email);
    changed_groups:=changed_groups||jsonb_build_array(jsonb_build_object('workspace_id',fact.workspace_id,'location_id',fact.location_id,
      'group_key',case when canonical is null then 'source:legacy:'||fact.source_id else 'email:'||canonical end));
  end if;
  -- A deterministic order prevents cross-group moves from taking locks in
  -- opposite orders; no lock is taken on the customer game path.
  for entry in select distinct x.workspace_id,x.location_id,x.group_key
    from jsonb_to_recordset(changed_groups) as x(workspace_id text,location_id text,group_key text)
    order by x.workspace_id,x.location_id,x.group_key loop
    perform pg_advisory_xact_lock(hashtextextended(jsonb_build_array('contacts-group',entry.workspace_id,entry.location_id,entry.group_key)::text,0));
  end loop;
  if has_fact then
    delete from public.contacts_projection_sources_1091 s
      where s.source_kind='lead' and s.source_id=item.lead_id
        and (s.workspace_id,s.location_id) is distinct from (fact.workspace_id,fact.location_id);
    insert into public.contacts_projection_sources_1091
      (workspace_id,location_id,source_kind,source_id,group_key,source_revision,source_at,first_name,email,source_parent_id)
    values(fact.workspace_id,fact.location_id,'lead',fact.source_id,
      case when canonical is null then 'source:legacy:'||fact.source_id else 'email:'||canonical end,
      item.revision,fact.created_at,fact.first_name,fact.email,item.campaign_id)
    on conflict(workspace_id,location_id,source_kind,source_id) do update set
      group_key=excluded.group_key,source_revision=excluded.source_revision,source_at=excluded.source_at,
      first_name=excluded.first_name,email=excluded.email,source_parent_id=excluded.source_parent_id
      where public.contacts_projection_sources_1091.source_revision<excluded.source_revision;
  else
    delete from public.contacts_projection_sources_1091 s where s.source_kind='lead'
      and s.source_id=item.lead_id and s.source_parent_id=item.campaign_id;
  end if;
  for entry in select distinct x.workspace_id,x.location_id,x.group_key
    from jsonb_to_recordset(changed_groups) as x(workspace_id text,location_id text,group_key text)
    order by x.workspace_id,x.location_id,x.group_key loop
    perform public.contacts_projection_refresh_lead_group_1091(entry.workspace_id,entry.location_id,entry.group_key);
  end loop;
  delete from public.contacts_projection_pending_1091 where lead_id=item.lead_id
    and campaign_id=item.campaign_id and revision=item.revision;
  return 'processed';
end $$;
revoke all on function public.contacts_projection_seed_leads_1091(text,text,integer) from public,anon,authenticated,service_role;
revoke all on function public.contacts_projection_ingest_lead_1091() from public,anon,authenticated,service_role;
revoke all on function public.contacts_projection_refresh_lead_group_1091(text,text,text) from public,anon,authenticated,service_role;


-- supabase/migrations/20261229240000_contacts_projection_reader_1091.sql
-- SHA-256 LF d327a252bc0f92569c8cb00ddba503d324060efeb69e2c8759e00ac9a9ccf7f8
set local search_path=pg_catalog,public;

-- Fail closed until an independently verified production adapter exists.
-- CI replaces this function only in its dedicated synthetic database.
create function public.contacts_projection_readiness_1091(p_workspace text,p_location text)
returns boolean language sql stable set search_path=pg_catalog as $$ select false $$;
revoke all on function public.contacts_projection_readiness_1091(text,text) from public,anon,authenticated,service_role;
-- The wake migration installs the actual private checkpoint lookup. Until
-- then even a test readiness adapter cannot expose an unfinished projection.
create function public.contacts_projection_bootstrap_complete_1091(p_workspace text,p_location text)
returns boolean language sql stable set search_path=pg_catalog as $$ select false $$;
revoke all on function public.contacts_projection_bootstrap_complete_1091(text,text) from public,anon,authenticated,service_role;

-- Compare the private source rows with authoritative facts without sorting
-- both sets. A keyed anti join preserves the previous exact null semantics.
-- Limit the planner settings to the consistency check. The bounded memory
-- budget avoids repeated disk batches for the hash of a large establishment.
create function public.contacts_projection_leads_current_1091(p_workspace text,p_location text)
returns boolean language sql stable set search_path=pg_catalog,public
set enable_nestloop=off set jit=off set work_mem='24MB' as $$
  select not exists (
    select 1 from public.contacts_projection_sources_1091 s
    where s.workspace_id=p_workspace and s.location_id=p_location and s.source_kind='lead'
    and not exists (
      select 1 from public.leads l join public.campaigns c on c.id=l.campaign_id and c.merchant_id=p_location
      where l.id::text=s.source_id and l.campaign_id::text=s.source_parent_id
        and l.first_name is not distinct from s.first_name and l.email is not distinct from s.email
        and l.created_at=s.source_at
        and public.contacts_history_lead_visible_1091(p_workspace,l.id::text) is true
        and not exists(select 1 from public.archived_leads a where a.id=l.id)
    )
  )
$$;
revoke all on function public.contacts_projection_leads_current_1091(text,text) from public,anon,authenticated,service_role;

-- First indexed-list slice: game contacts only, marked partial. Detail, CRM,
-- loyalty and export remain on their existing independent paths.
create function public.contacts_projection_list_1091(p_user text,p_workspace text,p_location text,p_query text,p_page integer,p_limit integer)
returns jsonb language sql volatile security definer set search_path=pg_catalog,public as $$
with permitted as materialized (
  select m.id from public.merchant_workspace_memberships m
  join public.merchants l on l.id=p_location and l.workspace_id=m.workspace_id and l.location_status='active'
  join public.merchant_membership_locations ml on ml.membership_id=m.id and ml.merchant_id=l.id
  where m.merchant_user_id=p_user and m.workspace_id=p_workspace and m.status='active'
    and m.role in ('owner','admin','manager','cashier','analyst')
    and p_page between 1 and 99999 and p_limit between 1 and 100 and length(coalesce(p_query,''))<=100
  for share of m,l,ml
), ready as materialized (
  select case when exists(select 1 from permitted)
    and public.contacts_projection_readiness_1091(p_workspace,p_location) is true
    and public.contacts_projection_bootstrap_complete_1091(p_workspace,p_location) is true
    and coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false)
    -- Until all event sources have scoped capture, any pending item closes the
    -- candidate. This is conservative and must not be presented as complete.
    and not exists(select 1 from public.contacts_projection_pending_1091)
  then not exists(select 1 from public.contacts_projection_sources_1091 s
      where s.workspace_id=p_workspace and s.location_id=p_location and s.source_kind<>'lead')
    and public.contacts_projection_leads_current_1091(p_workspace,p_location) else false end as ok
), selected as materialized (
  select g.* from public.contacts_projection_groups_1091 g cross join ready
  where ready.ok and g.workspace_id=p_workspace and g.location_id=p_location
    and (coalesce(p_query,'')='' or position(lower(p_query) in lower(coalesce(g.email,'')))>0
      or exists(select 1 from public.contacts_projection_sources_1091 s
        where s.workspace_id=g.workspace_id and s.location_id=g.location_id and s.group_key=g.group_key
          and position(lower(p_query) in lower(coalesce(s.first_name,'')))>0))
), page_rows as materialized (
  select * from selected order by last_source_at desc,group_key desc limit p_limit offset (p_page-1)*p_limit
), enriched as (
  select g.*,s.source_id from page_rows g join lateral (
    select source_id from public.contacts_projection_sources_1091 s
    where s.workspace_id=g.workspace_id and s.location_id=g.location_id and s.group_key=g.group_key and s.source_kind='lead'
    order by s.source_at desc,s.source_id desc limit 1
  ) s on true
)
select jsonb_build_object('ready',(select ok from ready),'authorized',exists(select 1 from permitted),
  'crmIncomplete',true,'historicalIncomplete',false,'loyaltyIncomplete',true,
  'total',(select count(*) from selected),'uniqueAddresses',(select count(*) from selected where group_key like 'email:%'),
  'sources',coalesce((select sum(source_count) from selected),0),
  'participations',coalesce((select sum(participation_count) from selected),0),
  'historyTotal',0,'history','[]'::jsonb,
  'rows',coalesce((select jsonb_agg(jsonb_build_object(
    'id','legacy:'||source_id,'email',email,'firstName',first_name,'sources',source_count,
    'sourceTypes',jsonb_build_array('game'),'marketing','unknown','prizeSources',prize_count,
    'participations',participation_count,'firstParticipationAt',null,'lastParticipationAt',null,
    'firstSourceAt',first_source_at,'lastSourceAt',last_source_at
  ) order by last_source_at desc,group_key desc) from enriched),'[]'::jsonb));
$$;
revoke all on function public.contacts_projection_list_1091(text,text,text,text,integer,integer) from public,anon,authenticated,service_role;
grant execute on function public.contacts_projection_list_1091(text,text,text,text,integer,integer) to service_role;


-- supabase/migrations/20261229250000_contacts_loyalty_summary_1091.sql
-- SHA-256 LF acf672e101dfc76d53abf9410fb455dcf4ab67d181592588a235311a84833a81
set local search_path=pg_catalog,public;

-- Service-only, read-only summary. The contact must be the exact CRM identity
-- already linked to a loyalty identity; matching an address is never enough.
create function public.contacts_loyalty_summary_1091(p_auth uuid,p_workspace text,p_location text,p_contact uuid,p_point uuid)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare v_user text; v_meta jsonb; v_scope uuid; v_identity uuid; v_result jsonb; v_events jsonb; v_event_count integer; v_group jsonb;
begin
  if p_auth is null or p_workspace is null or p_location is null or p_contact is null then return null; end if;
  select raw_app_meta_data into v_meta from auth.users where id=p_auth for share;
  if not found then return null; end if;
  v_user:=nullif(v_meta->>'merchant_user_id','');
  if v_user is null then
    select merchant_user_id into v_user from public.merchant_team_auth_links where auth_user_id=p_auth for share;
    if not found then return null; end if;
  end if;
  select scope_id into v_scope from public.crm_contacts where id=p_contact and workspace_id=p_workspace for share;
  if not found or public.contacts_history_is_projection_1091(p_contact) then return null; end if;
  if not public.loyalty_checkout_access_1062(v_user,p_workspace,p_location,v_scope) then return null; end if;
  -- The visual address group can include unrelated people. Recheck the
  -- exact CRM anchor and its single-source status in this same transaction.
  v_group:=public.contacts_history_list_1091(v_user,p_workspace,p_location,'',1,1,true,
    'crm:'||p_contact::text||':'||coalesce(p_point::text,'none'),'all','all','recent');
  if v_group->>'authorized' is distinct from 'true' or jsonb_array_length(coalesce(v_group->'rows','[]'::jsonb))<>1
    or (v_group->'rows'->0->>'sources')::integer is distinct from 1 then return null; end if;
  select identity_id into v_identity from public.loyalty_identity_contacts_1058
    where workspace_id=p_workspace and scope_id=v_scope and contact_id=p_contact for share;
  if not found or public.loyalty_identity_restricted_1066(p_workspace,v_scope,v_identity) is distinct from false then return null; end if;
  perform 1 from public.loyalty_programs_1051 p join public.loyalty_program_sites_1051 ps
    on ps.workspace_id=p.workspace_id and ps.scope_id=p.scope_id and ps.program_id=p.id
    where p.workspace_id=p_workspace and p.scope_id=v_scope and ps.location_id=p_location and ps.selected for share of p,ps;
  select coalesce(jsonb_agg(jsonb_build_object(
    'active',p.active,'threshold',coalesce(c.threshold,p.threshold),
    'stamps',case when c.id is null then 0 else (select count(*) from public.loyalty_stamps_1051 t
      where t.workspace_id=p_workspace and t.scope_id=v_scope and t.program_id=p.id and t.contact_id=p_contact and t.cycle_id=c.id) end,
    'reward',coalesce((coalesce(c.reward_terms,p.reward_terms))->>'reward',''),
    'availableRewards',(select count(*) from public.loyalty_rewards_1051 r
      where r.workspace_id=p_workspace and r.scope_id=v_scope and r.program_id=p.id and r.contact_id=p_contact
        and not exists(select 1 from public.loyalty_reward_redemptions_1062 d where d.reward_id=r.id))
  ) order by p.id),'[]'::jsonb) into v_result
  from public.loyalty_programs_1051 p
  join public.loyalty_program_sites_1051 ps on ps.workspace_id=p.workspace_id and ps.scope_id=p.scope_id
    and ps.program_id=p.id and ps.location_id=p_location and ps.selected
  left join lateral (select * from public.loyalty_cycles_1051 c where c.workspace_id=p_workspace and c.scope_id=v_scope
    and c.program_id=p.id and c.contact_id=p_contact and c.completed_at is null limit 1) c on true
  where p.workspace_id=p_workspace and p.scope_id=v_scope and (p.active or exists(
    select 1 from public.loyalty_cycles_1051 h where h.workspace_id=p_workspace and h.scope_id=v_scope
      and h.program_id=p.id and h.contact_id=p_contact));
  -- The cap is explicit: a larger history is marked incomplete rather than
  -- pretending the first page contains all loyalty activity.
  with timeline as (
    select 'loyalty-stamp:'||s.id::text as id,'loyalty_stamp'::text as kind,s.created_at as happened_at,null::text as reward
      from public.loyalty_stamps_1051 s join public.loyalty_program_sites_1051 ps
        on ps.workspace_id=s.workspace_id and ps.scope_id=s.scope_id and ps.program_id=s.program_id and ps.location_id=p_location and ps.selected
      where s.workspace_id=p_workspace and s.scope_id=v_scope and s.contact_id=p_contact
    union all
    select 'loyalty-reward:'||r.id::text,'loyalty_reward'::text,r.awarded_at,coalesce(r.reward_terms->>'reward','')
      from public.loyalty_rewards_1051 r join public.loyalty_program_sites_1051 ps
        on ps.workspace_id=r.workspace_id and ps.scope_id=r.scope_id and ps.program_id=r.program_id and ps.location_id=p_location and ps.selected
      where r.workspace_id=p_workspace and r.scope_id=v_scope and r.contact_id=p_contact
    union all
    select 'loyalty-redemption:'||d.reward_id::text,'loyalty_redemption'::text,d.used_at,coalesce(r.reward_terms->>'reward','')
      from public.loyalty_reward_redemptions_1062 d join public.loyalty_rewards_1051 r
        on r.id=d.reward_id and r.workspace_id=d.workspace_id and r.scope_id=d.scope_id
      join public.loyalty_program_sites_1051 ps
        on ps.workspace_id=r.workspace_id and ps.scope_id=r.scope_id and ps.program_id=r.program_id and ps.location_id=p_location and ps.selected
      where r.workspace_id=p_workspace and r.scope_id=v_scope and r.contact_id=p_contact
  ), bounded as (select * from timeline order by happened_at desc,id desc limit 101)
  select count(*)::integer,coalesce(jsonb_agg(jsonb_build_object('id',id,'kind',kind,'at',happened_at,'reward',reward)
    order by happened_at desc,id desc),'[]'::jsonb) into v_event_count,v_events from bounded;
  if public.loyalty_identity_restricted_1066(p_workspace,v_scope,v_identity) is distinct from false
    or not public.loyalty_checkout_access_1062(v_user,p_workspace,p_location,v_scope) then return null; end if;
  return jsonb_build_object('programs',v_result,'timelineIncomplete',v_event_count>100,
    'events',case when v_event_count>100 then '[]'::jsonb else v_events end);
end $$;
revoke all on function public.contacts_loyalty_summary_1091(uuid,text,text,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.contacts_loyalty_summary_1091(uuid,text,text,uuid,uuid) to service_role;


-- supabase/migrations/20261229260000_contacts_projection_wake_1091.sql
-- SHA-256 LF 9f588f3b573d463fb7cf882b50359a7131273a227d69f928ec48bd5d1fc0f001
set local search_path=pg_catalog,public;

-- Internal checkpoint, not a proof of erasure coverage or permission to read.
create table public.contacts_projection_bootstrap_1091 (
  workspace_id text not null,location_id text not null,cursor_id text,
  scan_complete boolean not null default false,updated_at timestamptz not null default clock_timestamp(),
  primary key(workspace_id,location_id)
);
alter table public.contacts_projection_bootstrap_1091 enable row level security;
revoke all on public.contacts_projection_bootstrap_1091 from public,anon,authenticated,service_role;
create or replace function public.contacts_projection_bootstrap_complete_1091(p_workspace text,p_location text)
returns boolean language sql stable set search_path=pg_catalog,public as $$
  select exists(select 1 from public.contacts_projection_bootstrap_1091 b
    where b.workspace_id=p_workspace and b.location_id=p_location and b.scan_complete)
$$;
revoke all on function public.contacts_projection_bootstrap_complete_1091(text,text) from public,anon,authenticated,service_role;
-- Fail-closed reader still checks sources. The subsequent reconciliation
-- migration replaces this private no-op with the bounded authoritative scan.
create function public.contacts_projection_reconcile_1091(p_location text,p_limit integer)
returns integer language sql stable set search_path=pg_catalog as $$ select 0 $$;
revoke all on function public.contacts_projection_reconcile_1091(text,integer) from public,anon,authenticated,service_role;

-- B1 installs the CRM worker after the existing game worker.
create function public.contacts_projection_tick_manual_1091(text,integer,integer)
returns jsonb language sql volatile set search_path=pg_catalog as $$ select '{"seeded":0,"processed":0}'::jsonb $$;
revoke all on function public.contacts_projection_tick_manual_1091(text,integer,integer) from public,anon,authenticated,service_role;
create function public.contacts_projection_manual_needs_work_1091(text,text)
returns boolean language sql stable set search_path=pg_catalog as $$ select false $$;
revoke all on function public.contacts_projection_manual_needs_work_1091(text,text) from public,anon,authenticated,service_role;

-- Service-only bounded wake. Its checkpoint and queue consumption commit in
-- one transaction; failed or interrupted attempts are safe to retry. It is
-- inert until capture is separately enabled and the existing barrier passes.
create function public.contacts_projection_tick_1091(p_location text,p_seed_limit integer,p_work_limit integer)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare v_workspace text; v_cursor text; v_complete boolean; v_page jsonb; v_seeded integer:=0; v_processed integer:=0; v_outcome text; v_manual jsonb;
begin
  if p_location is null or length(p_location)>200 or p_seed_limit not between 1 and 200
    or p_seed_limit is null or p_work_limit not between 1 and 50 or p_work_limit is null then raise exception 'Invalid projection wake'; end if;
  if public.contacts_history_erasure_unverified_1091() then return jsonb_build_object('status','blocked'); end if;
  if not coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false) then return jsonb_build_object('status','disabled'); end if;
  select workspace_id into v_workspace from public.merchants where id=p_location and location_status='active' for share;
  if not found then return jsonb_build_object('status','unavailable'); end if;
  insert into public.contacts_projection_bootstrap_1091(workspace_id,location_id) values(v_workspace,p_location) on conflict do nothing;
  select cursor_id,scan_complete into v_cursor,v_complete from public.contacts_projection_bootstrap_1091
    where workspace_id=v_workspace and location_id=p_location for update;
  if not v_complete then
    v_page:=public.contacts_projection_seed_leads_1091(p_location,v_cursor,p_seed_limit);
    if v_page->>'status'<>'seeded' then return jsonb_build_object('status','blocked'); end if;
    v_seeded:=(v_page->>'count')::integer;
    update public.contacts_projection_bootstrap_1091 set cursor_id=v_page->>'cursor',
      scan_complete=v_seeded<p_seed_limit,updated_at=clock_timestamp()
      where workspace_id=v_workspace and location_id=p_location;
  end if;
  if v_complete or v_seeded<p_seed_limit then perform public.contacts_projection_reconcile_1091(p_location,p_seed_limit); end if;
  while v_processed<p_work_limit loop
    v_outcome:=public.contacts_projection_ingest_lead_1091();
    if v_outcome<>'processed' then exit; end if;
    v_processed:=v_processed+1;
  end loop;
  update public.contacts_projection_bootstrap_1091 set updated_at=clock_timestamp()
    where workspace_id=v_workspace and location_id=p_location;
  v_manual:=public.contacts_projection_tick_manual_1091(p_location,p_seed_limit,p_work_limit);
  return jsonb_build_object('status','progress','seeded',v_seeded+(v_manual->>'seeded')::integer,
    'processed',v_processed+(v_manual->>'processed')::integer);
end $$;

-- Reuse an existing authenticated maintenance invocation; no scheduler is
-- created here. SKIP LOCKED avoids two maintenance workers sharing a cursor.
create function public.contacts_projection_recover_1091(p_seed_limit integer,p_work_limit integer)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare v_location text;
begin
  if p_seed_limit is null or p_seed_limit not between 1 and 200 or p_work_limit is null or p_work_limit not between 1 and 50 then raise exception 'Invalid projection recovery'; end if;
  if public.contacts_history_erasure_unverified_1091() then return jsonb_build_object('status','blocked'); end if;
  if not coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false) then return jsonb_build_object('status','disabled'); end if;
  select b.location_id into v_location from public.contacts_projection_bootstrap_1091 b
    join public.merchants m on m.id=b.location_id and m.workspace_id=b.workspace_id and m.location_status='active'
    where not b.scan_complete or exists(select 1 from public.contacts_projection_pending_1091)
      or public.contacts_projection_manual_needs_work_1091(b.workspace_id,b.location_id)
    order by b.scan_complete,b.updated_at,b.workspace_id,b.location_id for update of b skip locked limit 1;
  if not found then return jsonb_build_object('status','idle'); end if;
  return public.contacts_projection_tick_1091(v_location,p_seed_limit,p_work_limit);
end $$;
revoke all on function public.contacts_projection_tick_1091(text,integer,integer) from public,anon,authenticated,service_role;
grant execute on function public.contacts_projection_tick_1091(text,integer,integer) to service_role;
revoke all on function public.contacts_projection_recover_1091(integer,integer) from public,anon,authenticated,service_role;
grant execute on function public.contacts_projection_recover_1091(integer,integer) to service_role;


-- supabase/migrations/20261229270000_contacts_projection_event_capture_1091.sql
-- SHA-256 LF 2c74d4226efd83c0bb54168c24647e42b226584e0846b75aab38041a22ade8cc
set local search_path=pg_catalog,public;

-- Lookup of linked participation evidence; the queue stores only source IDs,
-- never a session token, address or event payload.
create index contacts_projection_event_session_1091 on public.campaign_events(campaign_id,(metadata->>'sessionId'),lead_id)
  where event_type in ('lead_created','game_played') and lead_id is not null and nullif(metadata->>'sessionId','') is not null;

create function public.contacts_projection_enqueue_event_sources_1091(p_campaign text,p_lead text,p_session text)
returns void language sql volatile security definer set search_path=pg_catalog,public as $$
  insert into public.contacts_projection_pending_1091(lead_id,campaign_id,priority)
  select distinct affected.lead_id,p_campaign,0 from (
    select p_lead as lead_id where p_lead is not null
    union
    select e.lead_id::text from public.campaign_events e
      where p_session is not null and e.campaign_id::text=p_campaign and e.event_type in ('lead_created','game_played')
        and e.lead_id is not null and nullif(e.metadata->>'sessionId','') is not null and e.metadata->>'sessionId'=p_session
  ) affected where affected.lead_id is not null and p_campaign is not null
  on conflict(lead_id,campaign_id) do update set revision=nextval('public.contacts_projection_revision_1091'),
    priority=0,queued_at=clock_timestamp();
$$;
create function public.contacts_projection_capture_event_1091()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  if not coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false) then
    if tg_op='DELETE' then return old; else return new; end if;
  end if;
  if tg_op in ('UPDATE','DELETE') and old.event_type in ('lead_created','game_played') then
    perform public.contacts_projection_enqueue_event_sources_1091(old.campaign_id::text,old.lead_id::text,nullif(old.metadata->>'sessionId',''));
  end if;
  if tg_op in ('INSERT','UPDATE') and new.event_type in ('lead_created','game_played') then
    perform public.contacts_projection_enqueue_event_sources_1091(new.campaign_id::text,new.lead_id::text,nullif(new.metadata->>'sessionId',''));
  end if;
  if tg_op='DELETE' then return old; else return new; end if;
end $$;
create trigger contacts_projection_capture_event_1091 after insert or update or delete on public.campaign_events
  for each row execute function public.contacts_projection_capture_event_1091();

create function public.contacts_projection_enqueue_archived_source_1091(p_id text)
returns void language sql volatile security definer set search_path=pg_catalog,public as $$
  insert into public.contacts_projection_pending_1091(lead_id,campaign_id,priority)
  select distinct p_id,source.campaign_id,0 from (
    select l.campaign_id::text as campaign_id from public.leads l where l.id::text=p_id
    union
    select s.source_parent_id from public.contacts_projection_sources_1091 s
      where s.source_kind='lead' and s.source_id=p_id and s.source_parent_id is not null
  ) source where p_id is not null and source.campaign_id is not null
  on conflict(lead_id,campaign_id) do update set revision=nextval('public.contacts_projection_revision_1091'),
    priority=0,queued_at=clock_timestamp();
$$;
create function public.contacts_projection_capture_archive_1091()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  if not coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false) then
    if tg_op='DELETE' then return old; else return new; end if;
  end if;
  if tg_op in ('UPDATE','DELETE') then perform public.contacts_projection_enqueue_archived_source_1091(old.id::text); end if;
  if tg_op in ('INSERT','UPDATE') and (tg_op='INSERT' or new.id is distinct from old.id) then
    perform public.contacts_projection_enqueue_archived_source_1091(new.id::text);
  end if;
  if tg_op='DELETE' then return old; else return new; end if;
end $$;
create trigger contacts_projection_capture_archive_1091 after insert or update or delete on public.archived_leads
  for each row execute function public.contacts_projection_capture_archive_1091();

revoke all on function public.contacts_projection_enqueue_event_sources_1091(text,text,text) from public,anon,authenticated,service_role;
revoke all on function public.contacts_projection_capture_event_1091() from public,anon,authenticated,service_role;
revoke all on function public.contacts_projection_enqueue_archived_source_1091(text) from public,anon,authenticated,service_role;
revoke all on function public.contacts_projection_capture_archive_1091() from public,anon,authenticated,service_role;


-- supabase/migrations/20261229280000_contacts_projection_reconcile_1091.sql
-- SHA-256 LF 33a2af5657ca423d189d738546409549007057e580f14329098297451a2b0391
set local search_path=pg_catalog,public;

-- Requeue stale or missing authoritative sources in bounded pages. The reader
-- already refuses exposure until these discrepancies and the queue are empty.
create or replace function public.contacts_projection_reconcile_1091(p_location text,p_limit integer)
returns integer language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare v_count integer;
begin
  if p_location is null or p_limit is null or p_limit not between 1 and 200 then raise exception 'Invalid projection reconciliation'; end if;
  if public.contacts_history_erasure_unverified_1091() or not coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false) then return 0; end if;
  insert into public.contacts_projection_pending_1091(lead_id,campaign_id,priority)
  select s.source_id,s.source_parent_id,1 from public.contacts_projection_sources_1091 s
  left join public.leads l on l.id::text=s.source_id
  left join public.campaigns c on c.id=l.campaign_id and c.merchant_id=p_location
  where s.location_id=p_location and s.source_kind='lead' and s.source_parent_id is not null
    and (l.id is null or c.id is null or l.campaign_id::text is distinct from s.source_parent_id
      or l.first_name is distinct from s.first_name or l.email is distinct from s.email or l.created_at is distinct from s.source_at
      or public.contacts_history_lead_visible_1091(s.workspace_id,s.source_id) is distinct from true
      or exists(select 1 from public.archived_leads a where a.id=l.id))
  order by s.workspace_id,s.source_id limit p_limit on conflict(lead_id,campaign_id) do nothing;
  get diagnostics v_count=row_count;
  return v_count;
end $$;
revoke all on function public.contacts_projection_reconcile_1091(text,integer) from public,anon,authenticated,service_role;

-- A capture gap invalidates every checkpoint. No source is made visible by
-- this transition; the next wake rescans and reconciles before readiness.
create function public.contacts_projection_capture_transition_1091()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  if new.enabled is distinct from old.enabled then
    update public.contacts_projection_bootstrap_1091 set cursor_id=null,scan_complete=false,updated_at=clock_timestamp();
  end if;
  return new;
end $$;
create trigger contacts_projection_capture_transition_1091 after update of enabled on public.contacts_projection_capture_1091
  for each row execute function public.contacts_projection_capture_transition_1091();

-- A moved game invalidates both sites without scanning participants on the
-- merchant's request path. Subsequent wakes rebuild each site separately.
create function public.contacts_projection_campaign_move_1091()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  if new.merchant_id is distinct from old.merchant_id and coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false) then
    update public.contacts_projection_bootstrap_1091 set cursor_id=null,scan_complete=false,updated_at=clock_timestamp()
      where location_id in (old.merchant_id::text,new.merchant_id::text);
  end if;
  return new;
end $$;
create trigger contacts_projection_campaign_move_1091 after update of merchant_id on public.campaigns
  for each row execute function public.contacts_projection_campaign_move_1091();
revoke all on function public.contacts_projection_capture_transition_1091() from public,anon,authenticated,service_role;
revoke all on function public.contacts_projection_campaign_move_1091() from public,anon,authenticated,service_role;


-- supabase/migrations/20261229290000_contacts_projection_crm_queue_1091.sql
-- SHA-256 LF 1c11e399daaf2504d4f30b7e3aa20bf93d64716e8faaaf81e1d70b2ed83a6417
set local search_path=pg_catalog,public;

-- Private change capture only. This does not grant visibility, assert erasure
-- coverage or activate the projection. Consumer and reader remain separate.
create table public.contacts_projection_crm_pending_1091 (
  contact_id uuid primary key,
  revision bigint not null default nextval('public.contacts_projection_revision_1091') check(revision>0),
  queued_at timestamptz not null default clock_timestamp(),
  priority smallint not null default 0 check(priority in (0,1))
);
create index contacts_projection_crm_pending_order_1091
  on public.contacts_projection_crm_pending_1091(priority,queued_at,contact_id);
create index contacts_projection_crm_parent_1091
  on public.contacts_projection_sources_1091(source_parent_id,location_id) where source_kind='crm';
alter table public.contacts_projection_crm_pending_1091 enable row level security;
revoke all on public.contacts_projection_crm_pending_1091 from public,anon,authenticated,service_role;

create function public.contacts_projection_queue_crm_id_1091(p_contact uuid)
returns void language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  if p_contact is null or not coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false) then return; end if;
  insert into public.contacts_projection_crm_pending_1091(contact_id) values(p_contact)
  on conflict(contact_id) do update set revision=nextval('public.contacts_projection_revision_1091'),queued_at=clock_timestamp(),priority=0;
end $$;

create function public.contacts_projection_capture_crm_1091()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  if tg_table_name='crm_contacts' then
    if tg_op in ('UPDATE','DELETE') then perform public.contacts_projection_queue_crm_id_1091(old.id); end if;
    if tg_op in ('INSERT','UPDATE') then perform public.contacts_projection_queue_crm_id_1091(new.id); end if;
  else
    if tg_op in ('UPDATE','DELETE') then perform public.contacts_projection_queue_crm_id_1091(old.contact_id); end if;
    if tg_op in ('INSERT','UPDATE') then perform public.contacts_projection_queue_crm_id_1091(new.contact_id); end if;
  end if;
  if tg_op='DELETE' then return old; else return new; end if;
end $$;
create trigger contacts_projection_capture_crm_1091 after insert or update or delete on public.crm_contacts
  for each row execute function public.contacts_projection_capture_crm_1091();
create trigger contacts_projection_capture_crm_1091 after insert or update or delete on public.crm_contact_points
  for each row execute function public.contacts_projection_capture_crm_1091();

-- Reused by ingestion and the consistency check. The location is obtained
-- from the scope assignment. A caller never supplies a scope to the reader.
create function public.contacts_projection_manual_facts_1091(p_location text,p_contact uuid default null)
returns table(workspace_id text,location_id text,source_id text,contact_id uuid,scope_id uuid,point_id uuid,
  source_at timestamptz,email text,group_key text)
language sql stable set search_path=pg_catalog,public as $$
  select c.workspace_id,sl.location_id,source.id,c.id,c.scope_id,cp.id,c.created_at,cp.value,
    coalesce('email:'||public.contacts_history_email_1091(cp.value),'source:crm:'||source.id)
  from public.crm_contacts c
  join public.customer_scopes sc on sc.id=c.scope_id and sc.workspace_id=c.workspace_id and sc.status='active'
  join public.customer_scope_locations sl on sl.scope_id=sc.id and sl.workspace_id=sc.workspace_id
    and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now())
  join public.merchants m on m.id=sl.location_id and m.workspace_id=c.workspace_id and m.location_status='active'
  left join public.crm_contact_points cp on cp.contact_id=c.id and cp.scope_id=c.scope_id and cp.workspace_id=c.workspace_id and cp.kind='email'
  cross join lateral (select c.id::text||':'||coalesce(cp.id::text,'none') as id) source
  where (p_location is null or sl.location_id=p_location) and (p_contact is null or c.id=p_contact)
    and c.source='manual' and not public.contacts_history_is_projection_1091(c.id)
    and public.contacts_history_manual_visible_1091(c.workspace_id,c.scope_id,c.id)
$$;
revoke all on function public.contacts_projection_manual_facts_1091(text,uuid) from public,anon,authenticated,service_role;

-- Pages are restartable: a queued later revision is never replaced by seed.
create function public.contacts_projection_seed_manual_1091(p_location text,p_after text,p_limit integer)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare v_count integer; v_cursor text;
begin
  if p_location is null or length(p_location)>200 or length(coalesce(p_after,''))>200 or p_limit is null or p_limit not between 1 and 200 then raise exception 'Invalid CRM seed'; end if;
  if public.contacts_history_erasure_unverified_1091() then return jsonb_build_object('status','blocked','count',0,'cursor',p_after); end if;
  with selected as materialized (
    select distinct contact_id as id from public.contacts_projection_manual_facts_1091(p_location)
    where p_after is null or contact_id>p_after::uuid
    order by contact_id limit p_limit
  ), queued as (insert into public.contacts_projection_crm_pending_1091(contact_id,priority) select id,1 from selected on conflict do nothing returning 1)
  select count(*)::integer,max(id::text) into v_count,v_cursor from selected;
  return jsonb_build_object('status','seeded','count',v_count,'cursor',coalesce(v_cursor,p_after));
end $$;

-- One identity at a time; the queue contains no address or consent. The
-- identity remains canonical in CRM and only source references are projected.
create function public.contacts_projection_ingest_manual_1091()
returns text language plpgsql security definer set search_path=pg_catalog,public as $$
declare item public.contacts_projection_crm_pending_1091%rowtype; changed jsonb; facts jsonb; entry record;
begin
  if public.contacts_history_erasure_unverified_1091() then return 'blocked'; end if;
  select * into item from public.contacts_projection_crm_pending_1091 order by priority,queued_at,contact_id for update skip locked limit 1;
  if not found then return 'idle'; end if;
  perform pg_advisory_xact_lock(hashtextextended('contacts-crm:'||item.contact_id::text,0));
  -- Use one copy of the authoritative rows for both group locking and writes.
  -- If an assignment changes concurrently, the reader fences the old copy
  -- until it is reconciled. A different group must never slip past the locks.
  select coalesce(jsonb_agg(to_jsonb(f)),'[]'::jsonb) into facts
    from public.contacts_projection_manual_facts_1091(null,item.contact_id) f;
  with affected as (
    select s.workspace_id,s.location_id,s.group_key from public.contacts_projection_sources_1091 s
      where s.source_kind='crm' and s.source_parent_id=item.contact_id::text
    union
    select f.workspace_id,f.location_id,f.group_key
      from jsonb_to_recordset(facts) as f(workspace_id text,location_id text,group_key text)
  ) select coalesce(jsonb_agg(to_jsonb(affected)),'[]'::jsonb) into changed from affected;
  for entry in select distinct x.workspace_id,x.location_id,x.group_key from jsonb_to_recordset(changed) as x(workspace_id text,location_id text,group_key text)
    order by x.workspace_id,x.location_id,x.group_key loop
    perform pg_advisory_xact_lock(hashtextextended(jsonb_build_array('contacts-group',entry.workspace_id,entry.location_id,entry.group_key)::text,0));
  end loop;
  delete from public.contacts_projection_sources_1091 where source_kind='crm' and source_parent_id=item.contact_id::text;
  insert into public.contacts_projection_sources_1091(workspace_id,location_id,source_kind,source_id,group_key,source_revision,source_at,first_name,email,source_parent_id)
    select f.workspace_id,f.location_id,'crm',f.source_id,f.group_key,item.revision,f.source_at,null,f.email,f.contact_id::text
    from jsonb_to_recordset(facts) as f(workspace_id text,location_id text,source_id text,
      group_key text,source_at timestamptz,email text,contact_id uuid);
  for entry in select distinct x.workspace_id,x.location_id,x.group_key from jsonb_to_recordset(changed) as x(workspace_id text,location_id text,group_key text)
    order by x.workspace_id,x.location_id,x.group_key loop
    perform public.contacts_projection_refresh_lead_group_1091(entry.workspace_id,entry.location_id,entry.group_key);
  end loop;
  delete from public.contacts_projection_crm_pending_1091 where contact_id=item.contact_id and revision=item.revision;
  return 'processed';
end $$;
revoke all on function public.contacts_projection_seed_manual_1091(text,text,integer) from public,anon,authenticated,service_role;
revoke all on function public.contacts_projection_ingest_manual_1091() from public,anon,authenticated,service_role;

revoke all on function public.contacts_projection_queue_crm_id_1091(uuid) from public,anon,authenticated,service_role;
revoke all on function public.contacts_projection_capture_crm_1091() from public,anon,authenticated,service_role;
-- Each site resumes from a private cursor. The existing wake holds the site
-- checkpoint lock before calling this worker.
alter table public.contacts_projection_bootstrap_1091
  add column manual_cursor text, add column manual_complete boolean not null default false;

create or replace function public.contacts_projection_tick_manual_1091(text,integer,integer)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare p_location alias for $1; p_seed alias for $2; p_work alias for $3;
  cursor_id text; complete boolean; batch jsonb; seeded integer:=0; processed integer:=0;
begin
  select b.manual_cursor,b.manual_complete into strict cursor_id,complete
  from public.contacts_projection_bootstrap_1091 b join public.merchants m
    on m.id=b.location_id and m.workspace_id=b.workspace_id where b.location_id=p_location;
  if not complete then
    batch:=public.contacts_projection_seed_manual_1091(p_location,cursor_id,p_seed);
    if batch->>'status'='seeded' then
      seeded:=(batch->>'count')::integer;
      complete:=seeded<p_seed;
      update public.contacts_projection_bootstrap_1091
        set manual_cursor=batch->>'cursor',manual_complete=complete where location_id=p_location;
    end if;
  end if;
  if complete then
    -- Also catches scope moves, expired assignments, bridge links and covered
    -- restrictions. The list fences any mismatch before this worker runs.
    with expected as materialized (
      select source_id,contact_id,source_at,email,group_key from public.contacts_projection_manual_facts_1091(p_location)
    ), actual as materialized (
      select source_id,source_parent_id::uuid as contact_id,source_at,email,group_key
      from public.contacts_projection_sources_1091 where location_id=p_location and source_kind='crm'
    ), changed as (
      (select * from expected except select * from actual)
      union all (select * from actual except select * from expected)
    )
    insert into public.contacts_projection_crm_pending_1091(contact_id,priority)
    select distinct contact_id,1 from changed where contact_id is not null order by contact_id limit p_seed on conflict do nothing;
  end if;
  while processed<p_work and public.contacts_projection_ingest_manual_1091()='processed' loop
    processed:=processed+1;
  end loop;
  return jsonb_build_object('seeded',seeded,'processed',processed);
end $$;

create or replace function public.contacts_projection_manual_needs_work_1091(text,text)
returns boolean language sql stable set search_path=pg_catalog,public as $$
  select exists(select 1 from public.contacts_projection_bootstrap_1091 b
    where b.workspace_id=$1 and b.location_id=$2 and not b.manual_complete)
    or exists(select 1 from public.contacts_projection_crm_pending_1091)
$$;

create function public.contacts_projection_reset_manual_1091()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  if old.enabled is distinct from new.enabled then
    update public.contacts_projection_bootstrap_1091 set manual_cursor=null,manual_complete=false;
  end if;
  return new;
end $$;
revoke all on function public.contacts_projection_reset_manual_1091() from public,anon,authenticated,service_role;
create trigger contacts_projection_reset_manual_1091 after update of enabled on public.contacts_projection_capture_1091
  for each row execute function public.contacts_projection_reset_manual_1091();


-- supabase/migrations/20261230010000_contacts_projection_b1_list_1091.sql
-- SHA-256 LF 92ab65b1bf1f7a14582980232dd05e6e37a41ae42b645fb3e0858329d2e1386c
set local search_path=pg_catalog,public;

-- All authorization, consistency checks, preferences and list reads use one
-- statement snapshot. The route calls this only for a verified merchant link.
create function public.contacts_projection_b1_list_1091(
  p_user text,p_workspace text,p_location text,p_query text,p_page integer,p_limit integer,
  p_source text,p_marketing text,p_sort text
) returns jsonb language sql volatile security definer set search_path=pg_catalog,public as $$
with permitted as materialized (
  select m.id from public.merchant_workspace_memberships m
  join public.merchants l on l.id=p_location and l.workspace_id=m.workspace_id and l.location_status='active'
  join public.merchant_membership_locations ml on ml.membership_id=m.id and ml.merchant_id=l.id
  where m.merchant_user_id=p_user and m.workspace_id=p_workspace and m.status='active' and m.role in ('owner','admin','manager')
    and p_page between 1 and 99999 and p_limit between 1 and 100 and length(coalesce(p_query,''))<=100
    and p_source in ('all','game','manual') and p_marketing in ('all','unknown','not_allowed','opposed','allowed','unreachable')
    and p_sort in ('recent','first','participations','gains','name')
  for share of m,l,ml
), current_scope as materialized (
  select sc.id from public.customer_scopes sc
  join public.customer_scope_locations sl on sl.workspace_id=sc.workspace_id and sl.scope_id=sc.id
  cross join permitted
  where sc.workspace_id=p_workspace and sc.status='active' and sl.location_id=p_location
    and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now())
    and (select count(*) from public.customer_scope_locations s where s.workspace_id=p_workspace and s.location_id=p_location
      and s.valid_from<=now() and (s.valid_until is null or s.valid_until>now()))=1
  for update of sc for share of sl
), history_sites as materialized (
  select sl.location_id from public.customer_scope_locations sl join current_scope sc on sc.id=sl.scope_id
  where sl.workspace_id=p_workspace for share of sl
), allowed_scope as materialized (
  select sc.id from current_scope sc cross join permitted p
  where not exists(select 1 from history_sites h where not exists(
    select 1 from public.merchant_membership_locations ml where ml.membership_id=p.id and ml.merchant_id=h.location_id for share))
), manual_expected as materialized (
  select f.* from allowed_scope a join public.contacts_projection_manual_facts_1091(p_location) f on f.scope_id=a.id
  where f.workspace_id=p_workspace
), manual_difference as (
  (select source_id,contact_id::text,source_at,email,group_key from manual_expected
  except select source_id,source_parent_id,source_at,email,group_key from public.contacts_projection_sources_1091
    where workspace_id=p_workspace and location_id=p_location and source_kind='crm')
  union all
  (select source_id,source_parent_id,source_at,email,group_key from public.contacts_projection_sources_1091
    where workspace_id=p_workspace and location_id=p_location and source_kind='crm'
  except select source_id,contact_id::text,source_at,email,group_key from manual_expected)
), ready as materialized (
  select case when exists(select 1 from allowed_scope)
    and public.contacts_projection_readiness_1091(p_workspace,p_location) is true
    and public.contacts_projection_bootstrap_complete_1091(p_workspace,p_location) is true
    and exists(select 1 from public.contacts_projection_bootstrap_1091 b
      where b.workspace_id=p_workspace and b.location_id=p_location and b.manual_complete)
    and not public.contacts_history_erasure_unverified_1091()
    and coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false)
    and not exists(select 1 from public.contacts_projection_pending_1091)
    and not exists(select 1 from public.contacts_projection_crm_pending_1091)
  then not exists(select 1 from manual_difference)
    and not exists(select 1 from public.crm_contacts c join allowed_scope a on a.id=c.scope_id
      where c.workspace_id=p_workspace and c.source is distinct from 'manual' and c.source is distinct from 'loyalty'
        and not public.contacts_history_is_projection_1091(c.id))
    and public.contacts_projection_leads_current_1091(p_workspace,p_location) else false end as ok
), manual_preferences as materialized (
  select f.group_key,
    bool_or(exists(select 1 from public.crm_consent_events e where e.workspace_id=p_workspace and e.scope_id=f.scope_id
      and e.contact_id=f.contact_id and e.purpose='marketing_email' and e.action='opposed')) as opposed,
    bool_or(exists(select 1 from public.crm_consent_preferences pref where pref.workspace_id=p_workspace and pref.scope_id=f.scope_id
      and pref.contact_id=f.contact_id and pref.contact_point_id=f.point_id and pref.purpose='marketing_email'
      and pref.latest_action in ('refused','withdrawn'))) as not_allowed,
    count(*) as manual_count,
    max((select max(e.occurred_at) from public.crm_consent_events e where e.workspace_id=p_workspace and e.scope_id=f.scope_id
      and e.contact_id=f.contact_id and e.contact_point_id=f.point_id)) as consent_at
  from manual_expected f cross join ready where ready.ok group by f.group_key
), search_hits as materialized (
  -- Search stored source names and addresses once. A join by group key then
  -- keeps the result identical for groups with an older name or address.
  select distinct s.group_key
  from public.contacts_projection_sources_1091 s cross join ready
  where ready.ok and coalesce(p_query,'')<>'' and s.workspace_id=p_workspace and s.location_id=p_location
    and (position(lower(p_query) in lower(coalesce(s.first_name,'')))>0
      or position(lower(p_query) in lower(coalesce(s.email,'')))>0)
), groups as (
  select g.*,coalesce(p.manual_count,0) as manual_count,
    case when p.opposed then 'opposed' when p.not_allowed then 'not_allowed' else 'unknown' end as marketing,
    greatest(g.last_source_at,p.consent_at) as last_at
  from public.contacts_projection_groups_1091 g cross join ready
  left join manual_preferences p on p.group_key=g.group_key
  where ready.ok and g.workspace_id=p_workspace and g.location_id=p_location
    and (p_source='all' or (p_source='manual' and p.manual_count>0)
      or (p_source='game' and g.source_count>coalesce(p.manual_count,0)))
    and (coalesce(p_query,'')='' or g.group_key in (select group_key from search_hits))
), filtered as materialized (
  select * from groups where p_marketing='all' or marketing=p_marketing
), page_rows as (
  select *,row_number() over(order by
    case when p_sort='name' then lower(coalesce(first_name,email,'')) end,
    case when p_sort='first' then first_participation_at end asc nulls last,
    case when p_sort='participations' then participation_count end desc,
    case when p_sort='gains' then prize_count end desc,
    greatest(last_at,last_participation_at) desc, representative_id desc, group_key desc) as sort_rank
  from filtered order by sort_rank limit p_limit offset (p_page-1)*p_limit
)
select jsonb_build_object('ready',(select ok from ready),'authorized',exists(select 1 from permitted),
  'crmIncomplete',not (select ok from ready),'historicalIncomplete',not (select ok from ready),
  'loyaltyIncomplete',exists(select 1 from public.crm_contacts c join allowed_scope a on a.id=c.scope_id
    cross join ready where ready.ok and c.workspace_id=p_workspace and c.source='loyalty'),
  'total',(select count(*) from filtered),'uniqueAddresses',(select count(*) from filtered where group_key like 'email:%'),
  'sources',coalesce((select sum(source_count) from filtered),0),'participations',coalesce((select sum(participation_count) from filtered),0),
  'historyTotal',0,'history','[]'::jsonb,
  'rows',coalesce((select jsonb_agg(jsonb_build_object(
    'id',representative_id,'email',email,'firstName',first_name,'sources',source_count,
    'sourceTypes',case when manual_count=0 then jsonb_build_array('game')
      when manual_count=source_count then jsonb_build_array('manual') else jsonb_build_array('game','manual') end,
    'marketing',marketing,'prizeSources',prize_count,'participations',participation_count,
    'firstParticipationAt',first_participation_at,'lastParticipationAt',last_participation_at,
    'firstSourceAt',first_source_at,'lastSourceAt',last_at) order by sort_rank) from page_rows),'[]'::jsonb));
$$;
revoke all on function public.contacts_projection_b1_list_1091(text,text,text,text,integer,integer,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.contacts_projection_b1_list_1091(text,text,text,text,integer,integer,text,text,text) to service_role;


-- supabase/migrations/20261230110000_contacts_manual_editor_b2.sql
-- SHA-256 LF 5bef1fa379f3236ee2b08b08a60778b2cd861cdc1036be6058ad6fca14a382b2
set local search_path=pg_catalog,public;

alter table public.crm_contacts
  add column manual_first_name text check (length(manual_first_name) between 1 and 80),
  add column manual_last_name text check (length(manual_last_name) between 1 and 80),
  add column manual_revision integer not null default 0 check(manual_revision>=0);

-- Consent events keep their original email point. An obsolete point remains
-- available for audit, but cannot be selected as the current email address.
alter table public.crm_contact_points drop constraint crm_contact_points_kind_check;
alter table public.crm_contact_points add constraint crm_contact_points_kind_check
  check (kind in ('email','retired_email'));

create table public.contacts_manual_receipts_b2 (
  workspace_id text not null,
  scope_id uuid not null,
  actor_id text not null,
  request_id uuid not null,
  contact_id uuid not null references public.crm_contacts(id) on delete cascade,
  point_id uuid not null references public.crm_contact_points(id) on delete cascade,
  revision integer not null,
  primary key (workspace_id,scope_id,actor_id,request_id)
);
alter table public.contacts_manual_receipts_b2 enable row level security;
revoke all on public.contacts_manual_receipts_b2 from public,anon,authenticated,service_role;

-- Shares the scope lock with the existing restriction and bridge operations.
-- The scope is resolved by the authenticated server, never by the client.
create function public.contacts_manual_access_b2(p_user text,p_workspace text,p_location text,p_scope uuid)
returns boolean language sql volatile set search_path=pg_catalog,public as $$
  select exists(
    select 1 from public.merchant_workspace_memberships m
    join public.merchants l on l.id=p_location and l.workspace_id=m.workspace_id and l.location_status='active'
    join public.customer_scopes sc on sc.id=p_scope and sc.workspace_id=m.workspace_id and sc.status='active'
    join public.merchant_membership_locations ml on ml.membership_id=m.id and ml.merchant_id=l.id
    where m.merchant_user_id=p_user and m.workspace_id=p_workspace and m.status='active' and m.role in ('owner','admin')
      and (select count(*) from public.customer_scope_locations s
        where s.workspace_id=p_workspace and s.location_id=p_location and s.valid_from<=now()
          and (s.valid_until is null or s.valid_until>now()))=1
      and exists(select 1 from public.customer_scope_locations s where s.workspace_id=p_workspace
        and s.scope_id=p_scope and s.location_id=p_location and s.valid_from<=now()
        and (s.valid_until is null or s.valid_until>now()) for share)
      and not exists(select 1 from public.customer_scope_locations s where s.workspace_id=p_workspace and s.scope_id=p_scope
        and not exists(select 1 from public.merchant_membership_locations h
          where h.membership_id=m.id and h.merchant_id=s.location_id for share))
    for update of sc for share of m,l,ml
  )
$$;
revoke all on function public.contacts_manual_access_b2(text,text,text,uuid) from public,anon,authenticated,service_role;

create function public.contacts_manual_editor_b2(
  p_user text,p_workspace text,p_location text,p_scope uuid,p_contact uuid,p_point uuid
) returns jsonb language sql volatile security definer set search_path=pg_catalog,public as $$
  with authorized as materialized (
    select public.contacts_manual_access_b2(p_user,p_workspace,p_location,p_scope) as ok
  )
  select jsonb_build_object('firstName',coalesce(c.manual_first_name,''),'lastName',coalesce(c.manual_last_name,''),
    'email',cp.value,'revision',c.manual_revision)
  from authorized a
  join public.crm_contacts c on a.ok and c.workspace_id=p_workspace and c.scope_id=p_scope
    and c.id=p_contact and c.source='manual'
  join public.crm_contact_points cp on cp.contact_id=c.id and cp.scope_id=c.scope_id and cp.workspace_id=c.workspace_id
    and cp.id=p_point and cp.kind='email'
  where not public.contacts_history_is_projection_1091(c.id)
    and public.contacts_history_manual_visible_1091(c.workspace_id,c.scope_id,c.id)
$$;

create function public.contacts_manual_save_b2(
  p_user text,p_workspace text,p_location text,p_scope uuid,p_request uuid,p_contact uuid,p_point uuid,
  p_revision integer,p_email text,p_first_name text,p_last_name text,p_confirm_split boolean
) returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare
  existing public.contacts_manual_receipts_b2%rowtype;
  contact public.crm_contacts%rowtype;
  current_point public.crm_contact_points%rowtype;
  saved jsonb;
  duplicate_id uuid; duplicate_point uuid;
  new_point uuid;
  canonical text;
  first_name text:=nullif(btrim(p_first_name),'');
  last_name text:=nullif(btrim(p_last_name),'');
begin
  if p_request is null or p_email is null or length(p_email)>320 or p_email<>btrim(p_email)
    or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    return jsonb_build_object('code','invalid','field','email');
  end if;
  if length(first_name)>80 or first_name ~ '[[:cntrl:]]' then return jsonb_build_object('code','invalid','field','firstName'); end if;
  if length(last_name)>80 or last_name ~ '[[:cntrl:]]' then return jsonb_build_object('code','invalid','field','lastName'); end if;
  if not public.contacts_manual_access_b2(p_user,p_workspace,p_location,p_scope) then
    return jsonb_build_object('code','unavailable');
  end if;

  select * into existing from public.contacts_manual_receipts_b2
    where workspace_id=p_workspace and scope_id=p_scope and actor_id=p_user and request_id=p_request;
  if found then
    saved:=public.contacts_manual_editor_b2(p_user,p_workspace,p_location,p_scope,existing.contact_id,existing.point_id);
    if saved is null or (p_contact is not null and p_contact<>existing.contact_id)
      or saved->>'email' is distinct from p_email
      or saved->>'firstName' is distinct from coalesce(first_name,'')
      or saved->>'lastName' is distinct from coalesce(last_name,'')
      or (saved->>'revision')::integer is distinct from existing.revision
      or (p_contact is not null and p_revision is distinct from existing.revision-1) then
      return jsonb_build_object('code','conflict');
    end if;
    return jsonb_build_object('code','saved','contact',existing.contact_id,'point',existing.point_id);
  end if;

  if p_contact is not null then
    select c.* into contact from public.crm_contacts c where c.id=p_contact and c.workspace_id=p_workspace
      and c.scope_id=p_scope and c.source='manual'
      and not public.contacts_history_is_projection_1091(c.id)
      and public.contacts_history_manual_visible_1091(c.workspace_id,c.scope_id,c.id) for update;
    if not found then return jsonb_build_object('code','unavailable'); end if;
    select cp.* into current_point from public.crm_contact_points cp where cp.id=p_point and cp.contact_id=contact.id
      and cp.workspace_id=p_workspace and cp.scope_id=p_scope and cp.kind='email' for update;
    if not found or p_revision is distinct from contact.manual_revision then return jsonb_build_object('code','conflict'); end if;
    if p_email<>current_point.value and p_confirm_split is distinct from true then return jsonb_build_object('code','split'); end if;
  elsif p_point is not null or p_revision is not null then
    return jsonb_build_object('code','invalid');
  end if;

  canonical:=coalesce(public.contacts_history_email_1091(p_email),p_email);
  select c.id,cp.id into duplicate_id,duplicate_point from public.crm_contacts c
    join public.crm_contact_points cp on cp.contact_id=c.id and cp.workspace_id=c.workspace_id
      and cp.scope_id=c.scope_id and cp.kind='email'
    where c.workspace_id=p_workspace and c.scope_id=p_scope and c.source='manual'
      and c.id is distinct from p_contact and not public.contacts_history_is_projection_1091(c.id)
      and public.contacts_history_manual_visible_1091(c.workspace_id,c.scope_id,c.id)
      and coalesce(public.contacts_history_email_1091(cp.value),cp.value)=canonical
    order by c.created_at,c.id,cp.id limit 1;
  if found then
    return jsonb_build_object('code','duplicate','field','email','contact',duplicate_id,'point',duplicate_point);
  end if;

  if p_contact is null then
    insert into public.crm_contacts(workspace_id,scope_id,source,manual_first_name,manual_last_name,manual_revision)
      values(p_workspace,p_scope,'manual',first_name,last_name,1) returning * into contact;
  else
    update public.crm_contacts set manual_first_name=first_name,manual_last_name=last_name,
      manual_revision=manual_revision+1 where id=contact.id returning * into contact;
  end if;
  if current_point.id is null or current_point.value<>p_email then
    if current_point.id is not null then
      update public.crm_contact_points set kind='retired_email' where id=current_point.id;
    end if;
    insert into public.crm_contact_points(workspace_id,scope_id,contact_id,kind,value)
      values(p_workspace,p_scope,contact.id,'email',p_email) returning id into new_point;
  else
    new_point:=current_point.id;
  end if;
  insert into public.contacts_manual_receipts_b2 values
    (p_workspace,p_scope,p_user,p_request,contact.id,new_point,contact.manual_revision);
  return jsonb_build_object('code','saved','contact',contact.id,'point',new_point);
end;
$$;

revoke all on function public.contacts_manual_editor_b2(text,text,text,uuid,uuid,uuid) from public,anon,authenticated,service_role;
revoke all on function public.contacts_manual_save_b2(text,text,text,uuid,uuid,uuid,uuid,integer,text,text,text,boolean) from public,anon,authenticated,service_role;
grant execute on function public.contacts_manual_editor_b2(text,text,text,uuid,uuid,uuid) to service_role;
grant execute on function public.contacts_manual_save_b2(text,text,text,uuid,uuid,uuid,uuid,integer,text,text,text,boolean) to service_role;

-- Group display uses the latest named CRM source first. A group is still
-- a set of independent sources. The consistency fence includes the manual
-- name, so a queued or missed update cannot expose an obsolete projection.
create or replace function public.contacts_projection_refresh_lead_group_1091(p_workspace text,p_location text,p_group text)
returns void language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  delete from public.contacts_projection_groups_1091 where workspace_id=p_workspace and location_id=p_location and group_key=p_group;
  with visible as materialized (
    select 'legacy:'||s.source_id as source_id,s.source_at,s.first_name,s.email,l.campaign_id,l.prize_id
    from public.contacts_projection_sources_1091 s
    join public.leads l on l.id::text=s.source_id and l.campaign_id::text=s.source_parent_id
    join public.campaigns c on c.id=l.campaign_id and c.merchant_id=p_location
    where s.workspace_id=p_workspace and s.location_id=p_location and s.group_key=p_group and s.source_kind='lead'
      and public.contacts_history_lead_visible_1091(p_workspace,l.id::text) is true
      and not exists(select 1 from public.archived_leads a where a.id=l.id)
    union all
    select 'crm:'||s.source_id as source_id,s.source_at,s.first_name,s.email,null::text as campaign_id,null::text as prize_id
    from public.contacts_projection_sources_1091 s
    where s.workspace_id=p_workspace and s.location_id=p_location and s.group_key=p_group and s.source_kind='crm'
      and s.source_parent_id is not null

  ), play_keys as materialized (
    select campaign_id,'lead:'||substr(source_id,8) as participation_id from visible
    union
    select v.campaign_id,'session:'||(e.metadata->>'sessionId')
    from visible v join public.campaign_events e on e.campaign_id=v.campaign_id and e.lead_id=substr(v.source_id,8)
    where e.event_type in ('lead_created','game_played') and nullif(e.metadata->>'sessionId','') is not null
  ), plays as materialized (
    select distinct cp.campaign_id,cp.participation_id,cp.created_at from play_keys k
    join public.campaign_participations cp using(campaign_id,participation_id)
  )
  insert into public.contacts_projection_groups_1091(workspace_id,location_id,group_key,email,first_name,
      first_source_at,last_source_at,source_count,participation_count,prize_count,representative_id,first_participation_at,last_participation_at)
    select p_workspace,p_location,p_group,
      (array_agg(email order by source_at desc,source_id desc))[1],
      (array_agg(btrim(first_name) order by (source_id like 'crm:%') desc,source_at desc,source_id desc) filter(where length(btrim(coalesce(first_name,'')))>0))[1],
      min(source_at),max(source_at),count(*),(select count(*) from plays),count(*) filter(where prize_id is not null),
      (array_agg(source_id order by source_at desc,source_id desc))[1],
      (select min(created_at) from plays),(select max(created_at) from plays)
    from visible having count(*)>0;
end $$;

create or replace function public.contacts_projection_ingest_manual_1091()
returns text language plpgsql security definer set search_path=pg_catalog,public as $$
declare item public.contacts_projection_crm_pending_1091%rowtype; changed jsonb; facts jsonb; entry record;
begin
  if public.contacts_history_erasure_unverified_1091() then return 'blocked'; end if;
  select * into item from public.contacts_projection_crm_pending_1091 order by priority,queued_at,contact_id for update skip locked limit 1;
  if not found then return 'idle'; end if;
  perform pg_advisory_xact_lock(hashtextextended('contacts-crm:'||item.contact_id::text,0));
  -- Use one copy of the authoritative rows for both group locking and writes.
  -- If an assignment changes concurrently, the reader fences the old copy
  -- until it is reconciled. A different group must never slip past the locks.
  select coalesce(jsonb_agg(to_jsonb(f)||jsonb_build_object('display_name',nullif(concat_ws(' ',c.manual_first_name,c.manual_last_name),''))),'[]'::jsonb) into facts
    from public.contacts_projection_manual_facts_1091(null,item.contact_id) f
    join public.crm_contacts c on c.id=f.contact_id and c.scope_id=f.scope_id and c.workspace_id=f.workspace_id;
  with affected as (
    select s.workspace_id,s.location_id,s.group_key from public.contacts_projection_sources_1091 s
      where s.source_kind='crm' and s.source_parent_id=item.contact_id::text
    union
    select f.workspace_id,f.location_id,f.group_key
      from jsonb_to_recordset(facts) as f(workspace_id text,location_id text,group_key text)
  ) select coalesce(jsonb_agg(to_jsonb(affected)),'[]'::jsonb) into changed from affected;
  for entry in select distinct x.workspace_id,x.location_id,x.group_key from jsonb_to_recordset(changed) as x(workspace_id text,location_id text,group_key text)
    order by x.workspace_id,x.location_id,x.group_key loop
    perform pg_advisory_xact_lock(hashtextextended(jsonb_build_array('contacts-group',entry.workspace_id,entry.location_id,entry.group_key)::text,0));
  end loop;
  delete from public.contacts_projection_sources_1091 where source_kind='crm' and source_parent_id=item.contact_id::text;
  insert into public.contacts_projection_sources_1091(workspace_id,location_id,source_kind,source_id,group_key,source_revision,source_at,first_name,email,source_parent_id)
    select f.workspace_id,f.location_id,'crm',f.source_id,f.group_key,item.revision,f.source_at,f.display_name,f.email,f.contact_id::text
    from jsonb_to_recordset(facts) as f(workspace_id text,location_id text,source_id text,
      group_key text,source_at timestamptz,email text,contact_id uuid,display_name text);
  for entry in select distinct x.workspace_id,x.location_id,x.group_key from jsonb_to_recordset(changed) as x(workspace_id text,location_id text,group_key text)
    order by x.workspace_id,x.location_id,x.group_key loop
    perform public.contacts_projection_refresh_lead_group_1091(entry.workspace_id,entry.location_id,entry.group_key);
  end loop;
  delete from public.contacts_projection_crm_pending_1091 where contact_id=item.contact_id and revision=item.revision;
  return 'processed';
end $$;

create or replace function public.contacts_projection_b1_list_1091(
  p_user text,p_workspace text,p_location text,p_query text,p_page integer,p_limit integer,
  p_source text,p_marketing text,p_sort text
) returns jsonb language sql volatile security definer set search_path=pg_catalog,public as $$
with permitted as materialized (
  select m.id from public.merchant_workspace_memberships m
  join public.merchants l on l.id=p_location and l.workspace_id=m.workspace_id and l.location_status='active'
  join public.merchant_membership_locations ml on ml.membership_id=m.id and ml.merchant_id=l.id
  where m.merchant_user_id=p_user and m.workspace_id=p_workspace and m.status='active' and m.role in ('owner','admin','manager')
    and p_page between 1 and 99999 and (p_limit between 1 and 100 or (p_limit between 101 and 1001 and m.role in ('owner','admin'))) and length(coalesce(p_query,''))<=100
    and p_source in ('all','game','manual') and p_marketing in ('all','unknown','not_allowed','opposed','allowed','unreachable')
    and p_sort in ('recent','first','participations','gains','name')
  for share of m,l,ml
), current_scope as materialized (
  select sc.id from public.customer_scopes sc
  join public.customer_scope_locations sl on sl.workspace_id=sc.workspace_id and sl.scope_id=sc.id
  cross join permitted
  where sc.workspace_id=p_workspace and sc.status='active' and sl.location_id=p_location
    and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now())
    and (select count(*) from public.customer_scope_locations s where s.workspace_id=p_workspace and s.location_id=p_location
      and s.valid_from<=now() and (s.valid_until is null or s.valid_until>now()))=1
  for update of sc for share of sl
), history_sites as materialized (
  select sl.location_id from public.customer_scope_locations sl join current_scope sc on sc.id=sl.scope_id
  where sl.workspace_id=p_workspace for share of sl
), allowed_scope as materialized (
  select sc.id from current_scope sc cross join permitted p
  where not exists(select 1 from history_sites h where not exists(
    select 1 from public.merchant_membership_locations ml where ml.membership_id=p.id and ml.merchant_id=h.location_id for share))
), manual_expected as materialized (
  select f.*, nullif(concat_ws(' ',c.manual_first_name,c.manual_last_name),'') as display_name
  from allowed_scope a join public.contacts_projection_manual_facts_1091(p_location) f on f.scope_id=a.id
  join public.crm_contacts c on c.id=f.contact_id and c.scope_id=f.scope_id and c.workspace_id=f.workspace_id
  where f.workspace_id=p_workspace
), manual_difference as (
  (select source_id,contact_id::text,source_at,email,group_key,display_name from manual_expected
  except select source_id,source_parent_id,source_at,email,group_key,first_name from public.contacts_projection_sources_1091
    where workspace_id=p_workspace and location_id=p_location and source_kind='crm')
  union all
  (select source_id,source_parent_id,source_at,email,group_key,first_name from public.contacts_projection_sources_1091
    where workspace_id=p_workspace and location_id=p_location and source_kind='crm'
  except select source_id,contact_id::text,source_at,email,group_key,display_name from manual_expected)
), ready as materialized (
  select case when exists(select 1 from allowed_scope)
    and public.contacts_projection_readiness_1091(p_workspace,p_location) is true
    and public.contacts_projection_bootstrap_complete_1091(p_workspace,p_location) is true
    and exists(select 1 from public.contacts_projection_bootstrap_1091 b
      where b.workspace_id=p_workspace and b.location_id=p_location and b.manual_complete)
    and not public.contacts_history_erasure_unverified_1091()
    and coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false)
    and not exists(select 1 from public.contacts_projection_pending_1091)
    and not exists(select 1 from public.contacts_projection_crm_pending_1091)
  then not exists(select 1 from manual_difference)
    and not exists(select 1 from public.crm_contacts c join allowed_scope a on a.id=c.scope_id
      where c.workspace_id=p_workspace and c.source is distinct from 'manual' and c.source is distinct from 'loyalty'
        and not public.contacts_history_is_projection_1091(c.id))
    and public.contacts_projection_leads_current_1091(p_workspace,p_location) else false end as ok
), manual_preferences as materialized (
  select f.group_key,
    bool_or(exists(select 1 from public.crm_consent_events e where e.workspace_id=p_workspace and e.scope_id=f.scope_id
      and e.contact_id=f.contact_id and e.purpose='marketing_email' and e.action='opposed')) as opposed,
    bool_or(exists(select 1 from public.crm_consent_preferences pref where pref.workspace_id=p_workspace and pref.scope_id=f.scope_id
      and pref.contact_id=f.contact_id and pref.contact_point_id=f.point_id and pref.purpose='marketing_email'
      and pref.latest_action in ('refused','withdrawn'))) as not_allowed,
    count(*) as manual_count,
    max((select max(e.occurred_at) from public.crm_consent_events e where e.workspace_id=p_workspace and e.scope_id=f.scope_id
      and e.contact_id=f.contact_id and e.contact_point_id=f.point_id)) as consent_at
  from manual_expected f cross join ready where ready.ok group by f.group_key
), search_hits as materialized (
  -- Search stored source names and addresses once. A join by group key then
  -- keeps the result identical for groups with an older name or address.
  select distinct s.group_key
  from public.contacts_projection_sources_1091 s cross join ready
  where ready.ok and coalesce(p_query,'')<>'' and s.workspace_id=p_workspace and s.location_id=p_location
    and (position(lower(p_query) in lower(coalesce(s.first_name,'')))>0
      or position(lower(p_query) in lower(coalesce(s.email,'')))>0)
), groups as (
  select g.*,coalesce(p.manual_count,0) as manual_count,
    case when p.opposed then 'opposed' when p.not_allowed then 'not_allowed' else 'unknown' end as marketing,
    greatest(g.last_source_at,p.consent_at) as last_at
  from public.contacts_projection_groups_1091 g cross join ready
  left join manual_preferences p on p.group_key=g.group_key
  where ready.ok and g.workspace_id=p_workspace and g.location_id=p_location
    and (p_source='all' or (p_source='manual' and p.manual_count>0)
      or (p_source='game' and g.source_count>coalesce(p.manual_count,0)))
    and (coalesce(p_query,'')='' or g.group_key in (select group_key from search_hits))
), filtered as materialized (
  select * from groups where p_marketing='all' or marketing=p_marketing
), page_rows as (
  select *,row_number() over(order by
    case when p_sort='name' then lower(coalesce(first_name,email,'')) end,
    case when p_sort='first' then first_participation_at end asc nulls last,
    case when p_sort='participations' then participation_count end desc,
    case when p_sort='gains' then prize_count end desc,
    greatest(last_at,last_participation_at) desc, representative_id desc, group_key desc) as sort_rank
  from filtered order by sort_rank limit p_limit offset (p_page-1)*p_limit
)
select jsonb_build_object('ready',(select ok from ready),'authorized',exists(select 1 from permitted),
  'crmIncomplete',not (select ok from ready),'historicalIncomplete',not (select ok from ready),
  'loyaltyIncomplete',exists(select 1 from public.crm_contacts c join allowed_scope a on a.id=c.scope_id
    cross join ready where ready.ok and c.workspace_id=p_workspace and c.source='loyalty'),
  'total',(select count(*) from filtered),'uniqueAddresses',(select count(*) from filtered where group_key like 'email:%'),
  'sources',coalesce((select sum(source_count) from filtered),0),'participations',coalesce((select sum(participation_count) from filtered),0),
  'historyTotal',0,'history','[]'::jsonb,
  'rows',coalesce((select jsonb_agg(jsonb_build_object(
    'id',representative_id,'email',email,'firstName',first_name,'sources',source_count,
    'sourceTypes',case when manual_count=0 then jsonb_build_array('game')
      when manual_count=source_count then jsonb_build_array('manual') else jsonb_build_array('game','manual') end,
    'marketing',marketing,'prizeSources',prize_count,'participations',participation_count,
    'firstParticipationAt',first_participation_at,'lastParticipationAt',last_participation_at,
    'firstSourceAt',first_source_at,'lastSourceAt',last_at) order by sort_rank) from page_rows),'[]'::jsonb));
$$;

create or replace function public.contacts_history_list_1091(
  p_user text, p_workspace text, p_location text, p_query text, p_page integer, p_limit integer,
  p_crm_verified boolean, p_anchor text, p_source text, p_marketing text, p_sort text
) returns jsonb language sql volatile security definer set search_path = pg_catalog, public as $$
with permitted as materialized (
  select m.id as membership_id, m.role
  from public.merchant_workspace_memberships m
  join public.merchants l on l.id = p_location and l.workspace_id = m.workspace_id and l.location_status = 'active'
  join public.merchant_membership_locations ml on ml.membership_id = m.id and ml.merchant_id = l.id
  where m.merchant_user_id = p_user and m.workspace_id = p_workspace and m.status = 'active'
    and m.role in ('owner', 'admin', 'manager', 'cashier', 'analyst')
    and p_page between 1 and 99999 and p_limit between 1 and 1001
    and length(coalesce(p_query, '')) <= 100 and length(coalesce(p_anchor, '')) <= 200
    and p_source in ('all','game','loyalty','import','manual')
    and p_marketing in ('all','unknown','not_allowed','opposed','allowed','unreachable')
    and p_sort in ('recent','first','participations','gains','name')
  for share of m, l, ml
), crm_scope as materialized (
  select s.id as scope_id
  from permitted p
  join public.customer_scope_locations sl on sl.workspace_id=p_workspace and sl.location_id=p_location
    and sl.valid_from <= now() and (sl.valid_until is null or sl.valid_until > now())
  join public.customer_scopes s on s.workspace_id=p_workspace and s.id=sl.scope_id and s.status='active'
  where p_crm_verified is true and p.role in ('owner','admin','manager')
    and (select count(*) from public.customer_scope_locations candidate
      where candidate.workspace_id=p_workspace and candidate.location_id=p_location
        and candidate.valid_from<=now() and (candidate.valid_until is null or candidate.valid_until>now())) = 1
  for update of s for share of sl
), scope_locations as materialized (
  select historical.scope_id, historical.location_id
  from public.customer_scope_locations historical
  join crm_scope s on s.scope_id=historical.scope_id
  where historical.workspace_id=p_workspace
  for share of historical
), crm_allowed as materialized (
  select s.scope_id
  from crm_scope s cross join permitted p
  where not exists (
    select 1 from scope_locations historical
    where historical.scope_id=s.scope_id and not exists (
      select 1 from public.merchant_membership_locations ml
      where ml.membership_id=p.membership_id and ml.merchant_id=historical.location_id for share
    )
  )
), facts as materialized (
  select 'legacy:' || l.id as id, l.first_name, l.email, l.created_at, l.prize_id,
    'game'::text as source, public.contacts_history_email_1091(l.email) as canonical,
    l.id as legacy_id, l.campaign_id, c.title as campaign_title, l.contact_pending, l.status,
    coalesce(l.prize_label_snapshot, prize.label) as prize_label_snapshot, l.redeemed_at, l.marketing_consent, l.consent_timestamp,
    null::uuid as crm_contact_id, null::uuid as crm_point_id, null::uuid as crm_scope_id,
    'unknown'::text as marketing_state, l.created_at as activity_at
  from public.leads l
  join public.campaigns c on c.id = l.campaign_id and c.merchant_id = p_location
  left join public.prizes prize on prize.id=l.prize_id and prize.campaign_id=c.id
  cross join permitted
  where not public.contacts_history_erasure_unverified_1091()
    and public.contacts_history_lead_visible_1091(p_workspace,l.id::text) is true
    and not exists (select 1 from public.archived_leads a where a.id = l.id)
  union all
  select 'crm:' || c.id::text || ':' || coalesce(cp.id::text, 'none'), nullif(concat_ws(' ',c.manual_first_name,c.manual_last_name),''), cp.value,
    c.created_at, null::text, coalesce(c.source, 'unknown'), public.contacts_history_email_1091(cp.value),
    null::text, null::text, null::text, null::boolean, null::text,
    null::text, null::timestamptz, null::boolean, null::timestamptz,
    c.id, cp.id, c.scope_id,
    case when exists(select 1 from public.crm_consent_events e where e.workspace_id=c.workspace_id
      and e.scope_id=c.scope_id and e.contact_id=c.id and e.purpose='marketing_email' and e.action='opposed') then 'opposed'
    when exists(select 1 from public.crm_consent_preferences pref where pref.workspace_id=c.workspace_id
      and pref.scope_id=c.scope_id and pref.contact_id=c.id and pref.contact_point_id=cp.id
      and pref.purpose='marketing_email' and pref.latest_action in ('refused','withdrawn')) then 'not_allowed'
    else 'unknown' end,
    greatest(c.created_at,coalesce((select max(e.occurred_at) from public.crm_consent_events e
      where e.workspace_id=c.workspace_id and e.scope_id=c.scope_id and e.contact_id=c.id
        and e.contact_point_id=cp.id),c.created_at))
  from public.crm_contacts c
  join crm_allowed s on s.scope_id=c.scope_id
  left join public.crm_contact_points cp on cp.workspace_id=c.workspace_id and cp.scope_id=c.scope_id
    and cp.contact_id=c.id and cp.kind='email'
  -- CRM origin alone does not establish a right to expose a loyalty source.
  -- Exclude it before grouping, search, counts, detail and export until a
  -- per-card link and authorization are available in the same snapshot.
  where c.workspace_id=p_workspace and c.source is distinct from 'loyalty'
    and (c.source is distinct from 'manual' or public.contacts_history_manual_visible_1091(c.workspace_id,c.scope_id,c.id))
    and not public.contacts_history_is_projection_1091(c.id)
), keyed as materialized (
  select *, (case when canonical is null then 'source:' || id else 'email:' || canonical end) collate "C" as grouping_key
  from facts
), anchor_group as materialized (
  -- The anchor is resolved only among already authorized, undeleted facts.
  select grouping_key from keyed where p_anchor is not null and id=p_anchor
), scoped_keyed as materialized (
  select * from keyed k
  where p_anchor is null or exists(select 1 from anchor_group a where a.grouping_key=k.grouping_key)
), authorized_plays as materialized (
  select cp.campaign_id, cp.participation_id, cp.created_at
  from public.campaign_participations cp
  join public.campaigns c on c.id=cp.campaign_id and c.merchant_id=p_location
  cross join permitted
), lead_play_keys as materialized (
  select grouping_key, campaign_id, 'lead:' || legacy_id as participation_id
  from scoped_keyed where legacy_id is not null
), session_play_keys as materialized (
  -- Resolve source/session links first. Otherwise a planner can join every
  -- contact to every play in the campaign before testing the event evidence.
  select k.grouping_key, k.campaign_id, 'session:' || (e.metadata->>'sessionId') as participation_id
  from public.campaign_events e
  join scoped_keyed k on k.campaign_id=e.campaign_id and k.legacy_id=e.lead_id
  where k.legacy_id is not null and e.event_type in ('lead_created','game_played')
    and nullif(e.metadata->>'sessionId','') is not null
), linked_participations as materialized (
  -- Only existing lead/session evidence links a play to a contact. The
  -- canonical view de-duplicates plays and excludes unfinished forms.
  select k.grouping_key, cp.campaign_id, cp.participation_id, cp.created_at
  from lead_play_keys k join authorized_plays cp using (campaign_id, participation_id)
  union
  select k.grouping_key, cp.campaign_id, cp.participation_id, cp.created_at
  from session_play_keys k join authorized_plays cp using (campaign_id, participation_id)
), participation_stats as materialized (
  select grouping_key, count(*) as participations, min(created_at) as first_participation,
    max(created_at) as last_participation
  from linked_participations group by grouping_key
), grouped as materialized (
  select grouping_key,
    (array_agg(id order by created_at desc, id desc))[1] as representative_id,
    (array_agg(email order by created_at desc, id desc))[1] as email,
    (array_agg(btrim(first_name) order by (crm_contact_id is not null) desc, created_at desc, id desc) filter (where length(btrim(coalesce(first_name, ''))) > 0))[1] as first_name,
    count(*) as source_count,
    count(*) filter (where prize_id is not null) as prize_sources,
    array_agg(distinct source order by source) as sources,
    case when bool_or(marketing_state='opposed') then 'opposed'
      when bool_or(marketing_state='not_allowed') then 'not_allowed' else 'unknown' end as marketing,
    min(created_at) as first_at, max(activity_at) as last_at,
    min(created_at) filter(where crm_contact_id is not null) as crm_created_at,
    bool_or(coalesce(p_query, '') = '' or position(lower(p_query) in lower(coalesce(first_name, ''))) > 0
      or position(lower(p_query) in lower(coalesce(email, ''))) > 0) as matches
  from scoped_keyed group by grouping_key
), filtered as materialized (
  select g.*, coalesce(p.participations,0) as participations, p.first_participation, p.last_participation,
    greatest(g.last_at, coalesce(p.last_participation,g.last_at)) as last_activity
  from grouped g left join participation_stats p on p.grouping_key=g.grouping_key
  where g.matches and (p_source='all' or p_source=any(g.sources))
    and (p_marketing='all' or p_marketing=g.marketing)
),
page_rows as (
  select *, row_number() over (order by
    case when p_sort='name' then lower(coalesce(first_name,email,'')) end asc,
    case when p_sort='first' then first_participation end asc nulls last,
    case when p_sort='participations' then participations end desc,
    case when p_sort='gains' then prize_sources end desc,
    last_activity desc, representative_id desc) as sort_rank
  from filtered order by sort_rank
  limit p_limit offset case when p_anchor is null then (p_page - 1) * p_limit else 0 end
), selected_group as materialized (
  select grouping_key from keyed where p_anchor is not null and id=p_anchor
), history_items as materialized (
  select k.id, k.source, k.first_name, k.email, k.created_at, k.campaign_title, k.contact_pending, k.status,
    k.prize_label_snapshot, k.redeemed_at, k.marketing_consent, k.consent_timestamp,
    case when k.legacy_id is not null then 'legacy' else 'crm' end as kind,
    null::text as purpose, null::text as consent_action, null::text as notice_version,
    null::text as consent_source, null::timestamptz as recorded_at
  from scoped_keyed k join selected_group selected on selected.grouping_key=k.grouping_key
  union all
  select 'consent:' || e.id::text, 'consent'::text, null::text, null::text, e.occurred_at,
    null::text, null::boolean, null::text, null::text, null::timestamptz, null::boolean, null::timestamptz,
    'consent'::text, e.purpose, e.action, e.notice_version, e.source, e.recorded_at
  from public.crm_consent_events e
  join scoped_keyed k on k.crm_contact_id=e.contact_id and k.crm_point_id=e.contact_point_id
    and k.crm_scope_id=e.scope_id
  join selected_group selected on selected.grouping_key=k.grouping_key
  where e.workspace_id=p_workspace
  union all
  -- Only a recorded send time is evidence of an outgoing reward email. The
  -- recipient, provider identifier, subject and webhook payload stay private.
  select 'reward-email:' || d.id::text, 'email'::text, null::text, null::text, d.sent_at,
    k.campaign_title, null::boolean, 'sent'::text, null::text, null::timestamptz, null::boolean, null::timestamptz,
    'email'::text, null::text, null::text, null::text, null::text, null::timestamptz
  from scoped_keyed k join selected_group selected on selected.grouping_key=k.grouping_key
  join public.reward_email_deliveries d on d.lead_id=k.legacy_id and d.campaign_id=k.campaign_id
  where k.legacy_id is not null and d.sent_at is not null
), history_rows as (
  select * from history_items order by created_at desc, id desc limit p_limit offset (p_page - 1) * p_limit
)
select jsonb_build_object(
  'authorized', exists(select 1 from permitted),
  'historicalIncomplete', exists(select 1 from permitted) and public.contacts_history_erasure_unverified_1091(),
  'crmIncomplete', exists(select 1 from permitted)
    and exists(select 1 from public.customer_scope_locations candidate where candidate.workspace_id=p_workspace
      and candidate.location_id=p_location and candidate.valid_from<=now() and (candidate.valid_until is null or candidate.valid_until>now()))
    and not exists(select 1 from crm_allowed),
  'loyaltyIncomplete', exists(select 1 from public.crm_contacts c join crm_allowed a on a.scope_id=c.scope_id
    where c.workspace_id=p_workspace and c.source='loyalty'),
  'total', (select count(*) from filtered),
  'uniqueAddresses', (select count(*) from filtered where grouping_key like 'email:%'),
  'sources', coalesce((select sum(source_count) from filtered), 0),
  'participations', coalesce((select sum(participations) from filtered), 0),
  'rows', coalesce((select jsonb_agg(jsonb_build_object(
    'id', representative_id, 'email', email, 'firstName', first_name,
    'sources', source_count, 'sourceTypes', sources, 'marketing', marketing, 'prizeSources', prize_sources,
    'participations', participations, 'firstParticipationAt', first_participation,
    'lastParticipationAt', last_participation, 'firstSourceAt', first_at, 'lastSourceAt', last_at, 'crmCreatedAt', crm_created_at
  ) order by sort_rank) from page_rows), '[]'::jsonb),
  'historyTotal', (select count(*) from history_items),
  'history', coalesce((select jsonb_agg(jsonb_build_object(
    'id', id, 'kind', kind, 'source', source, 'firstName', first_name, 'email', email, 'createdAt', created_at,
    'campaignTitle', campaign_title, 'contactPending', contact_pending, 'status', status,
    'prizeLabel', prize_label_snapshot, 'redeemedAt', redeemed_at,
    'historicalMarketingChoice', marketing_consent, 'historicalChoiceAt', consent_timestamp,
    'purpose', purpose, 'consentAction', consent_action, 'noticeVersion', notice_version,
    'consentSource', consent_source, 'recordedAt', recorded_at
  ) order by created_at desc, id desc) from history_rows), '[]'::jsonb)
);
$$;


-- supabase/migrations/20261230111000_contacts_loyalty_reader_b2.sql
-- SHA-256 LF dfff79a949f3a5300f7da9a5e313c942f0ae60651ce899521bb4116628865d71
set local search_path=pg_catalog,public;

-- Called only after the current scope has been resolved. Both existing
-- checks take the locks needed to serialize revocations with the read.
create function public.contacts_loyalty_access_b2(p_user text,p_workspace text,p_location text,p_scope uuid)
returns boolean language sql volatile set search_path=pg_catalog,public as $$
  select case when p_scope is not null
    and public.loyalty_checkout_access_1062(p_user,p_workspace,p_location,p_scope) is true
  then public.loyalty_pilot_site_allowed_1066(p_workspace,p_scope,p_location,false) is true
    and exists(select 1 from public.merchant_workspace_memberships m
      where m.merchant_user_id=p_user and m.workspace_id=p_workspace and m.status='active'
        and m.role in ('owner','admin','manager') for share)
    and (select count(*)=1 from public.customer_scope_locations sl
      where sl.workspace_id=p_workspace and sl.location_id=p_location and sl.valid_from<=clock_timestamp()
        and (sl.valid_until is null or sl.valid_until>clock_timestamp()))
  else false end
$$;

-- The canonical explicit link is persisted by the verified issuance flow.
-- Absence of a CRM origin is normal for cards issued by the older flow.
-- Only manual contacts can use a CRM group, via the exact contact id.
create function public.contacts_loyalty_facts_b2(p_workspace text,p_location text,p_scope uuid,p_contact uuid default null)
returns table(contact_id uuid,email text,created_at timestamptz,card_only boolean,card_created_at timestamptz)
language sql stable set search_path=pg_catalog,public as $$
  select c.id,i.email,c.created_at,c.source is distinct from 'manual',i.created_at
  from public.loyalty_identity_contacts_1058 l
  join public.loyalty_identities i on i.workspace_id=l.workspace_id and i.scope_id=l.scope_id and i.id=l.identity_id
  join public.crm_contacts c on c.workspace_id=l.workspace_id and c.scope_id=l.scope_id and c.id=l.contact_id
  where l.workspace_id=p_workspace and l.scope_id=p_scope and (p_contact is null or l.contact_id=p_contact)
    and (c.source is null or c.source in ('manual','loyalty'))
    and not public.contacts_history_is_projection_1091(c.id)
    and not exists(select 1 from public.loyalty_identity_restrictions_1066 r
      where r.workspace_id=l.workspace_id and r.scope_id=l.scope_id and r.identity_id=l.identity_id)
    and exists(select 1 from public.loyalty_program_sites_1051 ps
      join public.loyalty_programs_1051 p on p.workspace_id=ps.workspace_id and p.scope_id=ps.scope_id and p.id=ps.program_id
      where ps.workspace_id=p_workspace and ps.scope_id=p_scope and ps.location_id=p_location and ps.selected
        and ((ps.active and p.active) or exists(select 1 from public.loyalty_cycles_1051 c
          where c.workspace_id=p.workspace_id and c.scope_id=p.scope_id and c.program_id=p.id and c.contact_id=l.contact_id)))
$$;

create function public.contacts_loyalty_programs_b2(p_workspace text,p_location text,p_scope uuid,p_contact uuid)
returns jsonb language sql stable set search_path=pg_catalog,public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'active',p.active and ps.active,'threshold',coalesce(c.threshold,p.threshold),
    'stamps',case when c.id is null then 0 else (select count(*) from public.loyalty_stamps_1051 t
      where t.workspace_id=p_workspace and t.scope_id=p_scope and t.program_id=p.id and t.contact_id=p_contact and t.cycle_id=c.id) end,
    'reward',coalesce((coalesce(c.reward_terms,p.reward_terms))->>'reward',''),
    'availableRewards',(select count(*) from public.loyalty_rewards_1051 r
      where r.workspace_id=p_workspace and r.scope_id=p_scope and r.program_id=p.id and r.contact_id=p_contact
        and not exists(select 1 from public.loyalty_reward_redemptions_1062 d
          where d.workspace_id=r.workspace_id and d.scope_id=r.scope_id and d.reward_id=r.id))
  ) order by (p.active and ps.active) desc,p.id),'[]'::jsonb)
  from public.loyalty_programs_1051 p
  join public.loyalty_program_sites_1051 ps on ps.workspace_id=p.workspace_id and ps.scope_id=p.scope_id
    and ps.program_id=p.id and ps.location_id=p_location and ps.selected
  left join public.loyalty_cycles_1051 c on c.workspace_id=p_workspace and c.scope_id=p_scope
    and c.program_id=p.id and c.contact_id=p_contact and c.completed_at is null
  where p.workspace_id=p_workspace and p.scope_id=p_scope and ((p.active and ps.active) or exists(
    select 1 from public.loyalty_cycles_1051 h where h.workspace_id=p_workspace and h.scope_id=p_scope
      and h.program_id=p.id and h.contact_id=p_contact))
$$;

create function public.contacts_loyalty_activity_b2(p_workspace text,p_location text,p_scope uuid,p_contact uuid,p_card_created_at timestamptz)
returns table(id text,kind text,at timestamptz,reward text)
language sql volatile set search_path=pg_catalog,public as $$
with selected_programs as materialized (
  select ps.program_id from public.loyalty_program_sites_1051 ps
  where ps.workspace_id=p_workspace and ps.scope_id=p_scope and ps.location_id=p_location and ps.selected
  for share of ps
)
  select 'loyalty-card:'||p_contact::text as id,'loyalty_card'::text as kind,p_card_created_at as at,null::text as reward
  union all
  select 'loyalty-stamp:'||s.id::text,'loyalty_stamp',s.created_at,null::text
  from public.loyalty_stamps_1051 s join selected_programs p on p.program_id=s.program_id
  where s.workspace_id=p_workspace and s.scope_id=p_scope and s.contact_id=p_contact
  union all
  select 'loyalty-reward:'||r.id::text,'loyalty_reward',r.awarded_at,r.reward_terms->>'reward'
  from public.loyalty_rewards_1051 r join selected_programs p on p.program_id=r.program_id
  where r.workspace_id=p_workspace and r.scope_id=p_scope and r.contact_id=p_contact
  union all
  select 'loyalty-redemption:'||d.reward_id::text,'loyalty_redemption',d.used_at,r.reward_terms->>'reward'
  from public.loyalty_rewards_1051 r join selected_programs p on p.program_id=r.program_id
  join public.loyalty_reward_redemptions_1062 d on d.workspace_id=r.workspace_id and d.scope_id=r.scope_id and d.reward_id=r.id
  where r.workspace_id=p_workspace and r.scope_id=p_scope and r.contact_id=p_contact
$$;

-- The card is addressed by an opaque server-bound route. Card events always
-- belong to this explicit CRM identity, even if an address is shared.
create function public.contacts_loyalty_card_b2(
  p_user text,p_workspace text,p_location text,p_scope uuid,p_contact uuid,p_page integer,p_limit integer
) returns jsonb language sql volatile security definer set search_path=pg_catalog,public as $$
with permission as materialized (
  select p_scope as id where p_contact is not null and p_page between 1 and 99999 and p_limit between 1 and 100
    and public.contacts_loyalty_access_b2(p_user,p_workspace,p_location,p_scope)
), card as materialized (
  select f.* from permission p
  cross join lateral public.contacts_loyalty_facts_b2(p_workspace,p_location,p.id,p_contact) f
), activity as materialized (
  select a.* from card c cross join lateral public.contacts_loyalty_activity_b2(
    p_workspace,p_location,p_scope,c.contact_id,c.card_created_at) a
), event_page as (
  select * from activity order by at desc,id desc limit p_limit offset (p_page-1)*p_limit
)
select jsonb_build_object('email',card.email,'createdAt',card.created_at,'cardOnly',card.card_only,
  'programs',public.contacts_loyalty_programs_b2(p_workspace,p_location,p_scope,card.contact_id),
  'historyTotal',(select count(*) from activity),'lastAt',(select max(at) from activity),
  'events',coalesce((select jsonb_agg(to_jsonb(e) order by at desc,id desc) from event_page e),'[]'::jsonb))
from card
$$;

revoke all on function public.contacts_loyalty_access_b2(text,text,text,uuid),
  public.contacts_loyalty_facts_b2(text,text,uuid,uuid),
  public.contacts_loyalty_programs_b2(text,text,uuid,uuid),
  public.contacts_loyalty_card_b2(text,text,text,uuid,uuid,integer,integer),
  public.contacts_loyalty_activity_b2(text,text,uuid,uuid,timestamptz)
from public,anon,authenticated,service_role;
grant execute on function public.contacts_loyalty_card_b2(text,text,text,uuid,uuid,integer,integer) to service_role;

create function public.contacts_projection_b2_list_1091(
  p_user text,p_workspace text,p_location text,p_query text,p_page integer,p_limit integer,
  p_source text,p_marketing text,p_sort text,p_loyalty_scope uuid
) returns jsonb language sql volatile security definer set search_path=pg_catalog,public as $$
with permitted as materialized (
  select m.id from public.merchant_workspace_memberships m
  join public.merchants l on l.id=p_location and l.workspace_id=m.workspace_id and l.location_status='active'
  join public.merchant_membership_locations ml on ml.membership_id=m.id and ml.merchant_id=l.id
  where m.merchant_user_id=p_user and m.workspace_id=p_workspace and m.status='active' and m.role in ('owner','admin','manager')
    and p_page between 1 and 99999 and (p_limit between 1 and 100 or (p_limit between 101 and 1001 and m.role in ('owner','admin'))) and length(coalesce(p_query,''))<=100
    and p_source in ('all','game','manual','loyalty') and p_marketing in ('all','unknown','not_allowed','opposed','allowed','unreachable')
    and p_sort in ('recent','first','participations','gains','name')
  for share of m,l,ml
), current_scope as materialized (
  select sc.id from public.customer_scopes sc
  join public.customer_scope_locations sl on sl.workspace_id=sc.workspace_id and sl.scope_id=sc.id
  cross join permitted
  where sc.workspace_id=p_workspace and sc.status='active' and sl.location_id=p_location
    and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now())
    and (select count(*) from public.customer_scope_locations s where s.workspace_id=p_workspace and s.location_id=p_location
      and s.valid_from<=now() and (s.valid_until is null or s.valid_until>now()))=1
  for update of sc for share of sl
), history_sites as materialized (
  select sl.location_id from public.customer_scope_locations sl join current_scope sc on sc.id=sl.scope_id
  where sl.workspace_id=p_workspace for share of sl
), allowed_scope as materialized (
  select sc.id from current_scope sc cross join permitted p
  where not exists(select 1 from history_sites h where not exists(
    select 1 from public.merchant_membership_locations ml where ml.membership_id=p.id and ml.merchant_id=h.location_id for share))
), loyalty_scope as materialized (
  select a.id from allowed_scope a where a.id=p_loyalty_scope
    and public.contacts_loyalty_access_b2(p_user,p_workspace,p_location,a.id)
), manual_expected as materialized (
  select f.*, nullif(concat_ws(' ',c.manual_first_name,c.manual_last_name),'') as display_name
  from allowed_scope a join public.contacts_projection_manual_facts_1091(p_location) f on f.scope_id=a.id
  join public.crm_contacts c on c.id=f.contact_id and c.scope_id=f.scope_id and c.workspace_id=f.workspace_id
  where f.workspace_id=p_workspace
), manual_difference as (
  (select source_id,contact_id::text,source_at,email,group_key,display_name from manual_expected
  except select source_id,source_parent_id,source_at,email,group_key,first_name from public.contacts_projection_sources_1091
    where workspace_id=p_workspace and location_id=p_location and source_kind='crm')
  union all
  (select source_id,source_parent_id,source_at,email,group_key,first_name from public.contacts_projection_sources_1091
    where workspace_id=p_workspace and location_id=p_location and source_kind='crm'
  except select source_id,contact_id::text,source_at,email,group_key,display_name from manual_expected)
), ready as materialized (
  select case when exists(select 1 from allowed_scope)
    and public.contacts_projection_readiness_1091(p_workspace,p_location) is true
    and public.contacts_projection_bootstrap_complete_1091(p_workspace,p_location) is true
    and exists(select 1 from public.contacts_projection_bootstrap_1091 b
      where b.workspace_id=p_workspace and b.location_id=p_location and b.manual_complete)
    and not public.contacts_history_erasure_unverified_1091()
    and coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false)
    and not exists(select 1 from public.contacts_projection_pending_1091)
    and not exists(select 1 from public.contacts_projection_crm_pending_1091)
  then not exists(select 1 from manual_difference)
    and not exists(select 1 from public.crm_contacts c join allowed_scope a on a.id=c.scope_id
      where c.workspace_id=p_workspace and c.source is distinct from 'manual' and c.source is distinct from 'loyalty'
        and not public.contacts_history_is_projection_1091(c.id)
        and not (c.source is null and exists(select 1 from public.loyalty_identity_contacts_1058 l
          where l.workspace_id=c.workspace_id and l.scope_id=c.scope_id and l.contact_id=c.id)))
    and public.contacts_projection_leads_current_1091(p_workspace,p_location) else false end as ok
), manual_preferences as materialized (
  select f.group_key,
    bool_or(exists(select 1 from public.crm_consent_events e where e.workspace_id=p_workspace and e.scope_id=f.scope_id
      and e.contact_id=f.contact_id and e.purpose='marketing_email' and e.action='opposed')) as opposed,
    bool_or(exists(select 1 from public.crm_consent_preferences pref where pref.workspace_id=p_workspace and pref.scope_id=f.scope_id
      and pref.contact_id=f.contact_id and pref.contact_point_id=f.point_id and pref.purpose='marketing_email'
      and pref.latest_action in ('refused','withdrawn'))) as not_allowed,
    count(*) as manual_count, min(f.source_at) as crm_created_at, max(f.source_at) as manual_at,
    max((select max(e.occurred_at) from public.crm_consent_events e where e.workspace_id=p_workspace and e.scope_id=f.scope_id
      and e.contact_id=f.contact_id and e.contact_point_id=f.point_id)) as consent_at
  from manual_expected f group by f.group_key
), search_hits as materialized (
  -- Search stored source names and addresses once. A join by group key then
  -- keeps the result identical for groups with an older name or address.
  select distinct s.group_key
  from public.contacts_projection_sources_1091 s cross join ready
  where ready.ok and coalesce(p_query,'')<>'' and s.workspace_id=p_workspace and s.location_id=p_location
    and (position(lower(p_query) in lower(coalesce(s.first_name,'')))>0
      or position(lower(p_query) in lower(coalesce(s.email,'')))>0)

), cards as materialized (
  select s.id as scope_id,f.* from loyalty_scope s
  cross join lateral public.contacts_loyalty_facts_b2(p_workspace,p_location,s.id) f
), card_programs as materialized (
  select ps.workspace_id,ps.scope_id,ps.program_id from public.loyalty_program_sites_1051 ps
  join loyalty_scope s on s.id=ps.scope_id
  where ps.workspace_id=p_workspace and ps.location_id=p_location and ps.selected and exists(select 1 from cards)
  for share of ps
), card_events as (
  select c.contact_id,c.card_created_at as happened_at,'loyalty_card' as kind from cards c
  union all
  select c.contact_id,t.created_at,'loyalty_stamp' from cards c join public.loyalty_stamps_1051 t
    on t.workspace_id=p_workspace and t.scope_id=c.scope_id and t.contact_id=c.contact_id
  join card_programs p on p.workspace_id=t.workspace_id and p.scope_id=t.scope_id and p.program_id=t.program_id
  union all
  select c.contact_id,greatest(r.awarded_at,d.used_at),
    case when d.used_at>=r.awarded_at then 'loyalty_redemption' else 'loyalty_reward' end
  from cards c join public.loyalty_rewards_1051 r
    on r.workspace_id=p_workspace and r.scope_id=c.scope_id and r.contact_id=c.contact_id
  join card_programs p on p.workspace_id=r.workspace_id and p.scope_id=r.scope_id and p.program_id=r.program_id
  left join public.loyalty_reward_redemptions_1062 d on d.workspace_id=r.workspace_id and d.scope_id=r.scope_id and d.reward_id=r.id
), card_activity as materialized (
  select contact_id,max(happened_at) as last_at,
    case max(happened_at)
      when max(happened_at) filter (where kind='loyalty_redemption') then 'loyalty_redemption'
      when max(happened_at) filter (where kind='loyalty_reward') then 'loyalty_reward'
      when max(happened_at) filter (where kind='loyalty_stamp') then 'loyalty_stamp'
      when max(happened_at) filter (where kind='loyalty_card') then 'loyalty_card'
    end as kind
  from card_events group by contact_id
), linked_cards as materialized (
  select f.group_key,array_agg(c.contact_id order by c.contact_id) as related_cards,max(a.last_at) as last_at,
    (array_agg(a.kind order by a.last_at desc nulls last,c.contact_id))[1] as kind
  from manual_expected f join cards c on c.contact_id=f.contact_id and c.scope_id=f.scope_id and not c.card_only
  join card_activity a on a.contact_id=c.contact_id
  group by f.group_key
), groups as (
  select g.group_key,g.first_name,g.email,g.first_source_at,g.source_count,g.participation_count,g.prize_count,
    g.representative_id,g.first_participation_at,g.last_participation_at,
    greatest(g.last_source_at,p.consent_at,l.last_at) as last_at,p.crm_created_at,
    coalesce(p.manual_count,0) as manual_count,
    case when p.opposed then 'opposed' when p.not_allowed then 'not_allowed' else 'unknown' end as marketing,
    l.related_cards,case when g.group_key like 'email:%' then substr(g.group_key,7) end as unique_email,
    case greatest(g.last_source_at,g.last_participation_at,p.consent_at,l.last_at)
      when l.last_at then l.kind
      when p.consent_at then 'consent'
      when g.last_participation_at then 'participation'
      when p.manual_at then 'manual'
    end as last_activity_kind
  from public.contacts_projection_groups_1091 g cross join ready
  left join manual_preferences p on p.group_key=g.group_key
  left join linked_cards l on l.group_key=g.group_key
  where ready.ok and g.workspace_id=p_workspace and g.location_id=p_location
    and (p_source='all' or (p_source='manual' and p.manual_count>0)
      or (p_source='game' and g.source_count>coalesce(p.manual_count,0))
      or (p_source='loyalty' and l.related_cards is not null))
    and (coalesce(p_query,'')='' or g.group_key in (select group_key from search_hits))
  union all
  -- The game segment can lose coverage while CRM and the verified card
  -- ledger remain readable. Build only the authorized CRM groups then.
  select f.group_key,(array_agg(f.display_name order by f.source_at desc,f.source_id desc)
      filter(where f.display_name is not null))[1],
    (array_agg(f.email order by f.source_at desc,f.source_id desc))[1],
    min(f.source_at),count(*),0,0,'crm:'||(array_agg(f.source_id order by f.source_at desc,f.source_id desc))[1],
    null::timestamptz,null::timestamptz,greatest(max(f.source_at),max(p.consent_at),max(l.last_at)),min(f.source_at),
    count(*),case when bool_or(p.opposed) then 'opposed' when bool_or(p.not_allowed) then 'not_allowed' else 'unknown' end,
    l.related_cards,case when f.group_key like 'email:%' then substr(f.group_key,7) end,
    case greatest(max(f.source_at),max(p.consent_at),max(l.last_at))
      when max(l.last_at) then l.kind
      when max(p.consent_at) then 'consent'
      when max(f.source_at) then 'manual'
    end
  from manual_expected f cross join ready
  join manual_preferences p on p.group_key=f.group_key
  left join linked_cards l on l.group_key=f.group_key
  where not ready.ok and (p_source in ('all','manual') or (p_source='loyalty' and l.related_cards is not null))
  group by f.group_key,l.related_cards,l.kind
  having coalesce(p_query,'')='' or bool_or(position(lower(p_query) in lower(coalesce(f.display_name,'')))>0
    or position(lower(p_query) in lower(coalesce(f.email,'')))>0)
  union all
  select 'loyalty:'||c.contact_id::text,null::text,c.email,c.created_at,1,0,0,
    'loyalty:'||c.contact_id::text,null::timestamptz,null::timestamptz,a.last_at,c.created_at,0,'unknown',
    array[c.contact_id],public.contacts_history_email_1091(c.email),a.kind
  from cards c join card_activity a on a.contact_id=c.contact_id where c.card_only and p_source in ('all','loyalty')
    and (coalesce(p_query,'')='' or position(lower(p_query) in lower(c.email))>0)
), filtered as materialized (
  select * from groups where p_marketing='all' or marketing=p_marketing
), indicators as (
  select count(*) as total,count(distinct unique_email) as unique_addresses,
    coalesce(sum(source_count),0) as source_count,coalesce(sum(participation_count),0) as participations
  from filtered
), page_rows as materialized (
  select *,row_number() over(order by
    case when p_sort='name' then lower(coalesce(first_name,email,'')) end,
    case when p_sort='first' then first_participation_at end asc nulls last,
    case when p_sort='participations' then participation_count end desc,
    case when p_sort='gains' then prize_count end desc,
    greatest(last_at,last_participation_at) desc, representative_id desc, group_key desc) as sort_rank
  from filtered order by sort_rank limit p_limit offset (p_page-1)*p_limit
), page_cards as (
  select r.group_key,jsonb_agg(public.contacts_loyalty_programs_b2(p_workspace,p_location,s.id,c.contact_id)
    order by c.contact_id) as programs
  from page_rows r cross join loyalty_scope s
  cross join lateral unnest(r.related_cards) c(contact_id)
  group by r.group_key
)
select jsonb_build_object('ready',(select ok from ready),'partialAvailable',exists(select 1 from loyalty_scope),
  'authorized',exists(select 1 from permitted),
  'crmIncomplete',not (select ok from ready),'historicalIncomplete',not (select ok from ready),
  'loyaltyAvailable',exists(select 1 from loyalty_scope),'loyaltyIncomplete',not exists(select 1 from loyalty_scope),
  'total',i.total,'uniqueAddresses',i.unique_addresses,'sources',i.source_count,'participations',i.participations,
  'historyTotal',0,'history','[]'::jsonb,
  'rows',coalesce((select jsonb_agg(jsonb_build_object(
    'id',r.representative_id,'email',r.email,'firstName',r.first_name,'sources',r.source_count,
    'sourceTypes',to_jsonb(array_remove(array[
      case when r.source_count>r.manual_count and not starts_with(r.group_key,'loyalty:') then 'game' end,
      case when r.manual_count>0 then 'manual' end,
      case when r.related_cards is not null then 'loyalty' end],null)),
    'loyaltyPrograms',c.programs,
    'marketing',r.marketing,'prizeSources',r.prize_count,'participations',r.participation_count,
    'firstParticipationAt',r.first_participation_at,'lastParticipationAt',r.last_participation_at,
    'firstSourceAt',r.first_source_at,'lastSourceAt',r.last_at,'lastActivityKind',r.last_activity_kind,
    'crmCreatedAt',r.crm_created_at) order by r.sort_rank)
    from page_rows r left join page_cards c on c.group_key=r.group_key),'[]'::jsonb))
from indicators i;
$$;
revoke all on function public.contacts_projection_b2_list_1091(text,text,text,text,integer,integer,text,text,text,uuid)
  from public,anon,authenticated,service_role;
grant execute on function public.contacts_projection_b2_list_1091(text,text,text,text,integer,integer,text,text,text,uuid) to service_role;

-- Scope-aware lookups find the handful of source rows for a single contact.
create index contacts_leads_address_b2 on public.leads(campaign_id,public.contacts_history_email_1091(email));
create index contacts_crm_address_b2 on public.crm_contact_points(workspace_id,scope_id,public.contacts_history_email_1091(value))
  where kind='email';

create function public.contacts_history_detail_b2(
  p_user text,p_workspace text,p_location text,p_page integer,p_limit integer,
  p_crm_verified boolean,p_anchor text,p_event text,p_loyalty_scope uuid
) returns jsonb language sql volatile security definer
set search_path=pg_catalog,public set jit=off as $$
with permitted as materialized (
  select m.id as membership_id, m.role
  from public.merchant_workspace_memberships m
  join public.merchants l on l.id = p_location and l.workspace_id = m.workspace_id and l.location_status = 'active'
  join public.merchant_membership_locations ml on ml.membership_id = m.id and ml.merchant_id = l.id
  where m.merchant_user_id = p_user and m.workspace_id = p_workspace and m.status = 'active'
    and m.role in ('owner', 'admin', 'manager', 'cashier', 'analyst')
    and p_page between 1 and 99999 and p_limit between 1 and 100 and length(p_anchor) between 1 and 200
    and p_event in ('all','loyalty','game','email','contact')
  for share of m, l, ml
), crm_scope as materialized (
  select s.id as scope_id
  from permitted p
  join public.customer_scope_locations sl on sl.workspace_id=p_workspace and sl.location_id=p_location
    and sl.valid_from <= now() and (sl.valid_until is null or sl.valid_until > now())
  join public.customer_scopes s on s.workspace_id=p_workspace and s.id=sl.scope_id and s.status='active'
  where p_crm_verified is true and p.role in ('owner','admin','manager')
    and (select count(*) from public.customer_scope_locations candidate
      where candidate.workspace_id=p_workspace and candidate.location_id=p_location
        and candidate.valid_from<=now() and (candidate.valid_until is null or candidate.valid_until>now())) = 1
  for update of s for share of sl
), scope_locations as materialized (
  select historical.scope_id, historical.location_id
  from public.customer_scope_locations historical
  join crm_scope s on s.scope_id=historical.scope_id
  where historical.workspace_id=p_workspace
  for share of historical
), crm_allowed as materialized (
  select s.scope_id
  from crm_scope s cross join permitted p
  where not exists (
    select 1 from scope_locations historical
    where historical.scope_id=s.scope_id and not exists (
      select 1 from public.merchant_membership_locations ml
      where ml.membership_id=p.membership_id and ml.merchant_id=historical.location_id for share
    )
  )
), anchor_hint as materialized (
  select public.contacts_history_email_1091(l.email) as canonical
    from public.leads l join public.campaigns c on c.id=l.campaign_id and c.merchant_id=p_location
    cross join permitted
    where starts_with(p_anchor,'legacy:') and l.id=substring(p_anchor from 8)
      and not public.contacts_history_erasure_unverified_1091()
      and public.contacts_history_lead_visible_1091(p_workspace,l.id::text) is true
      and not exists(select 1 from public.archived_leads a where a.id=l.id)
  union all
  select public.contacts_history_email_1091(cp.value)
    from public.crm_contacts c join crm_allowed a on a.scope_id=c.scope_id
    left join public.crm_contact_points cp on cp.contact_id=c.id and cp.scope_id=c.scope_id and cp.workspace_id=c.workspace_id and cp.kind='email'
    where starts_with(p_anchor,'crm:') and c.workspace_id=p_workspace
      and c.id=case when split_part(p_anchor,':',2)~'^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
        then split_part(p_anchor,':',2)::uuid end
      and coalesce(cp.id::text,'none')=split_part(p_anchor,':',3)
      and c.source is distinct from 'loyalty' and not public.contacts_history_is_projection_1091(c.id)
      and (c.source is distinct from 'manual' or public.contacts_history_manual_visible_1091(c.workspace_id,c.scope_id,c.id))
), facts as materialized (
  select 'legacy:' || l.id as id, l.first_name, l.email, l.created_at, l.prize_id,
    'game'::text as source, public.contacts_history_email_1091(l.email) as canonical,
    l.id as legacy_id, l.campaign_id, c.title as campaign_title, l.contact_pending, l.status,
    coalesce(l.prize_label_snapshot, prize.label) as prize_label_snapshot, l.redeemed_at, l.marketing_consent, l.consent_timestamp,
    null::uuid as crm_contact_id, null::uuid as crm_point_id, null::uuid as crm_scope_id,
    'unknown'::text as marketing_state, l.created_at as activity_at
  from public.leads l
  join public.campaigns c on c.id = l.campaign_id and c.merchant_id = p_location
  left join public.prizes prize on prize.id=l.prize_id and prize.campaign_id=c.id
  cross join permitted
  where not public.contacts_history_erasure_unverified_1091()
    and public.contacts_history_lead_visible_1091(p_workspace,l.id::text) is true
    and not exists (select 1 from public.archived_leads a where a.id = l.id)
    and (l.id=case when starts_with(p_anchor,'legacy:') then substring(p_anchor from 8) end
      or public.contacts_history_email_1091(l.email)=(select h.canonical from anchor_hint h))
  union all
  select 'crm:' || c.id::text || ':' || coalesce(cp.id::text, 'none'), nullif(concat_ws(' ',c.manual_first_name,c.manual_last_name),''), cp.value,
    c.created_at, null::text, coalesce(c.source, 'unknown'), public.contacts_history_email_1091(cp.value),
    null::text, null::text, null::text, null::boolean, null::text,
    null::text, null::timestamptz, null::boolean, null::timestamptz,
    c.id, cp.id, c.scope_id,
    case when exists(select 1 from public.crm_consent_events e where e.workspace_id=c.workspace_id
      and e.scope_id=c.scope_id and e.contact_id=c.id and e.purpose='marketing_email' and e.action='opposed') then 'opposed'
    when exists(select 1 from public.crm_consent_preferences pref where pref.workspace_id=c.workspace_id
      and pref.scope_id=c.scope_id and pref.contact_id=c.id and pref.contact_point_id=cp.id
      and pref.purpose='marketing_email' and pref.latest_action in ('refused','withdrawn')) then 'not_allowed'
    else 'unknown' end,
    greatest(c.created_at,coalesce((select max(e.occurred_at) from public.crm_consent_events e
      where e.workspace_id=c.workspace_id and e.scope_id=c.scope_id and e.contact_id=c.id
        and e.contact_point_id=cp.id),c.created_at))
  from public.crm_contacts c
  join crm_allowed s on s.scope_id=c.scope_id
  left join public.crm_contact_points cp on cp.workspace_id=c.workspace_id and cp.scope_id=c.scope_id
    and cp.contact_id=c.id and cp.kind='email'
  -- CRM origin alone does not establish a right to expose a loyalty source.
  -- Exclude it before grouping, search, counts, detail and export until a
  -- per-card link and authorization are available in the same snapshot.
  where c.workspace_id=p_workspace and c.source is distinct from 'loyalty'
    and (c.source is distinct from 'manual' or public.contacts_history_manual_visible_1091(c.workspace_id,c.scope_id,c.id))
    and not public.contacts_history_is_projection_1091(c.id)
    and ('crm:'||c.id::text||':'||coalesce(cp.id::text,'none')=p_anchor
      or public.contacts_history_email_1091(cp.value)=(select h.canonical from anchor_hint h))
), keyed as materialized (
  select *, (case when canonical is null then 'source:' || id else 'email:' || canonical end) collate "C" as grouping_key
  from facts
), anchor_group as materialized (
  -- The anchor is resolved only among already authorized, undeleted facts.
  select grouping_key from keyed where p_anchor is not null and id=p_anchor
), scoped_keyed as materialized (
  select * from keyed k
  where p_anchor is null or exists(select 1 from anchor_group a where a.grouping_key=k.grouping_key)
),
loyalty_scope as materialized (
  select a.scope_id from crm_allowed a where a.scope_id=p_loyalty_scope
    and public.contacts_loyalty_access_b2(p_user,p_workspace,p_location,a.scope_id)
), linked_cards as materialized (
  select f.* from loyalty_scope s join (
    select distinct crm_contact_id,crm_scope_id from scoped_keyed where source='manual'
  ) m on m.crm_scope_id=s.scope_id
  cross join lateral public.contacts_loyalty_facts_b2(p_workspace,p_location,s.scope_id,m.crm_contact_id) f
  where not f.card_only
), detail_projection as materialized (
  -- The primary key of the projection resolves this group only. Fresh
  -- authorized source rows must agree with it before using cached metrics.
  select g.* from anchor_group a join public.contacts_projection_groups_1091 g
    on g.workspace_id=p_workspace and g.location_id=p_location and g.group_key=a.grouping_key
  where not public.contacts_history_erasure_unverified_1091()
    and public.contacts_projection_readiness_1091(p_workspace,p_location) is true
    and public.contacts_projection_bootstrap_complete_1091(p_workspace,p_location) is true
    and coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false)
    and not exists(select 1 from public.contacts_projection_pending_1091)
    and not exists(select 1 from public.contacts_projection_crm_pending_1091)
    and g.source_count=(select count(*) from scoped_keyed)
    and g.source_count=(select count(*) from public.contacts_projection_sources_1091 s
      where s.workspace_id=p_workspace and s.location_id=p_location and s.group_key=g.group_key)
    and not exists(select 1 from scoped_keyed k where not exists(
      select 1 from public.contacts_projection_sources_1091 s
      where s.workspace_id=p_workspace and s.location_id=p_location and s.group_key=g.group_key
        and (case when s.source_kind='lead' then 'legacy:' else 'crm:' end)||s.source_id=k.id
        and s.source_at=k.created_at and s.email is not distinct from k.email and s.first_name is not distinct from k.first_name
    ))
), authorized_plays as materialized (
  select cp.campaign_id, cp.participation_id, cp.created_at
  from public.campaign_participations cp
  join public.campaigns c on c.id=cp.campaign_id and c.merchant_id=p_location
  cross join permitted
  where not exists(select 1 from detail_projection)
), lead_play_keys as materialized (
  select grouping_key, campaign_id, 'lead:' || legacy_id as participation_id
  from scoped_keyed where legacy_id is not null
), session_play_keys as materialized (
  -- Resolve source/session links first. Otherwise a planner can join every
  -- contact to every play in the campaign before testing the event evidence.
  select k.grouping_key, k.campaign_id, 'session:' || (e.metadata->>'sessionId') as participation_id
  from public.campaign_events e
  join scoped_keyed k on k.campaign_id=e.campaign_id and k.legacy_id=e.lead_id
  where k.legacy_id is not null and e.event_type in ('lead_created','game_played')
    and nullif(e.metadata->>'sessionId','') is not null
), linked_participations as materialized (
  -- Only existing lead/session evidence links a play to a contact. The
  -- canonical view de-duplicates plays and excludes unfinished forms.
  select k.grouping_key, cp.campaign_id, cp.participation_id, cp.created_at
  from lead_play_keys k join authorized_plays cp using (campaign_id, participation_id)
  union
  select k.grouping_key, cp.campaign_id, cp.participation_id, cp.created_at
  from session_play_keys k join authorized_plays cp using (campaign_id, participation_id)
), participation_stats as materialized (
  select grouping_key, count(*) as participations, min(created_at) as first_participation,
    max(created_at) as last_participation
  from linked_participations group by grouping_key
), grouped as materialized (
  select grouping_key,
    (array_agg(id order by created_at desc, id desc))[1] as representative_id,
    (array_agg(email order by created_at desc, id desc))[1] as email,
    (array_agg(btrim(first_name) order by (crm_contact_id is not null) desc, created_at desc, id desc) filter (where length(btrim(coalesce(first_name, ''))) > 0))[1] as first_name,
    count(*) as source_count,
    count(*) filter (where prize_id is not null) as prize_sources,
    array_agg(distinct source order by source) as sources,
    case when bool_or(marketing_state='opposed') then 'opposed'
      when bool_or(marketing_state='not_allowed') then 'not_allowed' else 'unknown' end as marketing,
    min(created_at) as first_at, max(activity_at) as last_at,
    min(created_at) filter(where crm_contact_id is not null) as crm_created_at
  from scoped_keyed group by grouping_key
), filtered as materialized (
  select g.*,coalesce(dp.participation_count,p.participations,0) as participations,
    coalesce(dp.first_participation_at,p.first_participation) as first_participation,
    coalesce(dp.last_participation_at,p.last_participation) as last_participation,
    greatest(g.last_at,dp.last_participation_at,p.last_participation) as last_activity
  from grouped g left join participation_stats p on p.grouping_key=g.grouping_key
  left join detail_projection dp on dp.group_key=g.grouping_key
), page_rows as (select *,1 as sort_rank from filtered
), selected_group as materialized (
  select grouping_key from keyed where p_anchor is not null and id=p_anchor
), history_items as materialized (
  select k.id, k.source, k.first_name, k.email, k.created_at, k.campaign_title, k.contact_pending, k.status,
    k.prize_label_snapshot, k.redeemed_at, k.marketing_consent, k.consent_timestamp,
    case when k.legacy_id is not null then 'legacy' else 'crm' end as kind,
    null::text as purpose, null::text as consent_action, null::text as notice_version,
    null::text as consent_source, null::timestamptz as recorded_at
  from scoped_keyed k join selected_group selected on selected.grouping_key=k.grouping_key
  union all
  select 'consent:' || e.id::text, 'consent'::text, null::text, null::text, e.occurred_at,
    null::text, null::boolean, null::text, null::text, null::timestamptz, null::boolean, null::timestamptz,
    'consent'::text, e.purpose, e.action, e.notice_version, e.source, e.recorded_at
  from public.crm_consent_events e
  join scoped_keyed k on k.crm_contact_id=e.contact_id and k.crm_point_id=e.contact_point_id
    and k.crm_scope_id=e.scope_id
  join selected_group selected on selected.grouping_key=k.grouping_key
  where e.workspace_id=p_workspace
  union all
  -- Only a recorded send time is evidence of an outgoing reward email. The
  -- recipient, provider identifier, subject and webhook payload stay private.
  select 'reward-email:' || d.id::text, 'email'::text, null::text, null::text, d.sent_at,
    k.campaign_title, null::boolean, 'sent'::text, null::text, null::timestamptz, null::boolean, null::timestamptz,
    'email'::text, null::text, null::text, null::text, null::text, null::timestamptz
  from scoped_keyed k join selected_group selected on selected.grouping_key=k.grouping_key
  join public.reward_email_deliveries d on d.lead_id=k.legacy_id and d.campaign_id=k.campaign_id
  where k.legacy_id is not null and d.sent_at is not null
  union all
  select 'reward-email-event:'||e.id::text,'email',null::text,null::text,e.created_at,
    k.campaign_title,null::boolean,case when e.event_type='email.delivered' then 'delivered' else 'failed' end,
    null::text,null::timestamptz,null::boolean,null::timestamptz,'email',
    null::text,null::text,null::text,null::text,null::timestamptz
  from scoped_keyed k join public.reward_email_deliveries d on d.lead_id=k.legacy_id and d.campaign_id=k.campaign_id
  join public.reward_email_events e on e.reward_email_delivery_id=d.id
  where e.created_at is not null and e.event_type in ('email.delivered','email.bounced','email.failed','email.suppressed')
  union all
  select 'withdrawal:'||k.id,'game',null::text,null::text,k.redeemed_at,k.campaign_title,null::boolean,'redeemed',
    k.prize_label_snapshot,k.redeemed_at,null::boolean,null::timestamptz,'game_redemption',
    null::text,null::text,null::text,null::text,null::timestamptz
  from scoped_keyed k where k.legacy_id is not null and k.status='redeemed' and k.redeemed_at is not null
  union all
  select a.id,'loyalty',null::text,null::text,a.at,null::text,null::boolean,null::text,
    a.reward,null::timestamptz,null::boolean,null::timestamptz,a.kind,
    null::text,null::text,null::text,null::text,null::timestamptz
  from linked_cards c cross join loyalty_scope s cross join lateral public.contacts_loyalty_activity_b2(
    p_workspace,p_location,s.scope_id,c.contact_id,c.card_created_at) a
), history_filtered as materialized (
  select * from history_items where p_event='all' or (p_event='loyalty' and source='loyalty')
    or (p_event='game' and kind in ('legacy','game_redemption'))
    or (p_event='email' and kind='email') or (p_event='contact' and kind in ('crm','consent'))
), history_rows as (
  select * from history_filtered order by created_at desc, id desc limit p_limit offset (p_page - 1) * p_limit
)
select jsonb_build_object(
  'authorized', exists(select 1 from permitted),
  'historicalIncomplete', exists(select 1 from permitted) and public.contacts_history_erasure_unverified_1091(),
  'crmIncomplete', exists(select 1 from permitted)
    and exists(select 1 from public.customer_scope_locations candidate where candidate.workspace_id=p_workspace
      and candidate.location_id=p_location and candidate.valid_from<=now() and (candidate.valid_until is null or candidate.valid_until>now()))
    and not exists(select 1 from crm_allowed),
  'loyaltyIncomplete',p_loyalty_scope is not null and not exists(select 1 from loyalty_scope),
  'loyaltyAvailable',exists(select 1 from loyalty_scope),
  'detailProjected',exists(select 1 from detail_projection),
  'manualAnchors',coalesce((select jsonb_agg(id order by id) from scoped_keyed where source='manual'),'[]'::jsonb),
  'total', (select count(*) from filtered),
  'uniqueAddresses', (select count(*) from filtered where grouping_key like 'email:%'),
  'sources', coalesce((select sum(source_count) from filtered), 0),
  'participations', coalesce((select sum(participations) from filtered), 0),
  'rows', coalesce((select jsonb_agg(jsonb_build_object(
    'id', representative_id, 'email', email, 'firstName', first_name,
    'sources',source_count,'sourceTypes',to_jsonb(sources)||case when exists(select 1 from linked_cards)
      then '["loyalty"]'::jsonb else '[]'::jsonb end,
    'loyaltyPrograms',(select jsonb_agg(public.contacts_loyalty_programs_b2(p_workspace,p_location,s.scope_id,c.contact_id)
      order by c.contact_id) from loyalty_scope s cross join linked_cards c),
    'marketing', marketing, 'prizeSources', prize_sources,
    'participations', participations, 'firstParticipationAt', first_participation,
    'lastParticipationAt', last_participation, 'firstSourceAt', first_at, 'lastSourceAt', last_at, 'crmCreatedAt', crm_created_at
  ) order by sort_rank) from page_rows), '[]'::jsonb),
  'historyTotal',(select count(*) from history_filtered),
  'history', coalesce((select jsonb_agg(jsonb_build_object(
    'id', id, 'kind', kind, 'source', source, 'firstName', first_name, 'email', email, 'createdAt', created_at,
    'campaignTitle', campaign_title, 'contactPending', contact_pending, 'status', status,
    'prizeLabel', prize_label_snapshot, 'redeemedAt', redeemed_at,
    'historicalMarketingChoice', marketing_consent, 'historicalChoiceAt', consent_timestamp,
    'purpose', purpose, 'consentAction', consent_action, 'noticeVersion', notice_version,
    'consentSource', consent_source, 'recordedAt', recorded_at
  ) order by created_at desc, id desc) from history_rows), '[]'::jsonb)
);
$$;

revoke all on function public.contacts_history_detail_b2(text,text,text,integer,integer,boolean,text,text,uuid)
  from public,anon,authenticated,service_role;
grant execute on function public.contacts_history_detail_b2(text,text,text,integer,integer,boolean,text,text,uuid) to service_role;
do $contacts_install_guard$
declare failures text;
begin
  select string_agg(label, ', ' order by label) into failures
  from (values
  ('public.contacts_history_email_1091', ((select count(*)=1 and bool_and(p.pronargs=1 and md5(replace(p.prosrc, chr(13), ''))='9ae2ba845d683e9429b8c0689d215c47' and p.provolatile='i' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_history_email_1091'))),
  ('public.contacts_history_erasure_unverified_1091', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='5e266b2c86a0b05f3750bae8a1aa8c80' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_history_erasure_unverified_1091'))),
  ('public.contacts_history_lead_visible_1091', ((select count(*)=1 and bool_and(p.pronargs=2 and md5(replace(p.prosrc, chr(13), ''))='36788f88936cdaeac7d5e519c67d3b33' and p.provolatile='s' and p.prosecdef=false and not exists(select from unnest(p.proconfig) cfg where cfg like 'search_path=%') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_history_lead_visible_1091'))),
  ('public.contacts_history_is_projection_1091', ((select count(*)=1 and bool_and(p.pronargs=1 and md5(replace(p.prosrc, chr(13), ''))='539e751e297017ef5845d703d4596352' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_history_is_projection_1091'))),
  ('public.contacts_history_manual_visible_1091', ((select count(*)=1 and bool_and(p.pronargs=3 and md5(replace(p.prosrc, chr(13), ''))='983e74bbb2dd7396547ba3b276f9d192' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_history_manual_visible_1091'))),
  ('public.contacts_history_list_1091', ((select count(*)=1 and bool_and(p.pronargs=11 and md5(replace(p.prosrc, chr(13), ''))='27f8ce104c49f6f7336d133c03fd23ca' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_history_list_1091'))),
  ('public.contacts_projection_enqueue_1091', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='cd3d47e25bfd85747523c98e5f2a064e' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_enqueue_1091'))),
  ('public.contacts_projection_seed_leads_1091', ((select count(*)=1 and bool_and(p.pronargs=3 and md5(replace(p.prosrc, chr(13), ''))='830fe24071c2a665f4ecf3749de2be61' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_seed_leads_1091'))),
  ('public.contacts_projection_refresh_lead_group_1091', ((select count(*)=1 and bool_and(p.pronargs=3 and md5(replace(p.prosrc, chr(13), ''))='19fe74257fd994c23ae25824364b441d' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_refresh_lead_group_1091'))),
  ('public.contacts_projection_ingest_lead_1091', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='9c2f55b4238ec4826dd457f9b5e82467' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_ingest_lead_1091'))),
  ('public.contacts_projection_readiness_1091', ((select count(*)=1 and bool_and(p.pronargs=2 and md5(replace(p.prosrc, chr(13), ''))='3ab0d7f01cf01c94c66d65befa4bd505' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_readiness_1091'))),
  ('public.contacts_projection_bootstrap_complete_1091', ((select count(*)=1 and bool_and(p.pronargs=2 and md5(replace(p.prosrc, chr(13), ''))='8f60e992cc5c6a440e8849df63177aa2' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_bootstrap_complete_1091'))),
  ('public.contacts_projection_leads_current_1091', ((select count(*)=1 and bool_and(p.pronargs=2 and md5(replace(p.prosrc, chr(13), ''))='031112f74ed7e6728e4b3d0000195247' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_leads_current_1091'))),
  ('public.contacts_projection_list_1091', ((select count(*)=1 and bool_and(p.pronargs=6 and md5(replace(p.prosrc, chr(13), ''))='81fb94704f2748d91526e0f91965a021' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_list_1091'))),
  ('public.contacts_loyalty_summary_1091', ((select count(*)=1 and bool_and(p.pronargs=5 and md5(replace(p.prosrc, chr(13), ''))='b0a5b9a1a98ddb28b634c5e54a5bdacb' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_loyalty_summary_1091'))),
  ('public.contacts_projection_reconcile_1091', ((select count(*)=1 and bool_and(p.pronargs=2 and md5(replace(p.prosrc, chr(13), ''))='93eae8bf719c844aaec01578931d1a66' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_reconcile_1091'))),
  ('public.contacts_projection_tick_manual_1091', ((select count(*)=1 and bool_and(p.pronargs=3 and md5(replace(p.prosrc, chr(13), ''))='57b2ade03e3399ce2ed4ae4425971315' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_tick_manual_1091'))),
  ('public.contacts_projection_manual_needs_work_1091', ((select count(*)=1 and bool_and(p.pronargs=2 and md5(replace(p.prosrc, chr(13), ''))='2ec1bbd4933e995a176ca13f31a2d2b0' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_manual_needs_work_1091'))),
  ('public.contacts_projection_tick_1091', ((select count(*)=1 and bool_and(p.pronargs=3 and md5(replace(p.prosrc, chr(13), ''))='7690d4d4f784edcc89a79b155ae1696a' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_tick_1091'))),
  ('public.contacts_projection_recover_1091', ((select count(*)=1 and bool_and(p.pronargs=2 and md5(replace(p.prosrc, chr(13), ''))='f51f7981d28250d071544fc14126e225' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_recover_1091'))),
  ('public.contacts_projection_enqueue_event_sources_1091', ((select count(*)=1 and bool_and(p.pronargs=3 and md5(replace(p.prosrc, chr(13), ''))='024d589bc2de6169521ee6867e2f0155' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_enqueue_event_sources_1091'))),
  ('public.contacts_projection_capture_event_1091', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='289b8323fd1079385958dc9a28393f65' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_capture_event_1091'))),
  ('public.contacts_projection_enqueue_archived_source_1091', ((select count(*)=1 and bool_and(p.pronargs=1 and md5(replace(p.prosrc, chr(13), ''))='4ada58d4e37e78f8dc8ae4d739668bb4' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_enqueue_archived_source_1091'))),
  ('public.contacts_projection_capture_archive_1091', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='9ce3ccf60ff676a14171d2cf8b7a2c63' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_capture_archive_1091'))),
  ('public.contacts_projection_capture_transition_1091', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='fbd6b32295aca65ad4b22a2118e7c6d9' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_capture_transition_1091'))),
  ('public.contacts_projection_campaign_move_1091', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='44f42ef7384b37810018b294afd734ef' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_campaign_move_1091'))),
  ('public.contacts_projection_queue_crm_id_1091', ((select count(*)=1 and bool_and(p.pronargs=1 and md5(replace(p.prosrc, chr(13), ''))='14f8ae6f185c6adb0f8b695cbb4ab5c4' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_queue_crm_id_1091'))),
  ('public.contacts_projection_capture_crm_1091', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='998d8b67f7f420a84a566d6f90da3e5a' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_capture_crm_1091'))),
  ('public.contacts_projection_manual_facts_1091', ((select count(*)=1 and bool_and(p.pronargs=2 and md5(replace(p.prosrc, chr(13), ''))='08ebf279191fb5d80ca3dabd8ba7d802' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_manual_facts_1091'))),
  ('public.contacts_projection_seed_manual_1091', ((select count(*)=1 and bool_and(p.pronargs=3 and md5(replace(p.prosrc, chr(13), ''))='80113e91d5915c719b0dc26b41ee65e1' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_seed_manual_1091'))),
  ('public.contacts_projection_ingest_manual_1091', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='960d78845bded227b270cfbbe099f31e' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_ingest_manual_1091'))),
  ('public.contacts_projection_reset_manual_1091', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='a15adadf5ee68de1ffc343f9f465ea62' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_reset_manual_1091'))),
  ('public.contacts_projection_b1_list_1091', ((select count(*)=1 and bool_and(p.pronargs=9 and md5(replace(p.prosrc, chr(13), ''))='d5e9b10d3fd772c21fe6e8bef5cae2d4' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_b1_list_1091'))),
  ('public.contacts_manual_access_b2', ((select count(*)=1 and bool_and(p.pronargs=4 and md5(replace(p.prosrc, chr(13), ''))='9985efc34dfccf06193b419bf5d40fa3' and p.provolatile='v' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_manual_access_b2'))),
  ('public.contacts_manual_editor_b2', ((select count(*)=1 and bool_and(p.pronargs=6 and md5(replace(p.prosrc, chr(13), ''))='dd0f9e1bd57c01239ca7bda3fc9770f1' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_manual_editor_b2'))),
  ('public.contacts_manual_save_b2', ((select count(*)=1 and bool_and(p.pronargs=12 and md5(replace(p.prosrc, chr(13), ''))='bdb87b8e310dc6a04fb16facd4050225' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_manual_save_b2'))),
  ('public.contacts_loyalty_access_b2', ((select count(*)=1 and bool_and(p.pronargs=4 and md5(replace(p.prosrc, chr(13), ''))='05a79b0865f6d08ac10e1289aaccfdd4' and p.provolatile='v' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_loyalty_access_b2'))),
  ('public.contacts_loyalty_facts_b2', ((select count(*)=1 and bool_and(p.pronargs=4 and md5(replace(p.prosrc, chr(13), ''))='fdadb43bf46711d18826f4fc3dc0a1d3' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_loyalty_facts_b2'))),
  ('public.contacts_loyalty_programs_b2', ((select count(*)=1 and bool_and(p.pronargs=4 and md5(replace(p.prosrc, chr(13), ''))='a3f9119ba0c389ac445e423705eb9f03' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_loyalty_programs_b2'))),
  ('public.contacts_loyalty_activity_b2', ((select count(*)=1 and bool_and(p.pronargs=5 and md5(replace(p.prosrc, chr(13), ''))='fd49d61c34e400bf6a906ffadbcaa1b8' and p.provolatile='v' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_loyalty_activity_b2'))),
  ('public.contacts_loyalty_card_b2', ((select count(*)=1 and bool_and(p.pronargs=7 and md5(replace(p.prosrc, chr(13), ''))='9245651f1e950704f1e4f77d7015eee8' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_loyalty_card_b2'))),
  ('public.contacts_projection_b2_list_1091', ((select count(*)=1 and bool_and(p.pronargs=10 and md5(replace(p.prosrc, chr(13), ''))='3f876667c1acfcdd5f7464d4afd5e27c' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_b2_list_1091'))),
  ('public.contacts_history_detail_b2', ((select count(*)=1 and bool_and(p.pronargs=9 and md5(replace(p.prosrc, chr(13), ''))='9b92ce6e5e4989ad3e4c66bc6bbbdd3a' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_history_detail_b2'))),
  ('public.contacts_projection_capture_1091', (exists(select 1 from pg_class c where c.oid=to_regclass('public.contacts_projection_capture_1091') and c.relkind='r' and c.relrowsecurity and not has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('service_role', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')))),
  ('public.contacts_projection_pending_1091', (exists(select 1 from pg_class c where c.oid=to_regclass('public.contacts_projection_pending_1091') and c.relkind='r' and c.relrowsecurity and not has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('service_role', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')))),
  ('public.contacts_projection_groups_1091', (exists(select 1 from pg_class c where c.oid=to_regclass('public.contacts_projection_groups_1091') and c.relkind='r' and c.relrowsecurity and not has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('service_role', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')))),
  ('public.contacts_projection_sources_1091', (exists(select 1 from pg_class c where c.oid=to_regclass('public.contacts_projection_sources_1091') and c.relkind='r' and c.relrowsecurity and not has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('service_role', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')))),
  ('public.contacts_projection_receipts_1091', (exists(select 1 from pg_class c where c.oid=to_regclass('public.contacts_projection_receipts_1091') and c.relkind='r' and c.relrowsecurity and not has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('service_role', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')))),
  ('public.contacts_projection_state_1091', (exists(select 1 from pg_class c where c.oid=to_regclass('public.contacts_projection_state_1091') and c.relkind='r' and c.relrowsecurity and not has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('service_role', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')))),
  ('public.contacts_projection_bootstrap_1091', (exists(select 1 from pg_class c where c.oid=to_regclass('public.contacts_projection_bootstrap_1091') and c.relkind='r' and c.relrowsecurity and not has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('service_role', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')))),
  ('public.contacts_projection_crm_pending_1091', (exists(select 1 from pg_class c where c.oid=to_regclass('public.contacts_projection_crm_pending_1091') and c.relkind='r' and c.relrowsecurity and not has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('service_role', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')))),
  ('public.contacts_manual_receipts_b2', (exists(select 1 from pg_class c where c.oid=to_regclass('public.contacts_manual_receipts_b2') and c.relkind='r' and c.relrowsecurity and not has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('service_role', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')))),
  ('public.contacts_projection_revision_1091', (exists(select 1 from pg_class c where c.oid=to_regclass('public.contacts_projection_revision_1091') and c.relkind='S' and not has_sequence_privilege('anon', c.oid, 'USAGE,SELECT,UPDATE') and not has_sequence_privilege('authenticated', c.oid, 'USAGE,SELECT,UPDATE') and not has_sequence_privilege('service_role', c.oid, 'USAGE,SELECT,UPDATE')))),
  ('public.contacts_projection_pending_order_1091', (exists(select 1 from pg_index where indexrelid=to_regclass('public.contacts_projection_pending_order_1091') and indisready and indisvalid))),
  ('public.contacts_projection_groups_recent_1091', (exists(select 1 from pg_index where indexrelid=to_regclass('public.contacts_projection_groups_recent_1091') and indisready and indisvalid))),
  ('public.contacts_projection_groups_name_1091', (exists(select 1 from pg_index where indexrelid=to_regclass('public.contacts_projection_groups_name_1091') and indisready and indisvalid))),
  ('public.contacts_projection_sources_group_1091', (exists(select 1 from pg_index where indexrelid=to_regclass('public.contacts_projection_sources_group_1091') and indisready and indisvalid))),
  ('public.contacts_projection_sources_lead_1091', (exists(select 1 from pg_index where indexrelid=to_regclass('public.contacts_projection_sources_lead_1091') and indisready and indisvalid))),
  ('public.contacts_projection_event_session_1091', (exists(select 1 from pg_index where indexrelid=to_regclass('public.contacts_projection_event_session_1091') and indisready and indisvalid))),
  ('public.contacts_leads_address_b2', (exists(select 1 from pg_index where indexrelid=to_regclass('public.contacts_leads_address_b2') and indisready and indisvalid))),
  ('public.contacts_crm_address_b2', (exists(select 1 from pg_index where indexrelid=to_regclass('public.contacts_crm_address_b2') and indisready and indisvalid))),
  ('public.leads.contacts_projection_enqueue_1091', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.leads') and tgname='contacts_projection_enqueue_1091' and tgenabled='O' and not tgisinternal and tgtype=29 and tginitdeferred=false and tgfoid=to_regprocedure('public.contacts_projection_enqueue_1091()')))),
  ('public.campaign_events.contacts_projection_capture_event_1091', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.campaign_events') and tgname='contacts_projection_capture_event_1091' and tgenabled='O' and not tgisinternal and tgtype=29 and tginitdeferred=false and tgfoid=to_regprocedure('public.contacts_projection_capture_event_1091()')))),
  ('public.archived_leads.contacts_projection_capture_archive_1091', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.archived_leads') and tgname='contacts_projection_capture_archive_1091' and tgenabled='O' and not tgisinternal and tgtype=29 and tginitdeferred=false and tgfoid=to_regprocedure('public.contacts_projection_capture_archive_1091()')))),
  ('public.contacts_projection_capture_1091.contacts_projection_capture_transition_1091', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.contacts_projection_capture_1091') and tgname='contacts_projection_capture_transition_1091' and tgenabled='O' and not tgisinternal and tgtype=17 and tginitdeferred=false and tgfoid=to_regprocedure('public.contacts_projection_capture_transition_1091()')))),
  ('public.campaigns.contacts_projection_campaign_move_1091', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.campaigns') and tgname='contacts_projection_campaign_move_1091' and tgenabled='O' and not tgisinternal and tgtype=17 and tginitdeferred=false and tgfoid=to_regprocedure('public.contacts_projection_campaign_move_1091()')))),
  ('public.crm_contacts.contacts_projection_capture_crm_1091', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.crm_contacts') and tgname='contacts_projection_capture_crm_1091' and tgenabled='O' and not tgisinternal and tgtype=29 and tginitdeferred=false and tgfoid=to_regprocedure('public.contacts_projection_capture_crm_1091()')))),
  ('public.crm_contact_points.contacts_projection_capture_crm_1091', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.crm_contact_points') and tgname='contacts_projection_capture_crm_1091' and tgenabled='O' and not tgisinternal and tgtype=29 and tginitdeferred=false and tgfoid=to_regprocedure('public.contacts_projection_capture_crm_1091()')))),
  ('public.contacts_projection_capture_1091.contacts_projection_reset_manual_1091', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.contacts_projection_capture_1091') and tgname='contacts_projection_reset_manual_1091' and tgenabled='O' and not tgisinternal and tgtype=17 and tginitdeferred=false and tgfoid=to_regprocedure('public.contacts_projection_reset_manual_1091()')))),
  ('crm_contact_points.kind après B2', (exists(select 1 from pg_constraint where conrelid=to_regclass('public.crm_contact_points') and conname='crm_contact_points_kind_check' and contype='c' and convalidated and pg_get_expr(conbin,conrelid)='(kind = ANY (ARRAY[''email''::text, ''retired_email''::text]))'))),
  ('capture inactive', ((select count(*)=1 and bool_and(singleton and not enabled) from public.contacts_projection_capture_1091))),
  ('crm_contacts.manual_first_name', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.crm_contacts') and attname='manual_first_name' and attnum>0 and not attisdropped))),
  ('crm_contacts.manual_last_name', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.crm_contacts') and attname='manual_last_name' and attnum>0 and not attisdropped))),
  ('crm_contacts.manual_revision', (exists(select 1 from pg_attribute where attrelid=to_regclass('public.crm_contacts') and attname='manual_revision' and attnum>0 and not attisdropped))),
  ('projection bootstrap vide', (not exists(select 1 from public.contacts_projection_bootstrap_1091))),
  ('projection pending vide', (not exists(select 1 from public.contacts_projection_pending_1091))),
  ('projection groups vide', (not exists(select 1 from public.contacts_projection_groups_1091))),
  ('projection sources vide', (not exists(select 1 from public.contacts_projection_sources_1091))),
  ('projection receipts vide', (not exists(select 1 from public.contacts_projection_receipts_1091))),
  ('projection state vide', (not exists(select 1 from public.contacts_projection_state_1091))),
  ('projection crm_pending vide', (not exists(select 1 from public.contacts_projection_crm_pending_1091))),
  ('éditeur sans écriture', (not exists(select 1 from public.contacts_manual_receipts_b2))),
  ('champs éditeur vierges', (not exists(select 1 from public.crm_contacts where manual_revision<>0 or manual_first_name is not null or manual_last_name is not null))),
  ('aucune adresse retirée', (not exists(select 1 from public.crm_contact_points where kind='retired_email')))
  ) checked(label, ok) where ok is distinct from true;
  if failures is not null then raise exception 'Postcontrôle Contacts B1 et B2 — %', failures; end if;
end
$contacts_install_guard$;
commit;
