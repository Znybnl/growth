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
  if failures is not null then raise exception 'Contacts B1 et B2 doivent être installés et inactifs — %', failures; end if;
end
$contacts_install_guard$;
do $contacts_install_guard$
declare failures text;
begin
  select string_agg(label, ', ' order by label) into failures
  from (values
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
  ('crm_source_recovery.erasure.contacts_discard_erased_sources_1098', (not exists(select 1 from pg_trigger where tgrelid=to_regclass('crm_source_recovery.erasure') and tgname='contacts_discard_erased_sources_1098')))
  ) checked(label, ok) where ok is distinct from true;
  if failures is not null then raise exception 'Le chantier C doit être absent — %', failures; end if;
end
$contacts_install_guard$;

-- supabase/migrations/20261231120000_crm_source_recovery_1098.sql
-- SHA-256 LF 02f800c529e761333d121621087fdc0f67f493ff4c15a4e04c0bd68d4d725109
-- Candidate. The private journal starts disarmed and all covered reads start closed.
create schema crm_source_recovery;
revoke all on schema crm_source_recovery from public, anon, authenticated, service_role;
grant usage on schema crm_source_recovery to service_role;

create table crm_source_recovery.checkpoint (
  singleton boolean primary key default true check (singleton),
  armed boolean not null default false,
  suspended boolean not null default true,
  generation uuid not null default gen_random_uuid(),
  revision bigint not null default 0 check (revision >= 0),
  receipt uuid not null default gen_random_uuid()
);
insert into crm_source_recovery.checkpoint default values;

create table crm_source_recovery.coverage (
  workspace_id text not null,
  segment text not null check (segment in ('leads', 'archives')),
  oldest_backup_at timestamptz not null check (isfinite(oldest_backup_at)),
  evidence_ref uuid not null,
  primary key (workspace_id, segment)
);

create table crm_source_recovery.operation (
  id uuid primary key,
  revision bigint not null unique check (revision > 0),
  generation uuid not null,
  previous_receipt uuid not null,
  expected_count integer not null check (expected_count > 0),
  writer xid8 unique
);
create table crm_source_recovery.erasure (
  source_token text primary key check (source_token ~ '^[0-9a-f]{64}$'),
  operation_id uuid not null references crm_source_recovery.operation(id),
  observed boolean not null default false
);
create index on crm_source_recovery.erasure (operation_id) where not observed;

alter table crm_source_recovery.checkpoint enable row level security;
alter table crm_source_recovery.coverage enable row level security;
alter table crm_source_recovery.operation enable row level security;
alter table crm_source_recovery.erasure enable row level security;
revoke all on all tables in schema crm_source_recovery from public, anon, authenticated, service_role;

-- #508 preserves both values. The timestamp distinguishes a reused legacy ID.
-- These pseudonyms are private and linkable by the database operator.
create function crm_source_recovery.source_key(p_id text, p_created_at timestamptz)
returns text language sql immutable strict set search_path = pg_catalog as $$
  select case when btrim(p_id) <> '' and isfinite(p_created_at) then
    encode(sha256(convert_to('okado:crm:lead:v1:' || p_id, 'UTF8') || timestamptz_send(p_created_at)), 'hex')
  end
$$;

create function crm_source_recovery.segment_state(
  p_workspace_id text, p_segment text, p_generation uuid,
  p_revision bigint, p_receipt uuid, p_expires_at timestamptz
) returns text language sql stable security definer set search_path = pg_catalog as $$
  select case
    when p_expires_at is null or not isfinite(p_expires_at)
      or p_expires_at <= statement_timestamp() then 'unavailable'
    when not exists (
      select 1 from crm_source_recovery.checkpoint c
      where c.singleton and c.armed and not c.suspended
        and (c.generation, c.revision, c.receipt) = (p_generation, p_revision, p_receipt)
    ) then 'unavailable'
    when not exists (
      select 1 from crm_source_recovery.coverage c
      where (c.workspace_id, c.segment) = (p_workspace_id, p_segment)
    ) then 'uncovered'
    else 'ready'
  end
$$;

create function crm_source_recovery.source_erased(p_source_token text)
returns boolean language sql stable security definer set search_path = pg_catalog as $$
  select case when p_source_token ~ '^[0-9a-f]{64}$' then exists (
    select 1 from crm_source_recovery.erasure e where e.source_token = p_source_token and e.observed
  ) end
$$;

-- For a transaction that materializes a source, serialize against suspension
-- and check again after any lock wait, before acquiring the source-row lock.
create function crm_source_recovery.lock_segment(
  p_workspace_id text, p_segment text, p_generation uuid,
  p_revision bigint, p_receipt uuid, p_expires_at timestamptz
) returns text language plpgsql volatile security definer set search_path = pg_catalog as $$
begin
  perform 1 from crm_source_recovery.checkpoint where singleton for share;
  if current_setting('transaction_isolation') <> 'read committed'
      or p_expires_at <= clock_timestamp() then return 'unavailable'; end if;
  return crm_source_recovery.segment_state(
    p_workspace_id, p_segment, p_generation, p_revision, p_receipt, p_expires_at);
end
$$;

-- Called by the SQL operator after the independent intent was persisted and
-- the readers were drained. The receipt is the external operation ID.
create function crm_source_recovery.stage_erasure(
  p_operation uuid, p_generation uuid, p_revision bigint, p_previous_receipt uuid, p_tokens text[]
) returns boolean language plpgsql set search_path = pg_catalog as $$
begin
  if p_operation is null or p_operation = p_previous_receipt
      or array_ndims(p_tokens) is distinct from 1 then
    raise exception 'Invalid source erasure intent';
  end if;
  update crm_source_recovery.checkpoint
    set revision = revision + 1, receipt = p_operation
    where singleton and armed and suspended
      and (generation, revision, receipt) = (p_generation, p_revision, p_previous_receipt);
  if not found then
    -- A confirmed commit can be observed after a connection loss. Never
    -- rerun the delete in that case, even if later revisions have advanced.
    if exists (
      select 1 from crm_source_recovery.operation o
      where o.id = p_operation and o.revision = p_revision + 1
        and (o.generation, o.previous_receipt) = (p_generation, p_previous_receipt)
        and array(select e.source_token from crm_source_recovery.erasure e
                  where e.operation_id = o.id order by e.source_token)
          = array(select token from unnest(p_tokens) token order by token)
    ) then return false; end if;
    raise exception 'Source erasure revision or suspension changed';
  end if;
  insert into crm_source_recovery.operation (id, revision, generation, previous_receipt, expected_count, writer)
    values (p_operation, p_revision + 1, p_generation, p_previous_receipt, cardinality(p_tokens), pg_current_xact_id());
  insert into crm_source_recovery.erasure (source_token, operation_id)
    select token, p_operation from unnest(p_tokens) token;
  return true;
end
$$;

create function crm_source_recovery.verify_erasure()
returns trigger language plpgsql set search_path = pg_catalog as $$
begin
  if new.expected_count <> (
    select count(*) from crm_source_recovery.erasure
    where operation_id = new.id and observed
  ) then raise exception 'Source erasure did not match intent'; end if;
  -- Transaction IDs belong to one PostgreSQL cluster and may repeat after a
  -- logical restore. A committed operation never retains a write permit.
  update crm_source_recovery.operation set writer = null where id = new.id;
  return null;
end
$$;
create constraint trigger verify_erasure after insert on crm_source_recovery.operation
  deferrable initially deferred for each row execute function crm_source_recovery.verify_erasure();

-- Owner only, during isolated recovery and only for an externally confirmed
-- result. A backup can predate the creation of a source subsequently erased.
create function crm_source_recovery.confirm_restored_absence(p_operation uuid)
returns bigint language plpgsql set search_path = pg_catalog as $$
declare
  v_count bigint;
begin
  if not exists (
    select 1 from crm_source_recovery.operation o
    join crm_source_recovery.checkpoint c on c.singleton and c.suspended and c.receipt = o.id
    where o.id = p_operation and o.writer = pg_current_xact_id_if_assigned()
  ) then raise exception 'Source erasure replay is not staged'; end if;
  lock table public.leads, public.archived_leads in share row exclusive mode;
  with present as materialized (
    select crm_source_recovery.source_key(id, created_at) as token from public.leads
    union all
    select crm_source_recovery.source_key(id, original_created_at) from public.archived_leads
  )
  update crm_source_recovery.erasure e set observed = true
    where e.operation_id = p_operation and not e.observed
      and not exists (select 1 from present p where p.token = e.source_token);
  get diagnostics v_count = row_count;
  return v_count;
end
$$;

create function crm_source_recovery.guard_source()
returns trigger language plpgsql security definer set search_path = pg_catalog as $$
declare
  v_token text;
begin
  -- FOR SHARE prevents an operation which started while disarmed from
  -- committing an uncaptured delete after the protection is armed.
  if not coalesce((select armed from crm_source_recovery.checkpoint where singleton for share), true) then
    if tg_op = 'DELETE' then return old; end if;
    if tg_op = 'UPDATE' then return new; end if;
    return null;
  end if;
  if tg_op = 'TRUNCATE' then raise exception 'Source truncation is blocked'; end if;
  if tg_op = 'UPDATE' then raise exception 'Source provenance is immutable'; end if;

  if tg_table_name = 'leads' then
    v_token := crm_source_recovery.source_key(old.id, old.created_at);
    if old.created_at < transaction_timestamp() - interval '3 years' and exists (
      select 1 from public.archived_leads a
      join public.campaigns c on c.id = old.campaign_id and c.merchant_id = a.merchant_id
      where a.id = old.id
        and (a.campaign_id, a.original_created_at, a.first_name, a.email, a.phone,
             a.marketing_consent, a.consent_timestamp, a.prize_id, a.status,
             a.action_confirmed, a.redemption_code, a.reward_available_at,
             a.reward_expires_at, a.redeemed_at, a.purchase_verified)
          is not distinct from
            (old.campaign_id, old.created_at, old.first_name, old.email, old.phone,
             old.marketing_consent, old.consent_timestamp, old.prize_id, old.status,
             old.action_confirmed, old.redemption_code, old.reward_available_at,
             old.reward_expires_at, old.redeemed_at, old.purchase_verified)
      for share of a
    ) then return old; end if;
  else
    v_token := crm_source_recovery.source_key(old.id, old.original_created_at);
  end if;

  update crm_source_recovery.erasure e set observed = true
    from crm_source_recovery.operation o
    join crm_source_recovery.checkpoint c on c.singleton and c.suspended and c.receipt = o.id
    where o.writer = pg_current_xact_id()
      and e.operation_id = o.id and e.source_token = v_token;
  if not found then raise exception 'Source erasure requires a staged intent'; end if;
  return old;
end
$$;

create trigger crm_guard_lead_delete after delete on public.leads
  for each row execute function crm_source_recovery.guard_source();
create trigger crm_guard_archive_delete after delete on public.archived_leads
  for each row execute function crm_source_recovery.guard_source();
create trigger crm_guard_lead_provenance before update of id, created_at on public.leads
  for each row when ((old.id, old.created_at) is distinct from (new.id, new.created_at))
  execute function crm_source_recovery.guard_source();
create trigger crm_guard_archive_provenance before update of id, original_created_at on public.archived_leads
  for each row when ((old.id, old.original_created_at) is distinct from (new.id, new.original_created_at))
  execute function crm_source_recovery.guard_source();
create trigger crm_guard_lead_truncate before truncate on public.leads
  for each statement execute function crm_source_recovery.guard_source();
create trigger crm_guard_archive_truncate before truncate on public.archived_leads
  for each statement execute function crm_source_recovery.guard_source();

revoke all on all functions in schema crm_source_recovery from public, anon, authenticated, service_role;
grant execute on function
  crm_source_recovery.source_key(text, timestamptz),
  crm_source_recovery.segment_state(text, text, uuid, bigint, uuid, timestamptz),
  crm_source_recovery.lock_segment(text, text, uuid, bigint, uuid, timestamptz),
  crm_source_recovery.source_erased(text) to service_role;

-- A concurrent first participation must either precede this check or fail its
-- foreign key after the campaign is gone. Keep the existing merchant scope.
create function public.delete_empty_campaign_1098(p_campaign_id text, p_merchant_id text)
returns text language plpgsql set search_path = pg_catalog as $$
begin
  if current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Campaign deletion requires read committed';
  end if;
  perform 1 from public.campaigns c
    where c.id = p_campaign_id and (p_merchant_id is null or c.merchant_id = p_merchant_id)
    for update;
  if not found then return 'missing'; end if;
  if exists (select 1 from public.leads where campaign_id = p_campaign_id)
    or exists (select 1 from public.archived_leads where campaign_id = p_campaign_id)
    or exists (select 1 from public.campaign_events where campaign_id = p_campaign_id
               and event_type in ('game_played', 'prize_won', 'prize_redeemed'))
    or exists (select 1 from public.archived_campaign_events where campaign_id = p_campaign_id
               and event_type in ('game_played', 'prize_won', 'prize_redeemed')) then
    return 'has_history';
  end if;
  delete from public.campaigns where id = p_campaign_id;
  return 'deleted';
end
$$;
revoke all on function public.delete_empty_campaign_1098(text, text) from public, anon, authenticated;
grant execute on function public.delete_empty_campaign_1098(text, text) to service_role;


-- supabase/migrations/20261231121000_contacts_source_recovery_1098.sql
-- SHA-256 LF 81781b79fb0dbf0521f48330ee96ce41f77769e7a7ec038ea8ac6fb8075c0a1f
-- Only the service RPC establishes this transaction-local context, after it
-- has compared the independently verified server proof with the SQL state.
create function crm_source_recovery.contacts_covered(p_workspace text)
returns boolean language sql stable set search_path = pg_catalog as $$
  select exists (
    select 1 from jsonb_to_record(nullif(current_setting('okado.contacts_recovery_1098', true), '')::jsonb)
      as p(generation uuid, revision bigint, receipt uuid, "expiresAt" timestamptz)
    where crm_source_recovery.segment_state(p_workspace, 'leads', p.generation, p.revision, p.receipt, p."expiresAt") = 'ready'
  )
$$;

create or replace function public.contacts_history_erasure_unverified_1091()
returns boolean language sql stable set search_path = pg_catalog as $$
  select not crm_source_recovery.contacts_covered(current_setting('okado.contacts_workspace_1098', true))
$$;

create or replace function public.contacts_history_lead_visible_1091(p_workspace text, p_lead text)
returns boolean language sql stable set search_path = pg_catalog as $$
  select crm_source_recovery.contacts_covered(p_workspace) and exists (
    select 1 from public.leads l where l.id = p_lead
      and crm_source_recovery.source_erased(crm_source_recovery.source_key(l.id, l.created_at)) is false
  )
$$;

create or replace function public.contacts_projection_readiness_1091(p_workspace text, p_location text)
returns boolean language sql stable set search_path = pg_catalog as $$
  select crm_source_recovery.contacts_covered(p_workspace)
$$;

-- Keep B2's consistency comparison, with a set-based anti-join for erasures
-- and the same null semantics. No remote call or per-fact lead lookup.
create or replace function public.contacts_projection_leads_current_1091(p_workspace text, p_location text)
returns boolean language sql stable set search_path = pg_catalog, public
set enable_nestloop = off set jit = off set work_mem = '24MB' as $$
  select crm_source_recovery.contacts_covered(p_workspace) and not exists (
    select 1 from crm_source_recovery.erasure e
    cross join lateral (
      select 1 from public.contacts_projection_sources_1091 s
      where s.workspace_id = p_workspace and s.location_id = p_location and s.source_kind = 'lead'
        and crm_source_recovery.source_key(s.source_id, s.source_at) = e.source_token
      limit 1
    ) blocked where e.observed
  ) and not exists (
    select 1 from public.contacts_projection_sources_1091 s
    where s.workspace_id = p_workspace and s.location_id = p_location and s.source_kind = 'lead'
    and not exists (
      select 1 from public.leads l join public.campaigns c on c.id = l.campaign_id and c.merchant_id = p_location
      where l.id = s.source_id and l.campaign_id = s.source_parent_id
        and l.first_name is not distinct from s.first_name and l.email is not distinct from s.email
        and l.created_at = s.source_at and isfinite(l.created_at) and btrim(l.id) <> ''
        and not exists (select 1 from public.archived_leads a where a.id = l.id)
    )
  )
$$;

-- Preserve the existing RPCs for callers without a proof. They can still
-- read their independent sources. Only this allowlisted dispatch can carry
-- the temporary proof into the existing statements and queue workers.
create function public.contacts_with_recovery_1098(p_operation text, p_args jsonb, p_proof jsonb)
returns jsonb language plpgsql volatile security definer set search_path = pg_catalog as $$
declare
  a record;
  p record;
  v_workspace text;
  v_location text;
  v_result jsonb;
begin
  perform set_config('okado.contacts_recovery_1098', '', true);
  perform set_config('okado.contacts_workspace_1098', '', true);
  perform set_config('okado.contacts_reconcile_1098', '', true);
  select * into a from jsonb_to_record(p_args) as x(
    p_user text, p_workspace text, p_location text, p_query text, p_page integer, p_limit integer,
    p_crm_verified boolean, p_anchor text, p_source text, p_marketing text, p_sort text,
    p_event text, p_loyalty_scope uuid, p_seed_limit integer, p_work_limit integer);
  select * into p from jsonb_to_record(p_proof) as x(
    generation uuid, revision bigint, receipt uuid, "expiresAt" timestamptz);

  v_workspace := a.p_workspace;
  v_location := a.p_location;
  if p_operation = 'tick' then
    select m.workspace_id into v_workspace from public.merchants m
      where m.id = v_location and m.location_status = 'active' for share;
  elsif p_operation = 'recover' then
    perform 1 from crm_source_recovery.checkpoint where singleton for share;
    select b.workspace_id, b.location_id into v_workspace, v_location
    from public.contacts_projection_bootstrap_1091 b
    join public.merchants m on m.id = b.location_id and m.workspace_id = b.workspace_id and m.location_status = 'active'
    where crm_source_recovery.segment_state(b.workspace_id,'leads',p.generation,p.revision,p.receipt,p."expiresAt") = 'ready'
    order by b.scan_complete and not public.contacts_projection_manual_needs_work_1091(b.workspace_id,b.location_id),
      b.updated_at,b.workspace_id,b.location_id
    for update of b skip locked limit 1;
    if not found then return jsonb_build_object('status','idle'); end if;
  end if;

  if crm_source_recovery.segment_state(v_workspace, 'leads', p.generation, p.revision, p.receipt, p."expiresAt") = 'ready' then
    if crm_source_recovery.lock_segment(v_workspace, 'leads', p.generation, p.revision, p.receipt, p."expiresAt") = 'ready' then
      perform set_config('okado.contacts_recovery_1098', p_proof::text, true);
      perform set_config('okado.contacts_workspace_1098', v_workspace, true);
      if p_operation = 'recover' then perform set_config('okado.contacts_reconcile_1098', 'on', true); end if;
    end if;
  end if;

  case p_operation
    when 'history' then
      v_result := public.contacts_history_list_1091(a.p_user,a.p_workspace,a.p_location,a.p_query,a.p_page,a.p_limit,
        a.p_crm_verified,a.p_anchor,a.p_source,a.p_marketing,a.p_sort);
    when 'detail' then
      v_result := public.contacts_history_detail_b2(a.p_user,a.p_workspace,a.p_location,a.p_page,a.p_limit,
        a.p_crm_verified,a.p_anchor,a.p_event,a.p_loyalty_scope);
    when 'projection' then
      v_result := public.contacts_projection_b1_list_1091(a.p_user,a.p_workspace,a.p_location,a.p_query,a.p_page,a.p_limit,
        a.p_source,a.p_marketing,a.p_sort);
    when 'loyalty_projection' then
      v_result := public.contacts_projection_b2_list_1091(a.p_user,a.p_workspace,a.p_location,a.p_query,a.p_page,a.p_limit,
        a.p_source,a.p_marketing,a.p_sort,a.p_loyalty_scope);
    when 'tick', 'recover' then
      v_result := public.contacts_projection_tick_1091(v_location,a.p_seed_limit,a.p_work_limit);
    else raise exception 'Unknown contacts recovery operation';
  end case;

  perform set_config('okado.contacts_recovery_1098', '', true);
  perform set_config('okado.contacts_workspace_1098', '', true);
  perform set_config('okado.contacts_reconcile_1098', '', true);
  if p_operation not in ('tick','recover') and p."expiresAt" <= clock_timestamp() then return null; end if;
  return v_result;
end
$$;

revoke all on function crm_source_recovery.contacts_covered(text) from public, anon, authenticated, service_role;
revoke all on function public.contacts_with_recovery_1098(text, jsonb, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.contacts_with_recovery_1098(text, jsonb, jsonb) to service_role;

create or replace function public.contacts_history_is_projection_1091(p_contact uuid)
returns boolean language plpgsql stable set search_path = pg_catalog as $body$
declare found_projection boolean;
begin
  -- In a pilot detail, imports and legacy CRM records cannot join a manual
  -- contact by address. Card-only reads use their independent exact link.
  if current_setting('okado.contacts_pilot_manual_detail_1098', true) = 'on'
    and not exists(select 1 from public.crm_contacts where id=p_contact and source='manual') then return true; end if;
  if to_regclass('public.crm_history_links_1038') is null then return false; end if;
  execute 'select exists(select 1 from public.crm_history_links_1038 where contact_id = $1)'
    into found_projection using p_contact;
  return found_projection;
end $body$;
-- Isolated one-site pilot. Existing B2 RPCs recheck row and operation rights.
-- A pilot call never accepts or inherits evidence for historical participations.
create function public.contacts_pilot_1098(p_operation text, p_scope uuid, p_args jsonb)
returns jsonb language plpgsql volatile security definer set search_path = pg_catalog as $$
declare
  a record;
  v_result jsonb;
  v_previous_recovery text;
  v_previous_workspace text;
  v_previous_manual_detail text;
begin
  select * into a from jsonb_to_record(p_args) as x(
    p_user text, p_workspace text, p_location text, p_query text, p_page integer, p_limit integer,
    p_anchor text, p_source text, p_marketing text, p_sort text, p_event text, p_loyalty_scope uuid,
    p_request uuid, p_contact uuid, p_point uuid, p_revision integer, p_email text,
    p_first_name text, p_last_name text, p_confirm_split boolean);
  perform 1 from public.merchant_workspace_memberships m
    join public.merchants l on l.id=a.p_location and l.workspace_id=m.workspace_id and l.location_status='active'
    join public.merchant_membership_locations ml on ml.membership_id=m.id and ml.merchant_id=l.id
    where m.merchant_user_id=a.p_user and m.workspace_id=a.p_workspace and m.status='active'
      and m.role in ('owner','admin','manager') for share of m,l,ml;
  if not found then return null; end if;

  perform 1 from public.customer_scopes sc where sc.id=p_scope and sc.workspace_id=a.p_workspace
    and sc.status='active' for update;
  if not found then return null; end if;
  perform 1 from public.customer_scope_locations sl
    where sl.workspace_id=a.p_workspace and (sl.location_id=a.p_location or sl.scope_id=p_scope) for share;
  if not exists (
    select 1 from public.customer_scope_locations sl where sl.workspace_id=a.p_workspace and sl.scope_id=p_scope
      and sl.location_id=a.p_location and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now())
  ) or exists (
    select 1 from public.customer_scope_locations sl where sl.workspace_id=a.p_workspace and sl.scope_id=p_scope
      and sl.location_id<>a.p_location
  ) or (select count(*) from public.customer_scope_locations sl where sl.workspace_id=a.p_workspace
      and sl.location_id=a.p_location and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now()))<>1
  then return null; end if;
  if a.p_loyalty_scope is distinct from p_scope then a.p_loyalty_scope := null; end if;
  if p_operation='list' and a.p_limit not between 1 and 100 then return null; end if;
  if p_operation='detail' and not coalesce(starts_with(a.p_anchor,'crm:'), false) then return null; end if;

  -- The hosted SQL owner cannot store custom settings in CREATE FUNCTION.
  v_previous_recovery := current_setting('okado.contacts_recovery_1098', true);
  v_previous_workspace := current_setting('okado.contacts_workspace_1098', true);
  v_previous_manual_detail := current_setting('okado.contacts_pilot_manual_detail_1098', true);
  perform set_config('okado.contacts_recovery_1098', '', true);
  perform set_config('okado.contacts_workspace_1098', '', true);
  perform set_config('okado.contacts_pilot_manual_detail_1098', '', true);

  case p_operation
    when 'list' then
      v_result := public.contacts_projection_b2_list_1091(a.p_user,a.p_workspace,a.p_location,a.p_query,a.p_page,a.p_limit,
        case when a.p_source='import' then 'game' else a.p_source end,a.p_marketing,a.p_sort,a.p_loyalty_scope);
    when 'detail' then
      perform set_config('okado.contacts_pilot_manual_detail_1098', 'on', true);
      v_result := public.contacts_history_detail_b2(a.p_user,a.p_workspace,a.p_location,a.p_page,a.p_limit,
        true,a.p_anchor,a.p_event,a.p_loyalty_scope);
    when 'card' then
      v_result := public.contacts_loyalty_card_b2(a.p_user,a.p_workspace,a.p_location,p_scope,a.p_contact,a.p_page,a.p_limit);
    when 'editor' then
      v_result := public.contacts_manual_editor_b2(a.p_user,a.p_workspace,a.p_location,p_scope,a.p_contact,a.p_point);
    when 'save' then
      v_result := public.contacts_manual_save_b2(a.p_user,a.p_workspace,a.p_location,p_scope,a.p_request,
        a.p_contact,a.p_point,a.p_revision,a.p_email,a.p_first_name,a.p_last_name,a.p_confirm_split);
    else raise exception 'Unknown Contacts pilot operation';
  end case;
  perform set_config('okado.contacts_recovery_1098', v_previous_recovery, true);
  perform set_config('okado.contacts_workspace_1098', v_previous_workspace, true);
  perform set_config('okado.contacts_pilot_manual_detail_1098', v_previous_manual_detail, true);
  return v_result;
end
$$;
revoke all on function public.contacts_pilot_1098(text,uuid,jsonb) from public, anon, authenticated, service_role;
grant execute on function public.contacts_pilot_1098(text,uuid,jsonb) to service_role;

-- Used after a legacy read and before publication. The server captures the
-- proof before issuing the read and must reuse that proof for this check.
create function public.crm_legacy_history_available_1098(p_location text, p_configured boolean, p_proof jsonb)
returns boolean language sql stable security definer set search_path = pg_catalog as $$
  select case when p_configured is false and not c.armed then true
    else exists (
      select 1 from public.merchants m
      cross join jsonb_to_record(p_proof) as p(generation uuid, revision bigint, receipt uuid, "expiresAt" timestamptz)
      where m.id = p_location
        and crm_source_recovery.segment_state(m.workspace_id,'leads',p.generation,p.revision,p.receipt,p."expiresAt") = 'ready'
    ) end
  from crm_source_recovery.checkpoint c where c.singleton
$$;
revoke all on function public.crm_legacy_history_available_1098(text, boolean, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.crm_legacy_history_available_1098(text, boolean, jsonb) to service_role;

create or replace function public.contacts_projection_ingest_lead_1091()
returns text language plpgsql security definer set search_path=pg_catalog,public as $$
declare item public.contacts_projection_pending_1091%rowtype; fact record; canonical text; has_fact boolean;
  changed_groups jsonb; entry record;
begin
  if public.contacts_history_erasure_unverified_1091() then return 'blocked'; end if;
  select q.* into item from public.contacts_projection_pending_1091 q
  where not exists (
    select 1 from public.campaigns c join public.merchants m on m.id=c.merchant_id
    where c.id=q.campaign_id and not crm_source_recovery.contacts_covered(m.workspace_id)
  ) and not exists (
    select 1 from public.contacts_projection_sources_1091 s
    where s.source_kind='lead' and s.source_id=q.lead_id
      and not crm_source_recovery.contacts_covered(s.workspace_id)
  )
  order by q.priority,q.queued_at,q.lead_id,q.campaign_id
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

create or replace function public.contacts_projection_ingest_manual_1091()
returns text language plpgsql security definer set search_path=pg_catalog,public as $$
declare item public.contacts_projection_crm_pending_1091%rowtype; changed jsonb; facts jsonb; entry record;
begin
  if public.contacts_history_erasure_unverified_1091() then return 'blocked'; end if;
  select q.* into item from public.contacts_projection_crm_pending_1091 q
  where not exists (
    select 1 from public.crm_contacts c where c.id=q.contact_id
      and not crm_source_recovery.contacts_covered(c.workspace_id)
  ) and not exists (
    select 1 from public.contacts_projection_sources_1091 s
    where s.source_kind='crm' and s.source_parent_id=q.contact_id::text
      and not crm_source_recovery.contacts_covered(s.workspace_id)
  )
  order by q.priority,q.queued_at,q.contact_id for update skip locked limit 1;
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

-- Discard source copies and their summaries in the same commit as the
-- confirmed erasure. Invalidate the affected bootstrap before exposure.
create index contacts_projection_source_erasure_1098 on public.contacts_projection_sources_1091
  (crm_source_recovery.source_key(source_id, source_at)) where source_kind = 'lead';

create function crm_source_recovery.discard_projected_sources()
returns trigger language plpgsql security definer set search_path = pg_catalog as $$
begin
  with removed as (
    delete from public.contacts_projection_sources_1091 s using recorded r
    where r.observed and s.source_kind = 'lead'
      and crm_source_recovery.source_key(s.source_id, s.source_at) = r.source_token
    returning s.workspace_id, s.location_id, s.group_key
  ), invalidated as (
    update public.contacts_projection_bootstrap_1091 b
      set cursor_id = null, scan_complete = false
      where exists (select 1 from removed r where (r.workspace_id,r.location_id)=(b.workspace_id,b.location_id))
  )
  delete from public.contacts_projection_groups_1091 g using removed r
    where (g.workspace_id,g.location_id,g.group_key) = (r.workspace_id,r.location_id,r.group_key);
  return null;
end
$$;
revoke all on function crm_source_recovery.discard_projected_sources() from public, anon, authenticated, service_role;
create trigger contacts_discard_erased_sources_1098 after update on crm_source_recovery.erasure
  referencing new table as recorded for each statement execute function crm_source_recovery.discard_projected_sources();
create or replace function public.contacts_projection_reconcile_1091(p_location text,p_limit integer)
returns integer language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare v_count integer;
begin
  if p_location is null or p_limit is null or p_limit not between 1 and 200 then raise exception 'Invalid projection reconciliation'; end if;
  -- The synchronous projection gate still checks for discrepancies. Leave the
  -- reconciliation scan to existing maintenance, outside routine event wakes.
  if current_setting('okado.contacts_reconcile_1098', true) is distinct from 'on' then return 0; end if;
  if public.contacts_history_erasure_unverified_1091() or not coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false) then return 0; end if;
  insert into public.contacts_projection_pending_1091(lead_id,campaign_id,priority)
  select s.source_id,s.source_parent_id,1 from public.contacts_projection_sources_1091 s
  left join public.leads l on l.id::text=s.source_id
  left join public.campaigns c on c.id=l.campaign_id and c.merchant_id=p_location
  left join crm_source_recovery.erasure erased on erased.observed
    and erased.source_token = crm_source_recovery.source_key(s.source_id,s.source_at)
  where s.location_id=p_location and s.source_kind='lead' and s.source_parent_id is not null
    and (l.id is null or c.id is null or l.campaign_id::text is distinct from s.source_parent_id
      or l.first_name is distinct from s.first_name or l.email is distinct from s.email or l.created_at is distinct from s.source_at
      or erased.source_token is not null or not isfinite(l.created_at) or btrim(l.id) = ''
      or exists(select 1 from public.archived_leads a where a.id=l.id))
  order by s.workspace_id,s.source_id limit p_limit on conflict(lead_id,campaign_id) do nothing;
  get diagnostics v_count=row_count;
  return v_count;
end $$;
do $contacts_install_guard$
declare failures text;
begin
  select string_agg(label, ', ' order by label) into failures
  from (values
  ('public.contacts_history_email_1091', ((select count(*)=1 and bool_and(p.pronargs=1 and md5(replace(p.prosrc, chr(13), ''))='9ae2ba845d683e9429b8c0689d215c47' and p.provolatile='i' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_history_email_1091'))),
  ('public.contacts_history_erasure_unverified_1091', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='80b703d6dccc5f33597c8b2709470eb7' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_history_erasure_unverified_1091'))),
  ('public.contacts_history_lead_visible_1091', ((select count(*)=1 and bool_and(p.pronargs=2 and md5(replace(p.prosrc, chr(13), ''))='e29dba1f2a35844dca9fe7a9e4c85378' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_history_lead_visible_1091'))),
  ('public.contacts_history_is_projection_1091', ((select count(*)=1 and bool_and(p.pronargs=1 and md5(replace(p.prosrc, chr(13), ''))='9a0bcc44aebbf84bed74f725abe16c27' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_history_is_projection_1091'))),
  ('public.contacts_history_manual_visible_1091', ((select count(*)=1 and bool_and(p.pronargs=3 and md5(replace(p.prosrc, chr(13), ''))='983e74bbb2dd7396547ba3b276f9d192' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_history_manual_visible_1091'))),
  ('public.contacts_history_list_1091', ((select count(*)=1 and bool_and(p.pronargs=11 and md5(replace(p.prosrc, chr(13), ''))='27f8ce104c49f6f7336d133c03fd23ca' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_history_list_1091'))),
  ('public.contacts_projection_enqueue_1091', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='cd3d47e25bfd85747523c98e5f2a064e' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_enqueue_1091'))),
  ('public.contacts_projection_seed_leads_1091', ((select count(*)=1 and bool_and(p.pronargs=3 and md5(replace(p.prosrc, chr(13), ''))='830fe24071c2a665f4ecf3749de2be61' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_seed_leads_1091'))),
  ('public.contacts_projection_refresh_lead_group_1091', ((select count(*)=1 and bool_and(p.pronargs=3 and md5(replace(p.prosrc, chr(13), ''))='19fe74257fd994c23ae25824364b441d' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_refresh_lead_group_1091'))),
  ('public.contacts_projection_ingest_lead_1091', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='d0d669027a2e9225082e46e2ab45b32f' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_ingest_lead_1091'))),
  ('public.contacts_projection_readiness_1091', ((select count(*)=1 and bool_and(p.pronargs=2 and md5(replace(p.prosrc, chr(13), ''))='8ceac903f4d30655e8245f2a95c2d4a7' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_readiness_1091'))),
  ('public.contacts_projection_bootstrap_complete_1091', ((select count(*)=1 and bool_and(p.pronargs=2 and md5(replace(p.prosrc, chr(13), ''))='8f60e992cc5c6a440e8849df63177aa2' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_bootstrap_complete_1091'))),
  ('public.contacts_projection_leads_current_1091', ((select count(*)=1 and bool_and(p.pronargs=2 and md5(replace(p.prosrc, chr(13), ''))='c623c8c983eed5d67ad65730ba6df44a' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_leads_current_1091'))),
  ('public.contacts_projection_list_1091', ((select count(*)=1 and bool_and(p.pronargs=6 and md5(replace(p.prosrc, chr(13), ''))='81fb94704f2748d91526e0f91965a021' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_list_1091'))),
  ('public.contacts_loyalty_summary_1091', ((select count(*)=1 and bool_and(p.pronargs=5 and md5(replace(p.prosrc, chr(13), ''))='b0a5b9a1a98ddb28b634c5e54a5bdacb' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_loyalty_summary_1091'))),
  ('public.contacts_projection_reconcile_1091', ((select count(*)=1 and bool_and(p.pronargs=2 and md5(replace(p.prosrc, chr(13), ''))='5d02a8d4ca3ff5da3464000ff485da8a' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_reconcile_1091'))),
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
  ('public.contacts_projection_ingest_manual_1091', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='41faac0cdee592161586d5c81fe2f968' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_ingest_manual_1091'))),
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
  ('crm_source_recovery.source_key', ((select count(*)=1 and bool_and(p.pronargs=2 and md5(replace(p.prosrc, chr(13), ''))='0efa62b1db421430968fe68951d33fec' and p.provolatile='i' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='source_key'))),
  ('crm_source_recovery.segment_state', ((select count(*)=1 and bool_and(p.pronargs=6 and md5(replace(p.prosrc, chr(13), ''))='db839b10fce42fec044fbe85bec6b669' and p.provolatile='s' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='segment_state'))),
  ('crm_source_recovery.source_erased', ((select count(*)=1 and bool_and(p.pronargs=1 and md5(replace(p.prosrc, chr(13), ''))='0cbd984bda15832544ce6b81eed99ae2' and p.provolatile='s' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='source_erased'))),
  ('crm_source_recovery.lock_segment', ((select count(*)=1 and bool_and(p.pronargs=6 and md5(replace(p.prosrc, chr(13), ''))='548911303d2756e88fa67322507c5472' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='lock_segment'))),
  ('crm_source_recovery.stage_erasure', ((select count(*)=1 and bool_and(p.pronargs=5 and md5(replace(p.prosrc, chr(13), ''))='7b889a4515be832c4cfd15227ad9b106' and p.provolatile='v' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='stage_erasure'))),
  ('crm_source_recovery.verify_erasure', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='e28d890cf0b5fa73ed32bd97ba43013c' and p.provolatile='v' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='verify_erasure'))),
  ('crm_source_recovery.confirm_restored_absence', ((select count(*)=1 and bool_and(p.pronargs=1 and md5(replace(p.prosrc, chr(13), ''))='c73fd672102dfab9aafd5e1ae4ac435d' and p.provolatile='v' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='confirm_restored_absence'))),
  ('crm_source_recovery.guard_source', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='f90fec37e67031847591f8a00bd1bd0a' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='guard_source'))),
  ('public.delete_empty_campaign_1098', ((select count(*)=1 and bool_and(p.pronargs=2 and md5(replace(p.prosrc, chr(13), ''))='85f2625e66cc43dd7d66261eff7acb7a' and p.provolatile='v' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='delete_empty_campaign_1098'))),
  ('crm_source_recovery.contacts_covered', ((select count(*)=1 and bool_and(p.pronargs=1 and md5(replace(p.prosrc, chr(13), ''))='2b72a1d25eee2e3a71da7ac469b61064' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='contacts_covered'))),
  ('public.contacts_with_recovery_1098', ((select count(*)=1 and bool_and(p.pronargs=3 and md5(replace(p.prosrc, chr(13), ''))='92bc5f109da45c66909963ac31282155' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_with_recovery_1098'))),
  ('public.contacts_pilot_1098', ((select count(*)=1 and bool_and(p.pronargs=3 and md5(replace(p.prosrc, chr(13), ''))='f1316da22d3c17f6d8b160dedbf5ee4f' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_pilot_1098'))),
  ('public.crm_legacy_history_available_1098', ((select count(*)=1 and bool_and(p.pronargs=3 and md5(replace(p.prosrc, chr(13), ''))='37df5077c1290b7520c3b29a8310f6a7' and p.provolatile='s' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='crm_legacy_history_available_1098'))),
  ('crm_source_recovery.discard_projected_sources', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='dc0bff14e79f1ac27a6805052a200df1' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='discard_projected_sources'))),
  ('public.contacts_projection_capture_1091', (exists(select 1 from pg_class c where c.oid=to_regclass('public.contacts_projection_capture_1091') and c.relkind='r' and c.relrowsecurity and not has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('service_role', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')))),
  ('public.contacts_projection_pending_1091', (exists(select 1 from pg_class c where c.oid=to_regclass('public.contacts_projection_pending_1091') and c.relkind='r' and c.relrowsecurity and not has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('service_role', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')))),
  ('public.contacts_projection_groups_1091', (exists(select 1 from pg_class c where c.oid=to_regclass('public.contacts_projection_groups_1091') and c.relkind='r' and c.relrowsecurity and not has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('service_role', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')))),
  ('public.contacts_projection_sources_1091', (exists(select 1 from pg_class c where c.oid=to_regclass('public.contacts_projection_sources_1091') and c.relkind='r' and c.relrowsecurity and not has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('service_role', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')))),
  ('public.contacts_projection_receipts_1091', (exists(select 1 from pg_class c where c.oid=to_regclass('public.contacts_projection_receipts_1091') and c.relkind='r' and c.relrowsecurity and not has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('service_role', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')))),
  ('public.contacts_projection_state_1091', (exists(select 1 from pg_class c where c.oid=to_regclass('public.contacts_projection_state_1091') and c.relkind='r' and c.relrowsecurity and not has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('service_role', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')))),
  ('public.contacts_projection_bootstrap_1091', (exists(select 1 from pg_class c where c.oid=to_regclass('public.contacts_projection_bootstrap_1091') and c.relkind='r' and c.relrowsecurity and not has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('service_role', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')))),
  ('public.contacts_projection_crm_pending_1091', (exists(select 1 from pg_class c where c.oid=to_regclass('public.contacts_projection_crm_pending_1091') and c.relkind='r' and c.relrowsecurity and not has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('service_role', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')))),
  ('public.contacts_manual_receipts_b2', (exists(select 1 from pg_class c where c.oid=to_regclass('public.contacts_manual_receipts_b2') and c.relkind='r' and c.relrowsecurity and not has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('service_role', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')))),
  ('crm_source_recovery.checkpoint', (exists(select 1 from pg_class c where c.oid=to_regclass('crm_source_recovery.checkpoint') and c.relkind='r' and c.relrowsecurity and not has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('service_role', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')))),
  ('crm_source_recovery.coverage', (exists(select 1 from pg_class c where c.oid=to_regclass('crm_source_recovery.coverage') and c.relkind='r' and c.relrowsecurity and not has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('service_role', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')))),
  ('crm_source_recovery.operation', (exists(select 1 from pg_class c where c.oid=to_regclass('crm_source_recovery.operation') and c.relkind='r' and c.relrowsecurity and not has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('service_role', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')))),
  ('crm_source_recovery.erasure', (exists(select 1 from pg_class c where c.oid=to_regclass('crm_source_recovery.erasure') and c.relkind='r' and c.relrowsecurity and not has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('service_role', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')))),
  ('public.contacts_projection_revision_1091', (exists(select 1 from pg_class c where c.oid=to_regclass('public.contacts_projection_revision_1091') and c.relkind='S' and not has_sequence_privilege('anon', c.oid, 'USAGE,SELECT,UPDATE') and not has_sequence_privilege('authenticated', c.oid, 'USAGE,SELECT,UPDATE') and not has_sequence_privilege('service_role', c.oid, 'USAGE,SELECT,UPDATE')))),
  ('public.contacts_projection_pending_order_1091', (exists(select 1 from pg_index where indexrelid=to_regclass('public.contacts_projection_pending_order_1091') and indisready and indisvalid))),
  ('public.contacts_projection_groups_recent_1091', (exists(select 1 from pg_index where indexrelid=to_regclass('public.contacts_projection_groups_recent_1091') and indisready and indisvalid))),
  ('public.contacts_projection_groups_name_1091', (exists(select 1 from pg_index where indexrelid=to_regclass('public.contacts_projection_groups_name_1091') and indisready and indisvalid))),
  ('public.contacts_projection_sources_group_1091', (exists(select 1 from pg_index where indexrelid=to_regclass('public.contacts_projection_sources_group_1091') and indisready and indisvalid))),
  ('public.contacts_projection_sources_lead_1091', (exists(select 1 from pg_index where indexrelid=to_regclass('public.contacts_projection_sources_lead_1091') and indisready and indisvalid))),
  ('public.contacts_projection_event_session_1091', (exists(select 1 from pg_index where indexrelid=to_regclass('public.contacts_projection_event_session_1091') and indisready and indisvalid))),
  ('public.contacts_leads_address_b2', (exists(select 1 from pg_index where indexrelid=to_regclass('public.contacts_leads_address_b2') and indisready and indisvalid))),
  ('public.contacts_crm_address_b2', (exists(select 1 from pg_index where indexrelid=to_regclass('public.contacts_crm_address_b2') and indisready and indisvalid))),
  ('crm_source_recovery.erasure_operation_id_idx', (exists(select 1 from pg_index where indexrelid=to_regclass('crm_source_recovery.erasure_operation_id_idx') and indisready and indisvalid))),
  ('public.contacts_projection_source_erasure_1098', (exists(select 1 from pg_index where indexrelid=to_regclass('public.contacts_projection_source_erasure_1098') and indisready and indisvalid))),
  ('public.leads.contacts_projection_enqueue_1091', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.leads') and tgname='contacts_projection_enqueue_1091' and tgenabled='O' and not tgisinternal and tgtype=29 and tginitdeferred=false and tgfoid=to_regprocedure('public.contacts_projection_enqueue_1091()')))),
  ('public.campaign_events.contacts_projection_capture_event_1091', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.campaign_events') and tgname='contacts_projection_capture_event_1091' and tgenabled='O' and not tgisinternal and tgtype=29 and tginitdeferred=false and tgfoid=to_regprocedure('public.contacts_projection_capture_event_1091()')))),
  ('public.archived_leads.contacts_projection_capture_archive_1091', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.archived_leads') and tgname='contacts_projection_capture_archive_1091' and tgenabled='O' and not tgisinternal and tgtype=29 and tginitdeferred=false and tgfoid=to_regprocedure('public.contacts_projection_capture_archive_1091()')))),
  ('public.contacts_projection_capture_1091.contacts_projection_capture_transition_1091', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.contacts_projection_capture_1091') and tgname='contacts_projection_capture_transition_1091' and tgenabled='O' and not tgisinternal and tgtype=17 and tginitdeferred=false and tgfoid=to_regprocedure('public.contacts_projection_capture_transition_1091()')))),
  ('public.campaigns.contacts_projection_campaign_move_1091', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.campaigns') and tgname='contacts_projection_campaign_move_1091' and tgenabled='O' and not tgisinternal and tgtype=17 and tginitdeferred=false and tgfoid=to_regprocedure('public.contacts_projection_campaign_move_1091()')))),
  ('public.crm_contacts.contacts_projection_capture_crm_1091', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.crm_contacts') and tgname='contacts_projection_capture_crm_1091' and tgenabled='O' and not tgisinternal and tgtype=29 and tginitdeferred=false and tgfoid=to_regprocedure('public.contacts_projection_capture_crm_1091()')))),
  ('public.crm_contact_points.contacts_projection_capture_crm_1091', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.crm_contact_points') and tgname='contacts_projection_capture_crm_1091' and tgenabled='O' and not tgisinternal and tgtype=29 and tginitdeferred=false and tgfoid=to_regprocedure('public.contacts_projection_capture_crm_1091()')))),
  ('public.contacts_projection_capture_1091.contacts_projection_reset_manual_1091', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.contacts_projection_capture_1091') and tgname='contacts_projection_reset_manual_1091' and tgenabled='O' and not tgisinternal and tgtype=17 and tginitdeferred=false and tgfoid=to_regprocedure('public.contacts_projection_reset_manual_1091()')))),
  ('crm_source_recovery.operation.verify_erasure', (exists(select 1 from pg_trigger where tgrelid=to_regclass('crm_source_recovery.operation') and tgname='verify_erasure' and tgenabled='O' and not tgisinternal and tgtype=5 and tginitdeferred=true and tgfoid=to_regprocedure('crm_source_recovery.verify_erasure()')))),
  ('public.leads.crm_guard_lead_delete', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.leads') and tgname='crm_guard_lead_delete' and tgenabled='O' and not tgisinternal and tgtype=9 and tginitdeferred=false and tgfoid=to_regprocedure('crm_source_recovery.guard_source()')))),
  ('public.archived_leads.crm_guard_archive_delete', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.archived_leads') and tgname='crm_guard_archive_delete' and tgenabled='O' and not tgisinternal and tgtype=9 and tginitdeferred=false and tgfoid=to_regprocedure('crm_source_recovery.guard_source()')))),
  ('public.leads.crm_guard_lead_provenance', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.leads') and tgname='crm_guard_lead_provenance' and tgenabled='O' and not tgisinternal and tgtype=19 and tginitdeferred=false and tgfoid=to_regprocedure('crm_source_recovery.guard_source()')))),
  ('public.archived_leads.crm_guard_archive_provenance', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.archived_leads') and tgname='crm_guard_archive_provenance' and tgenabled='O' and not tgisinternal and tgtype=19 and tginitdeferred=false and tgfoid=to_regprocedure('crm_source_recovery.guard_source()')))),
  ('public.leads.crm_guard_lead_truncate', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.leads') and tgname='crm_guard_lead_truncate' and tgenabled='O' and not tgisinternal and tgtype=34 and tginitdeferred=false and tgfoid=to_regprocedure('crm_source_recovery.guard_source()')))),
  ('public.archived_leads.crm_guard_archive_truncate', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.archived_leads') and tgname='crm_guard_archive_truncate' and tgenabled='O' and not tgisinternal and tgtype=34 and tginitdeferred=false and tgfoid=to_regprocedure('crm_source_recovery.guard_source()')))),
  ('crm_source_recovery.erasure.contacts_discard_erased_sources_1098', (exists(select 1 from pg_trigger where tgrelid=to_regclass('crm_source_recovery.erasure') and tgname='contacts_discard_erased_sources_1098' and tgenabled='O' and not tgisinternal and tgtype=16 and tginitdeferred=false and tgfoid=to_regprocedure('crm_source_recovery.discard_projected_sources()')))),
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
  ('aucune adresse retirée', (not exists(select 1 from public.crm_contact_points where kind='retired_email'))),
  ('schema privé', (has_schema_privilege('service_role','crm_source_recovery','USAGE') and not has_schema_privilege('service_role','crm_source_recovery','CREATE') and not has_schema_privilege('anon','crm_source_recovery','USAGE,CREATE') and not has_schema_privilege('authenticated','crm_source_recovery','USAGE,CREATE'))),
  ('checkpoint désarmé et suspendu', ((select count(*)=1 and bool_and(singleton and not armed and suspended and revision=0) from crm_source_recovery.checkpoint))),
  ('journal coverage vide', (not exists(select 1 from crm_source_recovery.coverage))),
  ('journal operation vide', (not exists(select 1 from crm_source_recovery.operation))),
  ('journal erasure vide', (not exists(select 1 from crm_source_recovery.erasure))),
  ('Résultats hérité autorisé', (public.crm_legacy_history_available_1098('absent', false, null) is true)),
  ('participations Contacts fermées', (public.contacts_history_erasure_unverified_1091() is true))
  ) checked(label, ok) where ok is distinct from true;
  if failures is not null then raise exception 'Postcontrôle chantier C — %', failures; end if;
end
$contacts_install_guard$;
commit;
