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
  ('public.contacts_history_pilot_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_history_pilot_1091'))),
  ('crm_source_recovery.source_tokens', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='source_tokens'))),
  ('crm_source_recovery.preserve_pregame_provenance', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='preserve_pregame_provenance'))),
  ('crm_source_recovery.plan_personal_data_purge', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='plan_personal_data_purge'))),
  ('crm_source_recovery.record_game_email_choice', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='record_game_email_choice'))),
  ('public.capture_pre_game_choice_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='capture_pre_game_choice_1091'))),
  ('public.finalize_draw_choice_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='finalize_draw_choice_1091'))),
  ('crm_source_recovery.copy_game_email_choice', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='copy_game_email_choice'))),
  ('crm_source_recovery.protect_game_email_choice', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='protect_game_email_choice'))),
  ('public.contacts_projection_pilot_location_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_pilot_location_1091'))),
  ('public.contacts_projection_confine_write_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_confine_write_1091'))),
  ('crm_source_recovery.contacts_initial_collection_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='contacts_initial_collection_1091'))),
  ('public.contacts_projection_pilot_work_1091', (not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_pilot_work_1091'))),
  ('public.archived_leads.crm_archive_game_email_choice_1091', (not exists(select 1 from pg_trigger where tgrelid=to_regclass('public.archived_leads') and tgname='crm_archive_game_email_choice_1091'))),
  ('public.leads.crm_protect_game_email_choice_1091', (not exists(select 1 from pg_trigger where tgrelid=to_regclass('public.leads') and tgname='crm_protect_game_email_choice_1091'))),
  ('public.archived_leads.crm_protect_game_email_choice_1091', (not exists(select 1 from pg_trigger where tgrelid=to_regclass('public.archived_leads') and tgname='crm_protect_game_email_choice_1091'))),
  ('public.contacts_projection_capture_1091.contacts_projection_pilot_config_1091', (not exists(select 1 from pg_trigger where tgrelid=to_regclass('public.contacts_projection_capture_1091') and tgname='contacts_projection_pilot_config_1091'))),
  ('public.contacts_projection_pending_1091.contacts_projection_pilot_queue_1091', (not exists(select 1 from pg_trigger where tgrelid=to_regclass('public.contacts_projection_pending_1091') and tgname='contacts_projection_pilot_queue_1091'))),
  ('public.contacts_projection_crm_pending_1091.contacts_projection_pilot_queue_1091', (not exists(select 1 from pg_trigger where tgrelid=to_regclass('public.contacts_projection_crm_pending_1091') and tgname='contacts_projection_pilot_queue_1091'))),
  ('public.contacts_projection_bootstrap_1091.contacts_projection_pilot_scope_1091', (not exists(select 1 from pg_trigger where tgrelid=to_regclass('public.contacts_projection_bootstrap_1091') and tgname='contacts_projection_pilot_scope_1091'))),
  ('public.contacts_projection_sources_1091.contacts_projection_pilot_scope_1091', (not exists(select 1 from pg_trigger where tgrelid=to_regclass('public.contacts_projection_sources_1091') and tgname='contacts_projection_pilot_scope_1091'))),
  ('public.contacts_projection_groups_1091.contacts_projection_pilot_scope_1091', (not exists(select 1 from pg_trigger where tgrelid=to_regclass('public.contacts_projection_groups_1091') and tgname='contacts_projection_pilot_scope_1091'))),
  ('Précontrôle du pilote', (not exists(select 1 from (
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
) checks(check_name,ok) order by check_name
) checks where ok is distinct from true)))
  ) checked(label, ok) where ok is distinct from true;
  if failures is not null then raise exception 'Le pilote supplémentaire doit être absent — %', failures; end if;
end
$contacts_install_guard$;

-- supabase/migrations/20261231230000_contacts_history_pilot_1091.sql
-- SHA-256 LF 83831ecd5bc9bbf64ad4d4454f119861f3bad90ab633f0e4c3c9f974076f21ea
-- Protect the pilot's scope and its recovery proof in the same transaction.
-- B2 still enforces the per-row rules and the journal still has the final say.
create function public.contacts_history_pilot_1091(p_operation text, p_scope uuid, p_args jsonb, p_proof jsonb)
returns jsonb language plpgsql volatile security definer set search_path = pg_catalog as $$
declare
  a record;
  result jsonb;
  previous_manual_detail text;
begin
  select * into a from jsonb_to_record(p_args) as x(
    p_user text, p_workspace text, p_location text, p_limit integer,
    p_source text, p_anchor text, p_loyalty_scope uuid);
  if (p_proof is not null and jsonb_typeof(p_proof) is distinct from 'object') or a.p_limit is null or a.p_limit not between 1 and 100
    or (p_operation = 'loyalty_projection' and not coalesce(a.p_source in ('all','game','manual','loyalty'), false))
    or (p_operation = 'detail' and not coalesce(starts_with(a.p_anchor,'legacy:') or starts_with(a.p_anchor,'crm:'), false))
    or not coalesce(p_operation in ('loyalty_projection','detail'), false)
  then return null; end if;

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

  previous_manual_detail := current_setting('okado.contacts_pilot_manual_detail_1098', true);
  perform set_config('okado.contacts_pilot_manual_detail_1098', case when p_operation='detail' then 'on' else '' end, true);
  result := public.contacts_with_recovery_1098(p_operation, p_args || jsonb_build_object(
    'p_crm_verified',true,'p_loyalty_scope',case when a.p_loyalty_scope=p_scope then p_scope end), p_proof);
  perform set_config('okado.contacts_pilot_manual_detail_1098', previous_manual_detail, true);
  if result->'authorized' is distinct from 'true'::jsonb or result->'historicalIncomplete' is distinct from 'false'::jsonb
    or (p_operation='loyalty_projection' and result->'ready' is distinct from 'true'::jsonb)
  then return null; end if;
  if p_operation='loyalty_projection' then
    -- This attests the evaluated snapshot of the current list only. Earlier
    -- first-seen dates cannot be certified from an incomplete timeline.
    result:=result||jsonb_build_object('projectionEvidence',jsonb_build_object(
      'workspaceId',a.p_workspace,'locationId',a.p_location,'scopeId',p_scope,
      'verifiedAt',statement_timestamp(),
      'game','complete','manual','complete',
      'loyalty',case when a.p_loyalty_scope is null then 'absent'
        when result->'loyaltyAvailable'='true'::jsonb then 'complete' else 'unavailable' end,
      'firstSeenFrom',null,'firstSeenUntil',null));
  end if;
  return result;
end
$$;
revoke all on function public.contacts_history_pilot_1091(text, uuid, jsonb, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.contacts_history_pilot_1091(text, uuid, jsonb, jsonb) to service_role;


-- supabase/migrations/20270101010000_crm_pregame_provenance_1091.sql
-- SHA-256 LF 24aaf3e4c89f67187750fee53a0f3a781c3c27511d2e4c7f353e22f881625830
set local lock_timeout = '5s';

lock table public.leads, public.archived_leads in access exclusive mode;
do $$
begin
  perform 1 from crm_source_recovery.checkpoint where singleton and not armed and suspended for update;
  if not found then raise exception 'Installation requires a suspended, disarmed source journal'; end if;
end $$;

-- Only an observed pre-game transition populates this column. The date
-- used by the game and by retention keeps its existing meaning.
alter table public.leads add column pre_game_collected_at timestamptz;
alter table public.archived_leads add column pre_game_collected_at timestamptz;
alter table public.archived_leads alter column status drop not null;

create function crm_source_recovery.source_tokens(p_id text, p_date timestamptz, p_collected_at timestamptz)
returns text[] language sql immutable set search_path = pg_catalog as $$
  select case when crm_source_recovery.source_key(p_id, p_date) is not null then
    case when p_collected_at is null or p_collected_at=p_date
      then array[crm_source_recovery.source_key(p_id,p_date)]
      else array[crm_source_recovery.source_key(p_id,p_date),crm_source_recovery.source_key(p_id,p_collected_at)]
    end
  end
$$;

create function crm_source_recovery.preserve_pregame_provenance()
returns trigger language plpgsql security definer set search_path = pg_catalog as $$
begin
  if tg_op='INSERT' then
    new.pre_game_collected_at := null;
    if tg_table_name='archived_leads' then
      select l.pre_game_collected_at into new.pre_game_collected_at from public.leads l
      where (l.id,l.campaign_id,l.created_at)=(new.id,new.campaign_id,new.original_created_at) for share;
    end if;
    return new;
  end if;
  if new.pre_game_collected_at is distinct from old.pre_game_collected_at then
    raise exception 'Source provenance is immutable';
  end if;
  if tg_table_name='archived_leads' then
    if (new.id,new.original_created_at) is distinct from (old.id,old.original_created_at) then
      raise exception 'Source provenance is immutable';
    end if;
    return new;
  end if;
  if (new.id,new.created_at) is not distinct from (old.id,old.created_at) then return new; end if;

  -- The only date transition is the pre-game finalizer consuming the same
  -- visit. The original source key survives and its tombstone still applies.
  perform 1 from crm_source_recovery.checkpoint where singleton for share;
  if new.id is distinct from old.id or new.campaign_id is distinct from old.campaign_id
    or new.contact_visit_id is distinct from old.contact_visit_id
    or old.contact_pending is distinct from true or new.contact_pending is distinct from false
    or old.pre_game_collected_at is not null or new.status is null or new.status not in ('lost','claimed')
    or new.created_at is distinct from timezone('utc', transaction_timestamp())::timestamptz
    or crm_source_recovery.source_erased(crm_source_recovery.source_key(old.id,old.created_at)) is distinct from false
    or not exists (
      select 1 from public.draw_sessions d where d.campaign_id=old.campaign_id and d.visit_id=old.contact_visit_id
        and d.status='pending' and d.prize_id is not distinct from new.prize_id
    )
  then raise exception 'Source provenance is immutable'; end if;
  new.pre_game_collected_at := old.created_at;
  return new;
end
$$;

drop trigger crm_guard_lead_provenance on public.leads;
drop trigger crm_guard_archive_provenance on public.archived_leads;
create trigger crm_guard_lead_provenance before insert or update of id,created_at,pre_game_collected_at on public.leads
  for each row execute function crm_source_recovery.preserve_pregame_provenance();
create trigger crm_guard_archive_provenance before insert or update of id,original_created_at,pre_game_collected_at on public.archived_leads
  for each row execute function crm_source_recovery.preserve_pregame_provenance();

revoke all on function crm_source_recovery.source_tokens(text,timestamptz,timestamptz),
  crm_source_recovery.preserve_pregame_provenance() from public, anon, authenticated, service_role;

-- The permanent delete and restore checks below require every version of
-- a source key in the same intent. A projection can contain either date.
create function crm_source_recovery.plan_personal_data_purge()
returns text[] language sql stable set search_path = pg_catalog as $$
  with cutoff as (select timezone('utc', now())::timestamptz as at),
  expired as (
    select l.id, l.created_at as source_at, l.pre_game_collected_at
    from public.leads l cross join cutoff
    where l.created_at < cutoff.at - interval '3 years'
      and l.created_at + interval '5 years' <= cutoff.at
    union all
    select a.id, a.original_created_at, a.pre_game_collected_at
    from public.archived_leads a cross join cutoff
    where a.purge_after <= cutoff.at
  )
  select array(select distinct token from expired
    cross join lateral unnest(crm_source_recovery.source_tokens(id,source_at,pre_game_collected_at)) token
    order by token)
$$;
revoke all on function crm_source_recovery.plan_personal_data_purge() from public, anon, authenticated, service_role;

create or replace function crm_source_recovery.confirm_restored_absence(p_operation uuid)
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
    select unnest(crm_source_recovery.source_tokens(id, created_at, pre_game_collected_at)) as token from public.leads
    union all
    select unnest(crm_source_recovery.source_tokens(id, original_created_at, pre_game_collected_at)) from public.archived_leads
  )
  update crm_source_recovery.erasure e set observed = true
    where e.operation_id = p_operation and not e.observed
      and not exists (select 1 from present p where p.token = e.source_token);
  get diagnostics v_count = row_count;
  return v_count;
end
$$;

create or replace function crm_source_recovery.guard_source()
returns trigger language plpgsql security definer set search_path = pg_catalog as $$
declare
  v_tokens text[];
  v_observed integer;
begin
  -- FOR SHARE prevents an operation which started while disarmed from
  -- committing an uncaptured delete after the protection is armed.
  if not coalesce((select armed from crm_source_recovery.checkpoint where singleton for share), true) then
    if tg_op = 'DELETE' then return old; end if;
    if tg_op = 'UPDATE' then return new; end if;
    return null;
  end if;
  if tg_op = 'TRUNCATE' then raise exception 'Source truncation is blocked'; end if;

  if tg_table_name = 'leads' then
    v_tokens := crm_source_recovery.source_tokens(old.id, old.created_at, old.pre_game_collected_at);
    if old.created_at < transaction_timestamp() - interval '3 years' and exists (
      select 1 from public.archived_leads a
      join public.campaigns c on c.id = old.campaign_id and c.merchant_id = a.merchant_id
      where a.id = old.id
        and a.pre_game_collected_at is not distinct from old.pre_game_collected_at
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
    v_tokens := crm_source_recovery.source_tokens(old.id, old.original_created_at, old.pre_game_collected_at);
  end if;

  update crm_source_recovery.erasure e set observed = true
    from crm_source_recovery.operation o
    join crm_source_recovery.checkpoint c on c.singleton and c.suspended and c.receipt = o.id
    where o.writer = pg_current_xact_id()
      and e.operation_id = o.id and e.source_token = any(v_tokens);
  get diagnostics v_observed = row_count;
  if v_tokens is null or v_observed <> cardinality(v_tokens) then raise exception 'Source erasure requires a staged intent'; end if;
  return old;
end
$$;


-- supabase/migrations/20270101020000_crm_game_email_choice_1091.sql
-- SHA-256 LF 5eb24d1a33929479e0b68da87498dc003ef2b2829663629b832420b45c2ede5c
set local lock_timeout = '5s';

-- A choice follows the same retention and erasure as its originating fact.
alter table public.leads add column game_email_choice jsonb;
alter table public.archived_leads add column game_email_choice jsonb;

create function crm_source_recovery.record_game_email_choice(p_lead text, p_notice_version text, p_source text)
returns void language plpgsql set search_path = pg_catalog as $$
begin
  if p_notice_version is distinct from 'okado-game-email-2027-01'
    or p_source not in ('pre_game_form','draw_form') then
    raise exception 'Unsupported game marketing notice';
  end if;
  update public.leads l
  set game_email_choice=jsonb_build_object(
    'lead_id',l.id,'email',l.email,'campaign_id',l.campaign_id,'location_id',c.merchant_id,
    'workspace_id',m.workspace_id,'occurred_at',statement_timestamp(),
    'purpose','marketing','channel','email','action','opt_in','notice_version',p_notice_version,
    'text','J''accepte de recevoir des actualités et offres de la part de cet établissement (facultatif).',
    'source',p_source)
  from public.campaigns c join public.merchants m on m.id=c.merchant_id
  where l.id=p_lead and c.id=l.campaign_id and l.marketing_consent is true and l.game_email_choice is null;
end
$$;

create function public.capture_pre_game_choice_1091(
  p_campaign_id text, p_visit_id uuid, p_lead_id text, p_first_name text,
  p_email text, p_marketing_consent boolean, p_notice_version text)
returns void language plpgsql security definer set search_path=pg_catalog as $$
declare existing boolean;
begin
  perform 1 from public.campaigns where id=p_campaign_id for update;
  select exists(select 1 from public.leads where id=p_lead_id) into existing;
  perform public.capture_pre_game_contact(p_campaign_id,p_visit_id,p_lead_id,p_first_name,p_email,p_marketing_consent);
  if p_marketing_consent is true and not existing then
    perform crm_source_recovery.record_game_email_choice(p_lead_id,p_notice_version,'pre_game_form');
  end if;
end
$$;

create function public.finalize_draw_choice_1091(
  p_session_id text, p_lead_id text, p_first_name text, p_email text,
  p_marketing_consent boolean, p_notice_version text)
returns table (
  lead_id text, campaign_id text, first_name text, email text, marketing_consent boolean,
  consent_timestamp timestamptz, prize_id text, status text, created_at timestamptz,
  action_confirmed boolean, redemption_code text, reward_available_at timestamptz,
  reward_expires_at timestamptz, action_index integer
)
language plpgsql security definer set search_path=pg_catalog as $$
declare finished record;
begin
  select * into strict finished from public.finalize_draw_session_and_create_lead(
    p_session_id,p_lead_id,p_first_name,p_email,p_marketing_consent);
  -- A pre-game choice belongs to the initial submission, including a refusal.
  if p_marketing_consent is true and finished.lead_id=p_lead_id then
    perform crm_source_recovery.record_game_email_choice(p_lead_id,p_notice_version,'draw_form');
  end if;
  return query select finished.lead_id,finished.campaign_id,finished.first_name,finished.email,
    finished.marketing_consent,finished.consent_timestamp,finished.prize_id,finished.status,finished.created_at,
    finished.action_confirmed,finished.redemption_code,finished.reward_available_at,finished.reward_expires_at,finished.action_index;
end
$$;

create function crm_source_recovery.copy_game_email_choice()
returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin
  select l.game_email_choice into new.game_email_choice from public.leads l
  where (l.id,l.campaign_id,l.created_at)=(new.id,new.campaign_id,new.original_created_at) for share;
  return new;
end
$$;
create trigger crm_archive_game_email_choice_1091 before insert on public.archived_leads
  for each row execute function crm_source_recovery.copy_game_email_choice();

create function crm_source_recovery.protect_game_email_choice()
returns trigger language plpgsql set search_path=pg_catalog as $$
begin
  if tg_op='INSERT' then
    new.game_email_choice := null;
    return new;
  end if;
  if new.game_email_choice is distinct from old.game_email_choice then
    if old.game_email_choice is not null or tg_table_name='archived_leads' or current_user in ('anon','authenticated','service_role') then
      raise exception 'The recorded game email choice is immutable';
    end if;
  end if;
  return new;
end
$$;
create trigger crm_protect_game_email_choice_1091 before insert or update of game_email_choice on public.leads
  for each row execute function crm_source_recovery.protect_game_email_choice();
create trigger crm_protect_game_email_choice_1091 before update of game_email_choice on public.archived_leads
  for each row execute function crm_source_recovery.protect_game_email_choice();

-- Private operator registry. A future merchant reader must still verify the
-- recovery lease and the merchant's exact authorization before disclosure.
create view crm_source_recovery.game_email_choices_1091 with (security_invoker=true) as
  select l.id as source_id, l.game_email_choice as evidence,
    false as address_possession_verified, false as marketing_eligible
  from public.leads l join public.campaigns c on c.id=l.campaign_id
  join public.merchants m on m.id=c.merchant_id
  where l.game_email_choice->>'location_id'=m.id and l.game_email_choice->>'workspace_id'=m.workspace_id
    and not exists(select 1 from public.archived_leads a where a.id=l.id)
    and crm_source_recovery.source_tokens(l.id,l.created_at,l.pre_game_collected_at) is not null
    and not exists(select 1 from unnest(crm_source_recovery.source_tokens(l.id,l.created_at,l.pre_game_collected_at)) token
      where crm_source_recovery.source_erased(token) is distinct from false);

revoke all on crm_source_recovery.game_email_choices_1091 from public, anon, authenticated, service_role;
create view crm_source_recovery.marketing_email_register_1091 with (security_invoker=true) as
  select 'game_choice'::text as kind, g.source_id as reference, g.evidence
  from crm_source_recovery.game_email_choices_1091 g
  union all
  select 'crm_consent', e.id::text, to_jsonb(e) - 'event_sequence'
  from public.crm_consent_events e where e.purpose='marketing_email';
revoke all on crm_source_recovery.marketing_email_register_1091 from public,anon,authenticated,service_role;
revoke all on function crm_source_recovery.record_game_email_choice(text,text,text),
  crm_source_recovery.copy_game_email_choice(), crm_source_recovery.protect_game_email_choice(),
  public.capture_pre_game_choice_1091(text,uuid,text,text,text,boolean,text),
  public.finalize_draw_choice_1091(text,text,text,text,boolean,text) from public, anon, authenticated, service_role;
grant execute on function public.capture_pre_game_choice_1091(text,uuid,text,text,text,boolean,text),
  public.finalize_draw_choice_1091(text,text,text,text,boolean,text) to service_role;


-- supabase/migrations/20270101030000_contacts_pilot_queue_1091.sql
-- SHA-256 LF 53d61846e815200bbb21e3b2efc934303b405c83beb7949834a0c100b089b889
set local lock_timeout='5s';

alter table public.contacts_projection_capture_1091
  add column pilot_location text references public.merchants(id),
  add column pilot_current_sources boolean not null default false,
  add constraint contacts_projection_current_sources_requires_site_1091
    check (not pilot_current_sources or (pilot_location is not null and enabled));

-- This context is set by the bounded dispatcher while its configuration and
-- the disarmed journal are locked. The independent proof path remains intact.
create or replace function crm_source_recovery.contacts_covered(p_workspace text)
returns boolean language sql stable set search_path = pg_catalog as $$
  select exists (
    select 1 from jsonb_to_record(nullif(current_setting('okado.contacts_recovery_1098', true), '')::jsonb)
      as p(generation uuid, revision bigint, receipt uuid, "expiresAt" timestamptz, current_sources boolean)
    where (p.current_sources is true and p_workspace=current_setting('okado.contacts_workspace_1098', true))
      or crm_source_recovery.segment_state(p_workspace, 'leads', p.generation, p.revision, p.receipt, p."expiresAt") = 'ready'
  )
$$;

create function public.contacts_projection_pilot_location_1091()
returns text language sql stable set search_path=pg_catalog as $$
  select pilot_location from public.contacts_projection_capture_1091 where singleton
$$;

create function public.contacts_projection_confine_write_1091()
returns trigger language plpgsql security definer set search_path=pg_catalog as $$
declare target text;
begin
  if tg_table_name='contacts_projection_capture_1091' then
    if new.pilot_location is distinct from old.pilot_location and (
      old.enabled or new.enabled or exists(select 1 from public.contacts_projection_pending_1091)
      or exists(select 1 from public.contacts_projection_crm_pending_1091)
      or (new.pilot_location is not null and exists(
        select 1 from public.contacts_projection_sources_1091 where location_id<>new.pilot_location))
    ) then raise exception 'Changing pilot location requires a stopped, reconciled projection'; end if;
    return new;
  end if;

  select pilot_location into target from public.contacts_projection_capture_1091 where singleton for share;
  if target is null then return new; end if;
  if tg_table_name='contacts_projection_pending_1091' then
    if exists(select 1 from public.campaigns c where c.id=new.campaign_id and c.merchant_id=target)
      or exists(select 1 from public.contacts_projection_sources_1091 s where s.location_id=target
        and s.source_kind='lead' and s.source_id=new.lead_id and s.source_parent_id=new.campaign_id)
    then return new; end if;
  elsif tg_table_name='contacts_projection_crm_pending_1091' then
    if exists(select 1 from public.contacts_projection_manual_facts_1091(target,new.contact_id))
      or exists(select 1 from public.contacts_projection_sources_1091 s where s.location_id=target
        and s.source_kind='crm' and s.source_parent_id=new.contact_id::text)
    then return new; end if;
  else
    if new.location_id<>target then raise exception 'Projection outside pilot location'; end if;
    return new;
  end if;
  return null;
end
$$;

create trigger contacts_projection_pilot_config_1091 before update on public.contacts_projection_capture_1091
  for each row execute function public.contacts_projection_confine_write_1091();
create trigger contacts_projection_pilot_queue_1091 before insert or update on public.contacts_projection_pending_1091
  for each row execute function public.contacts_projection_confine_write_1091();
create trigger contacts_projection_pilot_queue_1091 before insert or update on public.contacts_projection_crm_pending_1091
  for each row execute function public.contacts_projection_confine_write_1091();
create trigger contacts_projection_pilot_scope_1091 before insert or update on public.contacts_projection_bootstrap_1091
  for each row execute function public.contacts_projection_confine_write_1091();
create trigger contacts_projection_pilot_scope_1091 before insert or update on public.contacts_projection_sources_1091
  for each row execute function public.contacts_projection_confine_write_1091();
create trigger contacts_projection_pilot_scope_1091 before insert or update on public.contacts_projection_groups_1091
  for each row execute function public.contacts_projection_confine_write_1091();

revoke all on function public.contacts_projection_pilot_location_1091(),public.contacts_projection_confine_write_1091()
  from public,anon,authenticated,service_role;

create or replace function public.contacts_projection_tick_1091(p_location text,p_seed_limit integer,p_work_limit integer)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare v_workspace text; v_cursor text; v_complete boolean; v_page jsonb; v_seeded integer:=0; v_processed integer:=0; v_outcome text; v_manual jsonb;
begin
  if p_location is null or length(p_location)>200 or p_seed_limit not between 1 and 200
    or p_seed_limit is null or p_work_limit not between 1 and 50 or p_work_limit is null then raise exception 'Invalid projection wake'; end if;
  if public.contacts_history_erasure_unverified_1091() then return jsonb_build_object('status','blocked'); end if;
  if not coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false) then return jsonb_build_object('status','disabled'); end if;
  if coalesce(public.contacts_projection_pilot_location_1091(),p_location)<>p_location then return jsonb_build_object('status','unavailable'); end if;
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
    left join public.leads l on l.id=s.source_id
    left join public.campaigns c on c.id=l.campaign_id and c.merchant_id=p_location
    left join public.archived_leads a on a.id=l.id
    where s.workspace_id=p_workspace and s.location_id=p_location and s.source_kind='lead'
      and (l.id is null or c.id is null or a.id is not null
        or l.campaign_id is distinct from s.source_parent_id
        or l.first_name is distinct from s.first_name or l.email is distinct from s.email
        or l.created_at is distinct from s.source_at or not isfinite(l.created_at) or btrim(l.id)='')
  )
$$;

create or replace function public.contacts_projection_refresh_lead_group_1091(p_workspace text,p_location text,p_group text)
returns void language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  delete from public.contacts_projection_groups_1091 where workspace_id=p_workspace and location_id=p_location and group_key=p_group;
  with visible as materialized (
    select 'legacy:'||s.source_id as source_id,s.source_at,coalesce(l.pre_game_collected_at,s.source_at) as collected_at,s.first_name,s.email,l.campaign_id,l.prize_id
    from public.contacts_projection_sources_1091 s
    join public.leads l on l.id::text=s.source_id and l.campaign_id::text=s.source_parent_id
    join public.campaigns c on c.id=l.campaign_id and c.merchant_id=p_location
    where s.workspace_id=p_workspace and s.location_id=p_location and s.group_key=p_group and s.source_kind='lead'
      and public.contacts_history_lead_visible_1091(p_workspace,l.id::text) is true
      and not exists(select 1 from public.archived_leads a where a.id=l.id)
    union all
    select 'crm:'||s.source_id as source_id,s.source_at,s.source_at,s.first_name,s.email,null::text as campaign_id,null::text as prize_id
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
      min(collected_at),max(source_at),count(*),(select count(*) from plays),count(*) filter(where prize_id is not null),
      (array_agg(source_id order by source_at desc,source_id desc))[1],
      (select min(created_at) from plays),(select max(created_at) from plays)
    from visible having count(*)>0;
end $$;

-- Only decorate already authorized direct rows while the dispatcher still
-- holds the same source permission. Projection lists carry the date in B1/B2.
create function crm_source_recovery.contacts_initial_collection_1091(p_location text, p_workspace text, p_result jsonb)
returns jsonb language sql stable set search_path = pg_catalog as $$
  select jsonb_set(p_result, '{rows}', coalesce(jsonb_agg(
    case when facts.collected_at < (r.item->>'firstSourceAt')::timestamptz then
      jsonb_set(r.item, '{firstSourceAt}', to_jsonb(facts.collected_at))
    else r.item end order by r.position), '[]'::jsonb))
  from jsonb_array_elements(p_result->'rows') with ordinality r(item, position)
  left join lateral (
    select min(l.pre_game_collected_at) as collected_at
    from public.leads l join public.campaigns c on c.id=l.campaign_id and c.merchant_id=p_location
    where r.item->'sourceTypes' ? 'game' and l.pre_game_collected_at is not null
      and (r.item->>'id'='legacy:'||l.id or
        public.contacts_history_email_1091(l.email)=public.contacts_history_email_1091(r.item->>'email'))
      and public.contacts_history_lead_visible_1091(p_workspace,l.id)
      and not exists(select 1 from public.archived_leads a where a.id=l.id)
  ) facts on true
$$;
revoke all on function crm_source_recovery.contacts_initial_collection_1091(text,text,jsonb) from public,anon,authenticated,service_role;

create or replace function public.contacts_with_recovery_1098(p_operation text, p_args jsonb, p_proof jsonb)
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
  if p_operation = 'tick' or (p_operation='recover' and p_proof is null) then
    select m.workspace_id into v_workspace from public.merchants m
      where m.id = v_location and m.location_status = 'active' for share;
  elsif p_operation = 'recover' then
    perform 1 from crm_source_recovery.checkpoint where singleton for share;
    select b.workspace_id, b.location_id into v_workspace, v_location
    from public.contacts_projection_bootstrap_1091 b
    join public.merchants m on m.id = b.location_id and m.workspace_id = b.workspace_id and m.location_status = 'active'
    where b.location_id=coalesce(public.contacts_projection_pilot_location_1091(),b.location_id)
      and crm_source_recovery.segment_state(b.workspace_id,'leads',p.generation,p.revision,p.receipt,p."expiresAt") = 'ready'
    order by b.scan_complete and not public.contacts_projection_manual_needs_work_1091(b.workspace_id,b.location_id),
      b.updated_at,b.workspace_id,b.location_id
    for update of b skip locked limit 1;
    if not found then return jsonb_build_object('status','idle'); end if;
  end if;

  if p_proof is null and (p_operation in ('tick','recover')
    or (p_operation in ('loyalty_projection','detail') and a.p_limit between 1 and 100))
  then
    perform 1 from crm_source_recovery.checkpoint where singleton and not armed and suspended for share;
    if found then
      perform 1 from public.contacts_projection_capture_1091 c
      join public.merchants m on m.id=c.pilot_location
      where c.singleton and c.pilot_current_sources and c.enabled and c.pilot_location=v_location
        and m.workspace_id=v_workspace and m.location_status='active'
      for share of c,m;
      if found then
        perform set_config('okado.contacts_recovery_1098', '{"current_sources":true}', true);
        perform set_config('okado.contacts_workspace_1098', v_workspace, true);
        if p_operation = 'recover' then perform set_config('okado.contacts_reconcile_1098', 'on', true); end if;
      end if;
    end if;
  elsif crm_source_recovery.segment_state(v_workspace, 'leads', p.generation, p.revision, p.receipt, p."expiresAt") = 'ready' then
    if crm_source_recovery.lock_segment(v_workspace, 'leads', p.generation, p.revision, p.receipt, p."expiresAt") = 'ready' then
      perform set_config('okado.contacts_recovery_1098', (p_proof - 'current_sources')::text, true);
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

  if p_operation in ('history','detail') and v_result->'authorized'='true'::jsonb
    and v_result->'historicalIncomplete'='false'::jsonb
  then
    v_result:=crm_source_recovery.contacts_initial_collection_1091(v_location,v_workspace,v_result);
  end if;

  perform set_config('okado.contacts_recovery_1098', '', true);
  perform set_config('okado.contacts_workspace_1098', '', true);
  perform set_config('okado.contacts_reconcile_1098', '', true);
  if p_operation not in ('tick','recover') and p."expiresAt" <= clock_timestamp() then return null; end if;
  return v_result;
end
$$;
create or replace function public.contacts_projection_ingest_lead_1091()
returns text language plpgsql security definer set search_path=pg_catalog,public as $$
declare item public.contacts_projection_pending_1091%rowtype; fact record; canonical text; has_fact boolean;
  changed_groups jsonb; entry record;
  target constant text := public.contacts_projection_pilot_location_1091();
begin
  if public.contacts_history_erasure_unverified_1091() then return 'blocked'; end if;
  select q.* into item from public.contacts_projection_pending_1091 q
  where not exists (
    select 1 from public.campaigns c join public.merchants m on m.id=c.merchant_id
    where c.id=q.campaign_id and (target is null or c.merchant_id=target) and not crm_source_recovery.contacts_covered(m.workspace_id)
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
    and (target is null or m.id=target)
    and public.contacts_history_lead_visible_1091(m.workspace_id,l.id::text) is true
    and not exists(select 1 from public.archived_leads a where a.id=l.id);
  has_fact:=found;
  select coalesce(jsonb_agg(jsonb_build_object('workspace_id',s.workspace_id,'location_id',s.location_id,'group_key',s.group_key)),'[]'::jsonb)
    into changed_groups from public.contacts_projection_sources_1091 s where s.source_kind='lead' and s.source_id=item.lead_id and (target is null or s.location_id=target);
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
      where s.source_kind='lead' and s.source_id=item.lead_id and (target is null or s.location_id=target)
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
      and s.source_id=item.lead_id and s.source_parent_id=item.campaign_id
      and (target is null or s.location_id=target);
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
  target constant text := public.contacts_projection_pilot_location_1091();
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
    from public.contacts_projection_manual_facts_1091(target,item.contact_id) f
    join public.crm_contacts c on c.id=f.contact_id and c.scope_id=f.scope_id and c.workspace_id=f.workspace_id;
  with affected as (
    select s.workspace_id,s.location_id,s.group_key from public.contacts_projection_sources_1091 s
      where s.source_kind='crm' and s.source_parent_id=item.contact_id::text and (target is null or s.location_id=target)
    union
    select f.workspace_id,f.location_id,f.group_key
      from jsonb_to_recordset(facts) as f(workspace_id text,location_id text,group_key text)
  ) select coalesce(jsonb_agg(to_jsonb(affected)),'[]'::jsonb) into changed from affected;
  for entry in select distinct x.workspace_id,x.location_id,x.group_key from jsonb_to_recordset(changed) as x(workspace_id text,location_id text,group_key text)
    order by x.workspace_id,x.location_id,x.group_key loop
    perform pg_advisory_xact_lock(hashtextextended(jsonb_build_array('contacts-group',entry.workspace_id,entry.location_id,entry.group_key)::text,0));
  end loop;
  delete from public.contacts_projection_sources_1091 where source_kind='crm' and source_parent_id=item.contact_id::text and (target is null or location_id=target);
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

create or replace function public.contacts_projection_capture_transition_1091()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  if new.enabled is distinct from old.enabled then
    update public.contacts_projection_bootstrap_1091 set cursor_id=null,scan_complete=false,updated_at=clock_timestamp()
      where location_id=coalesce(new.pilot_location,location_id);
  end if;
  return new;
end $$;
create or replace function public.contacts_projection_campaign_move_1091()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  if new.merchant_id is distinct from old.merchant_id and coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false) then
    update public.contacts_projection_bootstrap_1091 set cursor_id=null,scan_complete=false,updated_at=clock_timestamp()
      where location_id in (old.merchant_id::text,new.merchant_id::text)
        and location_id=coalesce(public.contacts_projection_pilot_location_1091(),location_id);
  end if;
  return new;
end $$;

create function public.contacts_projection_pilot_work_1091(p_location text, p_maintenance boolean, p_proof jsonb)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog as $$
begin
  if p_location is null or p_location is distinct from public.contacts_projection_pilot_location_1091() then
    return jsonb_build_object('status','unavailable');
  end if;
  return public.contacts_with_recovery_1098(
    case when p_maintenance then 'recover' else 'tick' end,
    jsonb_build_object('p_location',p_location,'p_seed_limit',100,'p_work_limit',20),p_proof);
end
$$;
revoke all on function public.contacts_projection_pilot_work_1091(text,boolean,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.contacts_projection_pilot_work_1091(text,boolean,jsonb) to service_role;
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
  ('public.contacts_projection_refresh_lead_group_1091', ((select count(*)=1 and bool_and(p.pronargs=3 and md5(replace(p.prosrc, chr(13), ''))='9cc9cbb5511b96b12e0c7cc4a53641a9' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_refresh_lead_group_1091'))),
  ('public.contacts_projection_ingest_lead_1091', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='d7dd82c735fc65c073095bd6659611d5' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_ingest_lead_1091'))),
  ('public.contacts_projection_readiness_1091', ((select count(*)=1 and bool_and(p.pronargs=2 and md5(replace(p.prosrc, chr(13), ''))='8ceac903f4d30655e8245f2a95c2d4a7' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_readiness_1091'))),
  ('public.contacts_projection_bootstrap_complete_1091', ((select count(*)=1 and bool_and(p.pronargs=2 and md5(replace(p.prosrc, chr(13), ''))='8f60e992cc5c6a440e8849df63177aa2' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_bootstrap_complete_1091'))),
  ('public.contacts_projection_leads_current_1091', ((select count(*)=1 and bool_and(p.pronargs=2 and md5(replace(p.prosrc, chr(13), ''))='8ffe5402152aa6216143c5abfe1da3d5' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_leads_current_1091'))),
  ('public.contacts_projection_list_1091', ((select count(*)=1 and bool_and(p.pronargs=6 and md5(replace(p.prosrc, chr(13), ''))='81fb94704f2748d91526e0f91965a021' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_list_1091'))),
  ('public.contacts_loyalty_summary_1091', ((select count(*)=1 and bool_and(p.pronargs=5 and md5(replace(p.prosrc, chr(13), ''))='b0a5b9a1a98ddb28b634c5e54a5bdacb' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_loyalty_summary_1091'))),
  ('public.contacts_projection_reconcile_1091', ((select count(*)=1 and bool_and(p.pronargs=2 and md5(replace(p.prosrc, chr(13), ''))='5d02a8d4ca3ff5da3464000ff485da8a' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_reconcile_1091'))),
  ('public.contacts_projection_tick_manual_1091', ((select count(*)=1 and bool_and(p.pronargs=3 and md5(replace(p.prosrc, chr(13), ''))='57b2ade03e3399ce2ed4ae4425971315' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_tick_manual_1091'))),
  ('public.contacts_projection_manual_needs_work_1091', ((select count(*)=1 and bool_and(p.pronargs=2 and md5(replace(p.prosrc, chr(13), ''))='2ec1bbd4933e995a176ca13f31a2d2b0' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_manual_needs_work_1091'))),
  ('public.contacts_projection_tick_1091', ((select count(*)=1 and bool_and(p.pronargs=3 and md5(replace(p.prosrc, chr(13), ''))='85eeb25e2c9634346f1474842bb26f3c' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_tick_1091'))),
  ('public.contacts_projection_recover_1091', ((select count(*)=1 and bool_and(p.pronargs=2 and md5(replace(p.prosrc, chr(13), ''))='f51f7981d28250d071544fc14126e225' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_recover_1091'))),
  ('public.contacts_projection_enqueue_event_sources_1091', ((select count(*)=1 and bool_and(p.pronargs=3 and md5(replace(p.prosrc, chr(13), ''))='024d589bc2de6169521ee6867e2f0155' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_enqueue_event_sources_1091'))),
  ('public.contacts_projection_capture_event_1091', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='289b8323fd1079385958dc9a28393f65' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_capture_event_1091'))),
  ('public.contacts_projection_enqueue_archived_source_1091', ((select count(*)=1 and bool_and(p.pronargs=1 and md5(replace(p.prosrc, chr(13), ''))='4ada58d4e37e78f8dc8ae4d739668bb4' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_enqueue_archived_source_1091'))),
  ('public.contacts_projection_capture_archive_1091', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='9ce3ccf60ff676a14171d2cf8b7a2c63' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_capture_archive_1091'))),
  ('public.contacts_projection_capture_transition_1091', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='ecf83a1b179a66c56138720937a934a5' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_capture_transition_1091'))),
  ('public.contacts_projection_campaign_move_1091', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='0331408d53a8206a3da56a82004540b2' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_campaign_move_1091'))),
  ('public.contacts_projection_queue_crm_id_1091', ((select count(*)=1 and bool_and(p.pronargs=1 and md5(replace(p.prosrc, chr(13), ''))='14f8ae6f185c6adb0f8b695cbb4ab5c4' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_queue_crm_id_1091'))),
  ('public.contacts_projection_capture_crm_1091', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='998d8b67f7f420a84a566d6f90da3e5a' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_capture_crm_1091'))),
  ('public.contacts_projection_manual_facts_1091', ((select count(*)=1 and bool_and(p.pronargs=2 and md5(replace(p.prosrc, chr(13), ''))='08ebf279191fb5d80ca3dabd8ba7d802' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_manual_facts_1091'))),
  ('public.contacts_projection_seed_manual_1091', ((select count(*)=1 and bool_and(p.pronargs=3 and md5(replace(p.prosrc, chr(13), ''))='80113e91d5915c719b0dc26b41ee65e1' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_seed_manual_1091'))),
  ('public.contacts_projection_ingest_manual_1091', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='0ace2772a3450f8075c8a576aa38409c' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog,public') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_ingest_manual_1091'))),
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
  ('crm_source_recovery.confirm_restored_absence', ((select count(*)=1 and bool_and(p.pronargs=1 and md5(replace(p.prosrc, chr(13), ''))='4c15edaf6db66d04350ac39436ab00e5' and p.provolatile='v' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='confirm_restored_absence'))),
  ('crm_source_recovery.guard_source', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='ab5a92b8bdc401ff9281ef10930a079a' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='guard_source'))),
  ('public.delete_empty_campaign_1098', ((select count(*)=1 and bool_and(p.pronargs=2 and md5(replace(p.prosrc, chr(13), ''))='85f2625e66cc43dd7d66261eff7acb7a' and p.provolatile='v' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='delete_empty_campaign_1098'))),
  ('crm_source_recovery.contacts_covered', ((select count(*)=1 and bool_and(p.pronargs=1 and md5(replace(p.prosrc, chr(13), ''))='1724152d23c93a5816f639380122f00c' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='contacts_covered'))),
  ('public.contacts_with_recovery_1098', ((select count(*)=1 and bool_and(p.pronargs=3 and md5(replace(p.prosrc, chr(13), ''))='bd20554008618f986f67735c6bae97bb' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_with_recovery_1098'))),
  ('public.contacts_pilot_1098', ((select count(*)=1 and bool_and(p.pronargs=3 and md5(replace(p.prosrc, chr(13), ''))='f1316da22d3c17f6d8b160dedbf5ee4f' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_pilot_1098'))),
  ('public.crm_legacy_history_available_1098', ((select count(*)=1 and bool_and(p.pronargs=3 and md5(replace(p.prosrc, chr(13), ''))='37df5077c1290b7520c3b29a8310f6a7' and p.provolatile='s' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='crm_legacy_history_available_1098'))),
  ('crm_source_recovery.discard_projected_sources', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='dc0bff14e79f1ac27a6805052a200df1' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='discard_projected_sources'))),
  ('public.contacts_history_pilot_1091', ((select count(*)=1 and bool_and(p.pronargs=4 and md5(replace(p.prosrc, chr(13), ''))='ed4f0cea589928ec6e2a8b8c4686548d' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_history_pilot_1091'))),
  ('crm_source_recovery.source_tokens', ((select count(*)=1 and bool_and(p.pronargs=3 and md5(replace(p.prosrc, chr(13), ''))='70497146c37a265723780bed348939a7' and p.provolatile='i' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='source_tokens'))),
  ('crm_source_recovery.preserve_pregame_provenance', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='3c7e0d77f78e7780736a6e63acddbc8a' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='preserve_pregame_provenance'))),
  ('crm_source_recovery.plan_personal_data_purge', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='b4b43a579a0e30a1e7b40b60e0ab4b27' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='plan_personal_data_purge'))),
  ('crm_source_recovery.record_game_email_choice', ((select count(*)=1 and bool_and(p.pronargs=3 and md5(replace(p.prosrc, chr(13), ''))='65e9654364c39ef2436e9a8b5b884354' and p.provolatile='v' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='record_game_email_choice'))),
  ('public.capture_pre_game_choice_1091', ((select count(*)=1 and bool_and(p.pronargs=7 and md5(replace(p.prosrc, chr(13), ''))='fae679179581b9bbf4a9def5a3b61ced' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='capture_pre_game_choice_1091'))),
  ('public.finalize_draw_choice_1091', ((select count(*)=1 and bool_and(p.pronargs=6 and md5(replace(p.prosrc, chr(13), ''))='35a317cc1d1dd8babbc347d1c9de89e8' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='finalize_draw_choice_1091'))),
  ('crm_source_recovery.copy_game_email_choice', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='b443e44defa4b89e840e9f6f4d8efe1d' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='copy_game_email_choice'))),
  ('crm_source_recovery.protect_game_email_choice', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='aeb2348fa15cd4ff6707415fda847d83' and p.provolatile='v' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='protect_game_email_choice'))),
  ('public.contacts_projection_pilot_location_1091', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='b349336a7eba86282fcf99abeb278561' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_pilot_location_1091'))),
  ('public.contacts_projection_confine_write_1091', ((select count(*)=1 and bool_and(p.pronargs=0 and md5(replace(p.prosrc, chr(13), ''))='662bc9a3975761e8be672f5eb2e95eaf' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_confine_write_1091'))),
  ('crm_source_recovery.contacts_initial_collection_1091', ((select count(*)=1 and bool_and(p.pronargs=3 and md5(replace(p.prosrc, chr(13), ''))='0a673cb22e4e9cf1b585a74c99e6226f' and p.provolatile='s' and p.prosecdef=false and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=false and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='crm_source_recovery' and p.proname='contacts_initial_collection_1091'))),
  ('public.contacts_projection_pilot_work_1091', ((select count(*)=1 and bool_and(p.pronargs=3 and md5(replace(p.prosrc, chr(13), ''))='14349f2e0419b41a8c1f3211ea3bcf4b' and p.provolatile='v' and p.prosecdef=true and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')='search_path=pg_catalog') and has_function_privilege('service_role', p.oid, 'execute')=true and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='contacts_projection_pilot_work_1091'))),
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
  ('public.leads.crm_guard_lead_provenance', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.leads') and tgname='crm_guard_lead_provenance' and tgenabled='O' and not tgisinternal and tgtype=23 and tginitdeferred=false and tgfoid=to_regprocedure('crm_source_recovery.preserve_pregame_provenance()')))),
  ('public.archived_leads.crm_guard_archive_provenance', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.archived_leads') and tgname='crm_guard_archive_provenance' and tgenabled='O' and not tgisinternal and tgtype=23 and tginitdeferred=false and tgfoid=to_regprocedure('crm_source_recovery.preserve_pregame_provenance()')))),
  ('public.leads.crm_guard_lead_truncate', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.leads') and tgname='crm_guard_lead_truncate' and tgenabled='O' and not tgisinternal and tgtype=34 and tginitdeferred=false and tgfoid=to_regprocedure('crm_source_recovery.guard_source()')))),
  ('public.archived_leads.crm_guard_archive_truncate', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.archived_leads') and tgname='crm_guard_archive_truncate' and tgenabled='O' and not tgisinternal and tgtype=34 and tginitdeferred=false and tgfoid=to_regprocedure('crm_source_recovery.guard_source()')))),
  ('crm_source_recovery.erasure.contacts_discard_erased_sources_1098', (exists(select 1 from pg_trigger where tgrelid=to_regclass('crm_source_recovery.erasure') and tgname='contacts_discard_erased_sources_1098' and tgenabled='O' and not tgisinternal and tgtype=16 and tginitdeferred=false and tgfoid=to_regprocedure('crm_source_recovery.discard_projected_sources()')))),
  ('public.archived_leads.crm_archive_game_email_choice_1091', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.archived_leads') and tgname='crm_archive_game_email_choice_1091' and tgenabled='O' and not tgisinternal and tgtype=7 and tginitdeferred=false and tgfoid=to_regprocedure('crm_source_recovery.copy_game_email_choice()')))),
  ('public.leads.crm_protect_game_email_choice_1091', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.leads') and tgname='crm_protect_game_email_choice_1091' and tgenabled='O' and not tgisinternal and tgtype=23 and tginitdeferred=false and tgfoid=to_regprocedure('crm_source_recovery.protect_game_email_choice()')))),
  ('public.archived_leads.crm_protect_game_email_choice_1091', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.archived_leads') and tgname='crm_protect_game_email_choice_1091' and tgenabled='O' and not tgisinternal and tgtype=19 and tginitdeferred=false and tgfoid=to_regprocedure('crm_source_recovery.protect_game_email_choice()')))),
  ('public.contacts_projection_capture_1091.contacts_projection_pilot_config_1091', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.contacts_projection_capture_1091') and tgname='contacts_projection_pilot_config_1091' and tgenabled='O' and not tgisinternal and tgtype=19 and tginitdeferred=false and tgfoid=to_regprocedure('public.contacts_projection_confine_write_1091()')))),
  ('public.contacts_projection_pending_1091.contacts_projection_pilot_queue_1091', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.contacts_projection_pending_1091') and tgname='contacts_projection_pilot_queue_1091' and tgenabled='O' and not tgisinternal and tgtype=23 and tginitdeferred=false and tgfoid=to_regprocedure('public.contacts_projection_confine_write_1091()')))),
  ('public.contacts_projection_crm_pending_1091.contacts_projection_pilot_queue_1091', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.contacts_projection_crm_pending_1091') and tgname='contacts_projection_pilot_queue_1091' and tgenabled='O' and not tgisinternal and tgtype=23 and tginitdeferred=false and tgfoid=to_regprocedure('public.contacts_projection_confine_write_1091()')))),
  ('public.contacts_projection_bootstrap_1091.contacts_projection_pilot_scope_1091', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.contacts_projection_bootstrap_1091') and tgname='contacts_projection_pilot_scope_1091' and tgenabled='O' and not tgisinternal and tgtype=23 and tginitdeferred=false and tgfoid=to_regprocedure('public.contacts_projection_confine_write_1091()')))),
  ('public.contacts_projection_sources_1091.contacts_projection_pilot_scope_1091', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.contacts_projection_sources_1091') and tgname='contacts_projection_pilot_scope_1091' and tgenabled='O' and not tgisinternal and tgtype=23 and tginitdeferred=false and tgfoid=to_regprocedure('public.contacts_projection_confine_write_1091()')))),
  ('public.contacts_projection_groups_1091.contacts_projection_pilot_scope_1091', (exists(select 1 from pg_trigger where tgrelid=to_regclass('public.contacts_projection_groups_1091') and tgname='contacts_projection_pilot_scope_1091' and tgenabled='O' and not tgisinternal and tgtype=23 and tginitdeferred=false and tgfoid=to_regprocedure('public.contacts_projection_confine_write_1091()')))),
  ('Catalogue et état du pilote', (not exists(select 1 from (
-- Read-only. A missing object or nonconforming role returns false.
with routines as (
  select to_regprocedure('public.contacts_history_pilot_1091(text,uuid,jsonb,jsonb)') as reader,
    to_regprocedure('public.contacts_projection_pilot_work_1091(text,boolean,jsonb)') as worker,
    to_regprocedure('public.capture_pre_game_choice_1091(text,uuid,text,text,text,boolean,text)') as collect,
    to_regprocedure('public.finalize_draw_choice_1091(text,text,text,text,boolean,text)') as draw
)
select check_name,coalesce(ok,false) as ok from routines cross join lateral (values
  ('server_rpcs_present_and_browser_denied', (
    select count(*)=4 and bool_and(
      has_function_privilege('service_role',oid,'execute') and not has_function_privilege('authenticated',oid,'execute')
      and not has_function_privilege('anon',oid,'execute'))
    from unnest(array[reader,worker,collect,draw]) oid where oid is not null)),
  ('private_consent_register',
    not has_table_privilege('service_role',to_regclass('crm_source_recovery.marketing_email_register_1091'),'select')
    and not has_table_privilege('authenticated',to_regclass('crm_source_recovery.marketing_email_register_1091'),'select')
    and not has_table_privilege('anon',to_regclass('crm_source_recovery.marketing_email_register_1091'),'select')),
  ('queue_and_worker_guards_active', (
    select count(*)=6 from pg_trigger where not tgisinternal and tgenabled='O'
      and tgfoid=to_regprocedure('public.contacts_projection_confine_write_1091()'))),
  ('capture_inactive_and_pilot_unassigned', (
    select not c.enabled and to_jsonb(c)->>'pilot_location' is null
      and to_jsonb(c)->'pilot_current_sources'='false'::jsonb
    from public.contacts_projection_capture_1091 c where c.singleton)),
  ('journal_disarmed_and_suspended', (
    select not armed and suspended from crm_source_recovery.checkpoint where singleton))
) checks(check_name,ok) order by check_name
) checks where ok is distinct from true)))
  ) checked(label, ok) where ok is distinct from true;
  if failures is not null then raise exception 'Le pilote doit rester inactif — %', failures; end if;
end
$contacts_install_guard$;
commit;
