-- Généré par node scripts/build-r10-home-install-sql.mjs. Copier le fichier entier.
-- À utiliser avant activation, après autorisation. Après usage, suspendre via les flags.

begin;

set local search_path = pg_catalog, public;
set local lock_timeout = '4s';
set local statement_timeout = '1min';
do $r10_install_lock$
begin
  if not pg_try_advisory_xact_lock(1176, 0) then
    raise exception 'Une opération SQL Accueil R10 est déjà en cours';
  end if;
end $r10_install_lock$;

lock table crm_source_recovery.contacts_home_checkpoint_r10 in access exclusive mode;
do $r10_install_guard$
declare failures text;
begin
  select string_agg(result.key, ', ' order by result.key) into failures
  from (
    select
      coalesce((select relrowsecurity from pg_class where oid = 'crm_source_recovery.contacts_home_checkpoint_r10'::regclass), false) as certificat_rls,
      not exists (select from pg_roles r where r.rolname in ('anon','authenticated','service_role') and (
        has_table_privilege(r.oid, 'crm_source_recovery.contacts_home_checkpoint_r10', 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
        or has_any_column_privilege(r.oid, 'crm_source_recovery.contacts_home_checkpoint_r10', 'SELECT,INSERT,UPDATE,REFERENCES')
      )) as certificat_prive,
      not exists (select from (values
        ('public.contacts_home_indicators_r10(text,text,text,uuid,uuid,boolean,jsonb,boolean,text,text)', true, 'pg_catalog', true),
        ('public.advance_contacts_home_for_pilot_r10(text)', true, 'pg_catalog', true),
        ('public.refresh_contacts_home_checkpoint_r10(text,text,text,uuid)', true, 'pg_catalog', true),
        ('public.refresh_contacts_home_for_pilot_r10(text)', true, 'pg_catalog', true),
        ('public.loyalty_home_indicators_r10(text,text,text,uuid)', true, 'pg_catalog, public', true),
        ('crm_source_recovery.contacts_home_evidence_r10(text,text,uuid,uuid,uuid,bigint,uuid)', false, 'pg_catalog', false),
        ('crm_source_recovery.contacts_home_current_evidence_r10(text,text,uuid,uuid)', false, 'pg_catalog', false),
        ('crm_source_recovery.invalidate_contacts_home_checkpoint_r10()', false, 'pg_catalog', true),
        ('crm_source_recovery.invalidate_contacts_home_boundary_r10()', false, 'pg_catalog', true),
        ('crm_source_recovery.invalidate_contacts_home_ambiguous_lead_r10()', false, 'pg_catalog', true),
        ('crm_source_recovery.invalidate_contacts_home_loyalty_r10()', false, 'pg_catalog', true)) x(fn, rpc, path, definer)
        left join pg_proc p on p.oid = to_regprocedure(x.fn)
        where p.oid is null or p.prosecdef is distinct from x.definer
          or not coalesce(p.proconfig @> array['search_path=' || x.path], false)
          or exists (select from unnest(p.proconfig) as cfg where cfg like 'okado.%')
          or has_function_privilege('anon', p.oid, 'EXECUTE')
          or has_function_privilege('authenticated', p.oid, 'EXECUTE')
          or has_function_privilege('service_role', p.oid, 'EXECUTE') is distinct from x.rpc
      ) as fonctions_et_droits_conformes,
      not exists (select from (values
        ('public.contacts_projection_groups_first_r10', 'public.contacts_projection_groups_1091'),
        ('public.contacts_projection_manual_link_r10', 'public.contacts_projection_sources_1091')) x(index_name, relation)
        where not exists (select from pg_index i where i.indexrelid = to_regclass(x.index_name)
          and i.indrelid = to_regclass(x.relation) and i.indisvalid and i.indisready)
      ) as index_valides,
      not exists (select from (values
        ('contacts_home_checkpoint_r10', 'public.contacts_projection_capture_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_checkpoint_r10', 'public.contacts_projection_bootstrap_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_checkpoint_r10', 'public.contacts_projection_sources_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_checkpoint_r10', 'public.contacts_projection_groups_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_checkpoint_truncate_r10', 'public.contacts_projection_bootstrap_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_checkpoint_truncate_r10', 'public.contacts_projection_sources_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_checkpoint_truncate_r10', 'public.contacts_projection_groups_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_boundary_r10', 'crm_source_recovery.checkpoint', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'crm_source_recovery.erasure', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.customer_scope_locations', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.customer_scopes', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.crm_history_links_1038', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.loyalty_identity_contacts_1058', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.loyalty_identity_restrictions_1066', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.merchants', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_ambiguous_lead_r10', 'public.leads', 'crm_source_recovery.invalidate_contacts_home_ambiguous_lead_r10()'),
        ('contacts_home_boundary_r10', 'public.leads', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.archived_leads', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.crm_contacts', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.crm_contact_points', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_loyalty_version_r10', 'public.loyalty_identities', 'crm_source_recovery.invalidate_contacts_home_loyalty_r10()'),
        ('contacts_home_loyalty_version_r10', 'public.loyalty_program_sites_1051', 'crm_source_recovery.invalidate_contacts_home_loyalty_r10()'),
        ('contacts_home_loyalty_version_r10', 'public.loyalty_programs_1051', 'crm_source_recovery.invalidate_contacts_home_loyalty_r10()'),
        ('contacts_home_loyalty_version_r10', 'public.loyalty_cycles_1051', 'crm_source_recovery.invalidate_contacts_home_loyalty_r10()'),
        ('contacts_home_loyalty_version_r10', 'public.crm_contacts', 'crm_source_recovery.invalidate_contacts_home_loyalty_r10()')) x(name, relation, fn)
        where not exists (select from pg_trigger t where t.tgrelid = to_regclass(x.relation)
          and t.tgname = x.name and t.tgfoid = to_regprocedure(x.fn) and t.tgenabled = 'O')
      ) as declencheurs_actifs,
      not exists (select from crm_source_recovery.contacts_home_checkpoint_r10
        where verified_at is not null or observed_from is not null or closed_through is not null or delta_open)
        as aucune_certification_lancee
  ) as checks
  cross join lateral jsonb_each(to_jsonb(checks)) as result
  where result.value is distinct from 'true'::jsonb;
  if failures is not null then
    raise exception 'Retour Accueil R10 refusé : %', failures;
  end if;
end $r10_install_guard$;
do $r10_rollback_guard$
begin
  if exists (select from crm_source_recovery.contacts_home_checkpoint_r10 where revision <> 0) then
    raise exception 'Retour Accueil R10 refusé : le certificat a déjà changé';
  end if;
end $r10_rollback_guard$;

drop function public.loyalty_home_indicators_r10(text,text,text,uuid);

set local lock_timeout = '4s';

drop function crm_source_recovery.contacts_home_current_evidence_r10(text,text,uuid,uuid);
drop function public.refresh_contacts_home_for_pilot_r10(text);
drop function public.refresh_contacts_home_checkpoint_r10(text,text,text,uuid);

drop trigger contacts_home_checkpoint_r10 on public.contacts_projection_capture_1091;
drop trigger contacts_home_checkpoint_r10 on public.contacts_projection_bootstrap_1091;
drop trigger contacts_home_checkpoint_r10 on public.contacts_projection_sources_1091;
drop trigger contacts_home_checkpoint_r10 on public.contacts_projection_groups_1091;
drop trigger contacts_home_checkpoint_truncate_r10 on public.contacts_projection_bootstrap_1091;
drop trigger contacts_home_checkpoint_truncate_r10 on public.contacts_projection_sources_1091;
drop trigger contacts_home_checkpoint_truncate_r10 on public.contacts_projection_groups_1091;

drop function public.advance_contacts_home_for_pilot_r10(text);
drop trigger contacts_home_loyalty_version_r10 on public.crm_contacts;
drop trigger contacts_home_loyalty_version_r10 on public.loyalty_cycles_1051;
drop trigger contacts_home_loyalty_version_r10 on public.loyalty_programs_1051;
drop trigger contacts_home_loyalty_version_r10 on public.loyalty_program_sites_1051;
drop trigger contacts_home_loyalty_version_r10 on public.loyalty_identities;
drop function crm_source_recovery.invalidate_contacts_home_loyalty_r10();
drop trigger contacts_home_boundary_r10 on crm_source_recovery.checkpoint;
drop trigger contacts_home_boundary_r10 on crm_source_recovery.erasure;
drop trigger contacts_home_boundary_r10 on public.customer_scope_locations;
drop trigger contacts_home_boundary_r10 on public.customer_scopes;
drop trigger contacts_home_boundary_r10 on public.crm_history_links_1038;
drop trigger contacts_home_boundary_r10 on public.loyalty_identity_contacts_1058;
drop trigger contacts_home_boundary_r10 on public.loyalty_identity_restrictions_1066;
drop trigger contacts_home_boundary_r10 on public.merchants;
drop trigger contacts_home_ambiguous_lead_r10 on public.leads;
drop function crm_source_recovery.invalidate_contacts_home_ambiguous_lead_r10();
drop trigger contacts_home_boundary_r10 on public.leads;
drop trigger contacts_home_boundary_r10 on public.archived_leads;
drop trigger contacts_home_boundary_r10 on public.crm_contacts;
drop trigger contacts_home_boundary_r10 on public.crm_contact_points;
drop function crm_source_recovery.invalidate_contacts_home_boundary_r10();
drop function crm_source_recovery.invalidate_contacts_home_checkpoint_r10();
drop table crm_source_recovery.contacts_home_checkpoint_r10;

drop function public.contacts_home_indicators_r10(text,text,text,uuid,uuid,boolean,jsonb,boolean,text,text);
drop function crm_source_recovery.contacts_home_evidence_r10(text,text,uuid,uuid,uuid,bigint,uuid);
drop index public.contacts_projection_manual_link_r10;
drop index public.contacts_projection_groups_first_r10;

do $r10_install_guard$
declare failures text;
begin
  select string_agg(result.key, ', ' order by result.key) into failures
  from (
    select
      (select count(*) = 3 from pg_roles where rolname in ('anon','authenticated','service_role')) as roles_supabase,
      to_regnamespace('crm_source_recovery') is not null as schema_prive,
      not exists (select from (values
        ('crm_source_recovery.checkpoint'),
        ('crm_source_recovery.erasure'),
        ('public.archived_leads'),
        ('public.campaigns'),
        ('public.contacts_projection_bootstrap_1091'),
        ('public.contacts_projection_capture_1091'),
        ('public.contacts_projection_crm_pending_1091'),
        ('public.contacts_projection_groups_1091'),
        ('public.contacts_projection_pending_1091'),
        ('public.contacts_projection_sources_1091'),
        ('public.crm_contact_points'),
        ('public.crm_contacts'),
        ('public.crm_history_links_1038'),
        ('public.customer_scope_locations'),
        ('public.customer_scopes'),
        ('public.leads'),
        ('public.loyalty_cycles_1051'),
        ('public.loyalty_identities'),
        ('public.loyalty_identity_contacts_1058'),
        ('public.loyalty_identity_restrictions_1066'),
        ('public.loyalty_program_sites_1051'),
        ('public.loyalty_programs_1051'),
        ('public.loyalty_reward_redemptions_1062'),
        ('public.loyalty_stamps_1051'),
        ('public.merchant_membership_locations'),
        ('public.merchant_workspace_memberships'),
        ('public.merchants')) x(name) where to_regclass(name) is null)
        as relations_requises,
      not exists (select from (values
        ('crm_source_recovery.lock_segment(text,text,uuid,bigint,uuid,timestamptz)'),
        ('crm_source_recovery.source_erased(text)'),
        ('crm_source_recovery.source_tokens(text,timestamptz,timestamptz)'),
        ('public.contacts_history_email_1091(text)'),
        ('public.contacts_history_pilot_1091(text,uuid,jsonb,jsonb)'),
        ('public.contacts_loyalty_access_b2(text,text,text,uuid)'),
        ('public.contacts_loyalty_facts_b2(text,text,uuid,uuid)'),
        ('public.contacts_projection_ingest_lead_1091()'),
        ('public.contacts_projection_ingest_manual_1091()'),
        ('public.loyalty_pilot_site_allowed_1066(text,uuid,text,boolean)')) x(name) where to_regprocedure(name) is null)
        as fonctions_requises,
      not exists (select from (values
        ('public.contacts_projection_capture_1091', 'pilot_location'),
        ('public.contacts_projection_capture_1091', 'pilot_current_sources'),
        ('public.leads', 'pre_game_collected_at'),
        ('public.merchants', 'time_zone')) x(relation, column_name) where not exists (
        select from pg_attribute where attrelid = to_regclass(x.relation) and attname = x.column_name
          and attnum > 0 and not attisdropped
      )) as colonnes_requises,
      not exists (select from (values
        ('crm_source_recovery.contacts_home_checkpoint_r10'),
        ('public.contacts_projection_groups_first_r10'),
        ('public.contacts_projection_manual_link_r10')) x(name)
        where to_regclass(name) is not null) as tables_et_index_r10_absents,
      not exists (select from (values
        ('public.contacts_home_indicators_r10(text,text,text,uuid,uuid,boolean,jsonb,boolean,text,text)'),
        ('public.advance_contacts_home_for_pilot_r10(text)'),
        ('public.refresh_contacts_home_checkpoint_r10(text,text,text,uuid)'),
        ('public.refresh_contacts_home_for_pilot_r10(text)'),
        ('public.loyalty_home_indicators_r10(text,text,text,uuid)'),
        ('crm_source_recovery.contacts_home_evidence_r10(text,text,uuid,uuid,uuid,bigint,uuid)'),
        ('crm_source_recovery.contacts_home_current_evidence_r10(text,text,uuid,uuid)'),
        ('crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('crm_source_recovery.invalidate_contacts_home_ambiguous_lead_r10()'),
        ('crm_source_recovery.invalidate_contacts_home_loyalty_r10()')) x(name)
        where to_regprocedure(name) is not null) as fonctions_r10_absentes,
      not exists (select from (values
        ('contacts_home_checkpoint_r10', 'public.contacts_projection_capture_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_checkpoint_r10', 'public.contacts_projection_bootstrap_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_checkpoint_r10', 'public.contacts_projection_sources_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_checkpoint_r10', 'public.contacts_projection_groups_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_checkpoint_truncate_r10', 'public.contacts_projection_bootstrap_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_checkpoint_truncate_r10', 'public.contacts_projection_sources_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_checkpoint_truncate_r10', 'public.contacts_projection_groups_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_boundary_r10', 'crm_source_recovery.checkpoint', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'crm_source_recovery.erasure', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.customer_scope_locations', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.customer_scopes', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.crm_history_links_1038', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.loyalty_identity_contacts_1058', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.loyalty_identity_restrictions_1066', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.merchants', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_ambiguous_lead_r10', 'public.leads', 'crm_source_recovery.invalidate_contacts_home_ambiguous_lead_r10()'),
        ('contacts_home_boundary_r10', 'public.leads', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.archived_leads', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.crm_contacts', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.crm_contact_points', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_loyalty_version_r10', 'public.loyalty_identities', 'crm_source_recovery.invalidate_contacts_home_loyalty_r10()'),
        ('contacts_home_loyalty_version_r10', 'public.loyalty_program_sites_1051', 'crm_source_recovery.invalidate_contacts_home_loyalty_r10()'),
        ('contacts_home_loyalty_version_r10', 'public.loyalty_programs_1051', 'crm_source_recovery.invalidate_contacts_home_loyalty_r10()'),
        ('contacts_home_loyalty_version_r10', 'public.loyalty_cycles_1051', 'crm_source_recovery.invalidate_contacts_home_loyalty_r10()'),
        ('contacts_home_loyalty_version_r10', 'public.crm_contacts', 'crm_source_recovery.invalidate_contacts_home_loyalty_r10()')) x(name, relation, fn)
        join pg_trigger t on t.tgrelid = to_regclass(x.relation) and t.tgname = x.name)
        as declencheurs_r10_absents
  ) as checks
  cross join lateral jsonb_each(to_jsonb(checks)) as result
  where result.value is distinct from 'true'::jsonb;
  if failures is not null then
    raise exception 'Retour Accueil R10 refusé : %', failures;
  end if;
end $r10_install_guard$;

commit;
