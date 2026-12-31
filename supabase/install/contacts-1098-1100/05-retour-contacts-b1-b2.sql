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
  ('public.contacts_projection_capture_1091.contacts_projection_reset_manual_1091', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.contacts_projection_capture_1091') and tgname='contacts_projection_reset_manual_1091' and tgenabled='O' and not tgisinternal and tgtype=17 and tginitdeferred=false and tgfoid=to_regprocedure('public.contacts_projection_reset_manual_1091()'))))
  ) checked(label, ok) where ok is distinct from true;
  if failures is not null then raise exception 'Retour Contacts B1 et B2 réservé à une livraison inactive — %', failures; end if;
end
$contacts_install_guard$;

-- supabase/rollback/20261230111000_contacts_loyalty_reader_b2.sql
-- SHA-256 LF 8dcb1247bb15e12f972321c0cdc697dedb93dfb41ab8a10da597685ce955a8c4
set local search_path=pg_catalog,public;

-- Only derived readers and indexes are removed. The loyalty ledger and
-- Contacts editor records remain available to their existing readers.
drop function public.contacts_history_detail_b2(text,text,text,integer,integer,boolean,text,text,uuid);
drop function public.contacts_projection_b2_list_1091(text,text,text,text,integer,integer,text,text,text,uuid);
drop function public.contacts_loyalty_card_b2(text,text,text,uuid,uuid,integer,integer);
drop function public.contacts_loyalty_activity_b2(text,text,uuid,uuid,timestamptz);
drop function public.contacts_loyalty_programs_b2(text,text,uuid,uuid);
drop function public.contacts_loyalty_facts_b2(text,text,uuid,uuid);
drop function public.contacts_loyalty_access_b2(text,text,text,uuid);
drop index public.contacts_crm_address_b2;
drop index public.contacts_leads_address_b2;


-- supabase/rollback/20261230110000_contacts_manual_editor_b2.sql
-- SHA-256 LF e5133628a3ec2a12870a739d8a801f336fd98d7cbbb487e78a81ebae58124401
set local search_path=pg_catalog,public;

-- Refuse destructive rollback if the editor has written any business data.
do $$
begin
  if exists(select 1 from public.contacts_manual_receipts_b2)
    or exists(select 1 from public.crm_contacts where manual_revision<>0 or manual_first_name is not null or manual_last_name is not null)
    or exists(select 1 from public.crm_contact_points where kind='retired_email') then
    raise exception 'Contacts editor contains data. Keep the migration and disable the application path.';
  end if;
end $$;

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
      (array_agg(btrim(first_name) order by source_at desc,source_id desc) filter(where length(btrim(coalesce(first_name,'')))>0))[1],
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

create or replace function public.contacts_projection_b1_list_1091(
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

drop function public.contacts_manual_save_b2(text,text,text,uuid,uuid,uuid,uuid,integer,text,text,text,boolean);
drop function public.contacts_manual_editor_b2(text,text,text,uuid,uuid,uuid);
drop function public.contacts_manual_access_b2(text,text,text,uuid);
drop table public.contacts_manual_receipts_b2;
alter table public.crm_contact_points drop constraint crm_contact_points_kind_check;
alter table public.crm_contact_points add constraint crm_contact_points_kind_check check (kind='email');
alter table public.crm_contacts drop column manual_first_name,drop column manual_last_name,drop column manual_revision;


-- supabase/rollback/20261230010000_contacts_projection_b1_list_1091.sql
-- SHA-256 LF 19b47c83a74380320de79f2e50195f01432a0b68bcc2ec9d15b79e7c23774359
drop function public.contacts_projection_b1_list_1091(text,text,text,text,integer,integer,text,text,text);


-- supabase/rollback/20261229290000_contacts_projection_crm_queue_1091.sql
-- SHA-256 LF 6ab0e09a19fdb79046451d2df00c816626a5d745bf3182000b84f1c063ee0967
do $$ begin
  if exists(select 1 from public.contacts_projection_capture_1091 where enabled)
    or exists(select 1 from public.contacts_projection_crm_pending_1091)
    or exists(select 1 from public.contacts_projection_sources_1091 where source_kind='crm') then
    raise exception 'Stop capture and reconcile CRM changes before rollback';
  end if;
end $$;
drop trigger contacts_projection_reset_manual_1091 on public.contacts_projection_capture_1091;
drop function public.contacts_projection_reset_manual_1091();
create or replace function public.contacts_projection_tick_manual_1091(text,integer,integer)
returns jsonb language sql volatile set search_path=pg_catalog as $$ select '{"seeded":0,"processed":0}'::jsonb $$;
create or replace function public.contacts_projection_manual_needs_work_1091(text,text)
returns boolean language sql stable set search_path=pg_catalog as $$ select false $$;
alter table public.contacts_projection_bootstrap_1091 drop column manual_complete, drop column manual_cursor;
drop trigger contacts_projection_capture_crm_1091 on public.crm_contact_points;
drop trigger contacts_projection_capture_crm_1091 on public.crm_contacts;
drop function public.contacts_projection_capture_crm_1091();
drop function public.contacts_projection_seed_manual_1091(text,text,integer);
drop function public.contacts_projection_ingest_manual_1091();
drop function public.contacts_projection_queue_crm_id_1091(uuid);
drop function public.contacts_projection_manual_facts_1091(text,uuid);
drop index public.contacts_projection_crm_parent_1091;
drop table public.contacts_projection_crm_pending_1091;


-- supabase/rollback/20261229280000_contacts_projection_reconcile_1091.sql
-- SHA-256 LF e87fea9e9af9f4bce1390a07d50d63ab8211bed67f647d9a93f4606ac13ca125
do $$ begin
  if coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false)
    or exists(select 1 from public.contacts_projection_pending_1091) then
    raise exception 'Stop capture and reconcile projection queue before rollback';
  end if;
end $$;
drop trigger contacts_projection_campaign_move_1091 on public.campaigns;
drop trigger contacts_projection_capture_transition_1091 on public.contacts_projection_capture_1091;
drop function public.contacts_projection_campaign_move_1091();
drop function public.contacts_projection_capture_transition_1091();
create or replace function public.contacts_projection_reconcile_1091(p_location text,p_limit integer)
returns integer language sql stable set search_path=pg_catalog as $$ select 0 $$;


-- supabase/rollback/20261229270000_contacts_projection_event_capture_1091.sql
-- SHA-256 LF 913fc95984773ee9d18953f112b3ce00f59746083e2c14e111dd5994da0039b9
do $$ begin
  if coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false)
    or exists(select 1 from public.contacts_projection_pending_1091) then
    raise exception 'Stop capture and reconcile projection queue before rollback';
  end if;
end $$;
drop trigger contacts_projection_capture_archive_1091 on public.archived_leads;
drop trigger contacts_projection_capture_event_1091 on public.campaign_events;
drop function public.contacts_projection_capture_archive_1091();
drop function public.contacts_projection_enqueue_archived_source_1091(text);
drop function public.contacts_projection_capture_event_1091();
drop function public.contacts_projection_enqueue_event_sources_1091(text,text,text);
drop index public.contacts_projection_event_session_1091;


-- supabase/rollback/20261229260000_contacts_projection_wake_1091.sql
-- SHA-256 LF 42cb565feaae95560ea520a46705d1c8e72e0ca347e62e74c6b13ab0c821f964
do $$ begin
  if exists(select 1 from public.contacts_projection_bootstrap_1091) then
    raise exception 'Preserve projection checkpoints before rollback';
  end if;
end $$;
drop function public.contacts_projection_recover_1091(integer,integer);
drop function public.contacts_projection_tick_1091(text,integer,integer);
drop function public.contacts_projection_tick_manual_1091(text,integer,integer);
drop function public.contacts_projection_manual_needs_work_1091(text,text);
drop function public.contacts_projection_reconcile_1091(text,integer);
create or replace function public.contacts_projection_bootstrap_complete_1091(p_workspace text,p_location text)
returns boolean language sql stable set search_path=pg_catalog as $$ select false $$;
drop table public.contacts_projection_bootstrap_1091;


-- supabase/rollback/20261229250000_contacts_loyalty_summary_1091.sql
-- SHA-256 LF 9414eaac043bcec674e0c658aa8d77349cb523f55499e39390ca86adb997d7c4
drop function public.contacts_loyalty_summary_1091(uuid,text,text,uuid,uuid);


-- supabase/rollback/20261229240000_contacts_projection_reader_1091.sql
-- SHA-256 LF 8387c996b8d088d1d10ec2195db74a89121c29f1d3c866be82ddb4fc01672e9e
drop function public.contacts_projection_list_1091(text,text,text,text,integer,integer);
drop function public.contacts_projection_bootstrap_complete_1091(text,text);
drop function public.contacts_projection_leads_current_1091(text,text);
drop function public.contacts_projection_readiness_1091(text,text);


-- supabase/rollback/20261229230000_contacts_projection_lead_ingest_1091.sql
-- SHA-256 LF ab8db7cc3241342d1c146a8b1b48810e42a79c7a5b4df1c163ffce44c80657dd
do $$ begin
  if exists(select 1 from public.contacts_projection_sources_1091 where source_kind='lead')
    or exists(select 1 from public.contacts_projection_groups_1091) then
    raise exception 'Reconcile and preserve projected lead sources before rollback';
  end if;
end $$;
drop function public.contacts_projection_ingest_lead_1091();
drop function public.contacts_projection_refresh_lead_group_1091(text,text,text);
drop function public.contacts_projection_seed_leads_1091(text,text,integer);
alter table public.contacts_projection_sources_1091 drop column source_parent_id;


-- supabase/rollback/20261229220000_contacts_projection_storage_1091.sql
-- SHA-256 LF bf0745cfb81d2990c95439b4d4b32bec5e5ca010501860c2144b2a7e11917460
-- Never discard a projection, receipt or synchronization state implicitly.
do $body$
begin
  if exists(select 1 from public.contacts_projection_groups_1091)
    or exists(select 1 from public.contacts_projection_sources_1091)
    or exists(select 1 from public.contacts_projection_receipts_1091)
    or exists(select 1 from public.contacts_projection_state_1091) then
    raise exception 'Reconcile and preserve projection data before rollback';
  end if;
end $body$;
drop table public.contacts_projection_state_1091;
drop table public.contacts_projection_receipts_1091;
drop table public.contacts_projection_sources_1091;
drop table public.contacts_projection_groups_1091;


-- supabase/rollback/20261229210000_contacts_projection_queue_1091.sql
-- SHA-256 LF 86c1d37710c3d0c8bbbb222ba215f652265cd778cdaa5f780f2c47b158cb13f7
-- Operator must first stop capture and reconcile or deliberately preserve all
-- pending work. This rollback refuses to silently discard queued changes.
do $body$
begin
  if exists(select 1 from public.contacts_projection_capture_1091 where enabled)
    or exists(select 1 from public.contacts_projection_pending_1091) then
    raise exception 'Stop capture and reconcile the projection queue before rollback';
  end if;
end $body$;
drop trigger contacts_projection_enqueue_1091 on public.leads;
drop function public.contacts_projection_enqueue_1091();
drop table public.contacts_projection_pending_1091;
drop sequence public.contacts_projection_revision_1091;
drop table public.contacts_projection_capture_1091;


-- supabase/rollback/20261229190000_contacts_history_read_1091.sql
-- SHA-256 LF f7b0752a91017347b4013171c24cee47369ba31ff2f37d89f6e486ae3a9fe58f
-- Seulement après accord, retrait des appelants et arrêt des requêtes en vol.
-- DROP sans CASCADE refuse toute dépendance supplémentaire.

drop function public.contacts_history_list_1091(text,text,text,text,integer,integer,boolean,text,text,text,text);
drop function if exists public.contacts_history_manual_visible_1091(text,uuid,uuid);
drop function public.contacts_history_is_projection_1091(uuid);
drop function if exists public.contacts_history_lead_visible_1091(text,text);
drop function public.contacts_history_erasure_unverified_1091();
drop function public.contacts_history_email_1091(text);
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
  if failures is not null then raise exception 'Vérification après retour Contacts B1 et B2 — %', failures; end if;
end
$contacts_install_guard$;
commit;
