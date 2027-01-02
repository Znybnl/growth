-- Généré par node scripts/build-r10-home-install-sql.mjs. Copier le fichier entier.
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
    as aucune_certification_lancee;
