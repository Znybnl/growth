-- Une seule ligne ; aucune donnée personnelle ou valeur de clé.
select
  current_setting('server_version_num')::integer >= 150000 as postgres_compatible,
  has_schema_privilege(current_user,'public','CREATE') as creation_autorisee,
  coalesce(has_table_privilege(current_user,to_regclass('public.customer_scopes'),'REFERENCES'),false) as reference_scope_autorisee,
  exists(select 1 from pg_constraint c where c.conrelid=to_regclass('public.customer_scopes')
    and c.conname='customer_scopes_workspace_id_id_1022' and c.contype='u' and c.convalidated
    and pg_get_constraintdef(c.oid)='UNIQUE (workspace_id, id)') as scope_composite_valide,
  (select count(*)=3 from pg_roles where rolname in ('anon','authenticated','service_role')) as roles_requis_presents,
  to_regclass('public.crm_erasure_journal_head') is null
    and to_regclass('public.crm_erasure_journal') is null
    and to_regclass('public.crm_erasure_journal_head_pkey') is null
    and to_regclass('public.crm_erasure_journal_pkey') is null
    and to_regclass('public.crm_erasure_journal_unique_1038') is null
    and to_regprocedure('public.append_crm_erasure_1038(bigint,text,uuid,text,text)') is null
    as nouveaux_objets_absents;
