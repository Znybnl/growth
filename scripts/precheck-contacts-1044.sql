-- Read-only catalogue preflight. It neither reads contact data nor writes an
-- artificial migration history. Run on the explicitly verified target.
do $$
declare
  history_oid oid;
  version_exists boolean;
  missing_columns text;
  invalid_constraint text;
  item record;
begin
  select c.oid into history_oid from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid=c.relnamespace
    where n.nspname='supabase_migrations' and c.relname='schema_migrations' and c.relkind in ('r','p');
  if history_oid is not null then
    if not pg_catalog.has_schema_privilege(current_user, 'supabase_migrations', 'usage')
      or not pg_catalog.has_table_privilege(current_user, history_oid, 'select') then
      raise exception 'Historique présent mais illisible : arrêt';
    end if;
    execute 'select exists(select 1 from supabase_migrations.schema_migrations where version = $1)'
      into version_exists using '20261221000000';
    if version_exists then raise exception 'Version 20261221000000 déjà enregistrée : ne pas rejouer'; end if;
  elsif exists(select 1 from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
    where n.nspname='supabase_migrations' and c.relname='schema_migrations') then
    raise exception 'Objet historique de type inattendu : arrêt';
  end if;

  if not exists(select 1 from pg_catalog.pg_extension where extname='btree_gist') then
    raise exception 'Extension btree_gist absente : arrêt';
  end if;
  if exists(select 1 from pg_catalog.pg_attribute a where a.attrelid=to_regclass('public.crm_contacts')
    and a.attname='source' and a.attnum>0 and not a.attisdropped)
    or exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
      where n.nspname='public' and p.proname in ('list_crm_contacts_1044','create_crm_contact_1044')) then
    raise exception 'Objet Contacts #1045 déjà présent : état à vérifier';
  end if;

  -- Types are checked against the exact SQL interfaces used by #1045.
  select string_agg(e.table_name||'.'||e.column_name, ', ' order by e.table_name,e.column_name)
    into missing_columns
  from (values
    ('merchants','id','text'),('merchants','workspace_id','text'),('merchants','location_status','text'),
    ('merchant_workspace_memberships','id','text'),('merchant_workspace_memberships','workspace_id','text'),
    ('merchant_workspace_memberships','merchant_user_id','text'),('merchant_workspace_memberships','role','text'),('merchant_workspace_memberships','status','text'),
    ('merchant_membership_locations','membership_id','text'),('merchant_membership_locations','merchant_id','text'),
    ('customer_scopes','id','uuid'),('customer_scopes','workspace_id','text'),('customer_scopes','status','text'),
    ('customer_scope_locations','workspace_id','text'),('customer_scope_locations','scope_id','uuid'),('customer_scope_locations','location_id','text'),
    ('customer_scope_locations','valid_from','timestamp with time zone'),('customer_scope_locations','valid_until','timestamp with time zone'),
    ('crm_contacts','id','uuid'),('crm_contacts','workspace_id','text'),('crm_contacts','scope_id','uuid'),('crm_contacts','created_at','timestamp with time zone'),
    ('crm_contact_points','id','uuid'),('crm_contact_points','workspace_id','text'),('crm_contact_points','scope_id','uuid'),('crm_contact_points','contact_id','uuid'),
    ('crm_contact_points','kind','text'),('crm_contact_points','value','text'),('crm_contact_points','created_at','timestamp with time zone'),
    ('crm_consent_events','workspace_id','text'),('crm_consent_events','scope_id','uuid'),('crm_consent_events','contact_id','uuid'),
    ('crm_consent_events','purpose','text'),('crm_consent_events','action','text'),
    ('crm_consent_preferences','workspace_id','text'),('crm_consent_preferences','scope_id','uuid'),('crm_consent_preferences','contact_id','uuid'),
    ('crm_consent_preferences','contact_point_id','uuid'),('crm_consent_preferences','purpose','text'),('crm_consent_preferences','latest_action','text')
  ) as e(table_name,column_name,column_type)
  where not exists(select 1 from pg_catalog.pg_attribute a where a.attrelid=to_regclass('public.'||e.table_name)
    and a.attname=e.column_name and a.attnum>0 and not a.attisdropped and pg_catalog.format_type(a.atttypid,a.atttypmod)=e.column_type);
  if missing_columns is not null then raise exception 'Colonnes absentes ou incompatibles : %', missing_columns; end if;

  select string_agg(e.table_name||'.'||e.column_name, ', ' order by e.table_name,e.column_name)
    into missing_columns
  from (values
    ('merchants','id'),('merchants','workspace_id'),('merchants','location_status'),
    ('merchant_workspace_memberships','id'),('merchant_workspace_memberships','workspace_id'),('merchant_workspace_memberships','merchant_user_id'),
    ('merchant_workspace_memberships','role'),('merchant_workspace_memberships','status'),
    ('merchant_membership_locations','membership_id'),('merchant_membership_locations','merchant_id'),
    ('customer_scopes','id'),('customer_scopes','workspace_id'),('customer_scopes','status'),
    ('customer_scope_locations','workspace_id'),('customer_scope_locations','scope_id'),('customer_scope_locations','location_id'),('customer_scope_locations','valid_from'),
    ('crm_contacts','id'),('crm_contacts','workspace_id'),('crm_contacts','scope_id'),('crm_contacts','created_at'),
    ('crm_contact_points','id'),('crm_contact_points','workspace_id'),('crm_contact_points','scope_id'),('crm_contact_points','contact_id'),
    ('crm_contact_points','kind'),('crm_contact_points','value'),('crm_contact_points','created_at'),
    ('crm_consent_events','workspace_id'),('crm_consent_events','scope_id'),('crm_consent_events','contact_id'),
    ('crm_consent_events','purpose'),('crm_consent_events','action')
  ) as e(table_name,column_name)
  where not exists(select 1 from pg_catalog.pg_attribute a where a.attrelid=to_regclass('public.'||e.table_name)
    and a.attname=e.column_name and a.attnum>0 and not a.attisdropped and a.attnotnull);
  if missing_columns is not null then raise exception 'Colonnes obligatoires nullable ou absentes : %', missing_columns; end if;

  for item in select * from (values
    ('customer_scope_locations_scope_fk_1022','customer_scope_locations','customer_scopes',array['workspace_id','scope_id'],array['workspace_id','id']),
    ('customer_scope_locations_site_fk_1022','customer_scope_locations','merchants',array['workspace_id','location_id'],array['workspace_id','id']),
    ('crm_contacts_scope_fk_1033','crm_contacts','customer_scopes',array['workspace_id','scope_id'],array['workspace_id','id']),
    ('crm_contact_points_contact_fk_1033','crm_contact_points','crm_contacts',array['workspace_id','scope_id','contact_id'],array['workspace_id','scope_id','id']),
    ('crm_consent_point_fk_1033','crm_consent_events','crm_contact_points',array['workspace_id','scope_id','contact_id','contact_point_id'],array['workspace_id','scope_id','contact_id','id'])
  ) as expected(name,source_table,target_table,source_columns,target_columns) loop
    if not exists(select 1 from pg_catalog.pg_constraint c where c.conname=item.name and c.contype='f' and c.convalidated
      and c.conrelid=to_regclass('public.'||item.source_table) and c.confrelid=to_regclass('public.'||item.target_table)
      and c.confdeltype='r' and c.confupdtype='a'
      and array(select a.attname::text from unnest(c.conkey) with ordinality k(num,ord) join pg_catalog.pg_attribute a on a.attrelid=c.conrelid and a.attnum=k.num order by k.ord)=item.source_columns
      and array(select a.attname::text from unnest(c.confkey) with ordinality k(num,ord) join pg_catalog.pg_attribute a on a.attrelid=c.confrelid and a.attnum=k.num order by k.ord)=item.target_columns) then
      raise exception 'Clé étrangère absente ou incompatible : %', item.name;
    end if;
  end loop;
  for item in select * from (values
    ('customer_scopes_workspace_id_id_1022','customer_scopes',array['workspace_id','id']),
    ('crm_contacts_scope_id_1033','crm_contacts',array['workspace_id','scope_id','id'])
  ) as expected(name,table_name,columns) loop
    if not exists(select 1 from pg_catalog.pg_constraint c where c.conname=item.name and c.contype='u' and c.convalidated
      and c.conrelid=to_regclass('public.'||item.table_name)
      and array(select a.attname::text from unnest(c.conkey) with ordinality k(num,ord) join pg_catalog.pg_attribute a on a.attrelid=c.conrelid and a.attnum=k.num order by k.ord)=item.columns) then
      raise exception 'Contrainte d’unicité absente ou incompatible : %', item.name;
    end if;
  end loop;
  select c.conname into invalid_constraint from pg_catalog.pg_constraint c
    where c.conname='customer_scope_locations_no_overlap_1022' and c.conrelid=to_regclass('public.customer_scope_locations')
      and c.contype='x' and c.convalidated and not c.condeferrable
      and pg_catalog.pg_get_constraintdef(c.oid) not like '% WHERE %' and pg_catalog.pg_get_constraintdef(c.oid) like '%location_id WITH =%'
      and pg_catalog.pg_get_constraintdef(c.oid) like '%tstzrange%' and pg_catalog.pg_get_constraintdef(c.oid) like '%WITH &&%';
  if invalid_constraint is null then raise exception 'Contrainte d’exclusion des scopes absente ou incompatible'; end if;
  if not exists(select 1 from pg_catalog.pg_constraint c where c.conname='crm_consent_grant_evidence_1033'
    and c.conrelid=to_regclass('public.crm_consent_events') and c.contype='c' and c.convalidated
    and pg_catalog.pg_get_constraintdef(c.oid) like '%evidence_ref%' and pg_catalog.pg_get_constraintdef(c.oid) like '%granted%') then
    raise exception 'Contrainte de preuve du consentement absente ou incompatible';
  end if;

  for item in select * from (values ('crm_contacts'),('crm_contact_points')) expected(table_name) loop
    if not exists(select 1 from pg_catalog.pg_attrdef d join pg_catalog.pg_attribute a on a.attrelid=d.adrelid and a.attnum=d.adnum
      where d.adrelid=to_regclass('public.'||item.table_name) and a.attname='id' and pg_catalog.pg_get_expr(d.adbin,d.adrelid) like '%gen_random_uuid%')
      or exists(select 1 from pg_catalog.pg_attribute a where a.attrelid=to_regclass('public.'||item.table_name) and a.attnum>0 and not a.attisdropped
        and a.attnotnull and not a.atthasdef and a.attgenerated='' and a.attidentity=''
        and ((item.table_name='crm_contacts' and a.attname not in ('workspace_id','scope_id'))
          or (item.table_name='crm_contact_points' and a.attname not in ('workspace_id','scope_id','contact_id','kind','value')))) then
      raise exception 'Valeurs par défaut ou colonnes obligatoires incompatibles : %', item.table_name;
    end if;
  end loop;

  for item in select * from (values ('customer_scopes'),('customer_scope_locations'),('crm_contacts'),('crm_contact_points'),('crm_consent_events'),('merchant_workspace_memberships'),('merchant_membership_locations')) expected(table_name) loop
    if not exists(select 1 from pg_catalog.pg_class c where c.oid=to_regclass('public.'||item.table_name) and c.relkind in ('r','p') and c.relrowsecurity
      and not pg_catalog.has_table_privilege('anon',c.oid,'select,insert,update,delete,truncate,references,trigger')
      and not pg_catalog.has_table_privilege('authenticated',c.oid,'select,insert,update,delete,truncate,references,trigger')
      and pg_catalog.has_table_privilege('service_role',c.oid,'select')) then
      raise exception 'RLS ou privilèges incompatibles : %', item.table_name;
    end if;
  end loop;
  if not pg_catalog.has_table_privilege('service_role',to_regclass('public.merchants'),'select')
    or not pg_catalog.has_table_privilege('service_role',to_regclass('public.crm_contacts'),'insert')
    or not pg_catalog.has_table_privilege('service_role',to_regclass('public.crm_contact_points'),'insert')
    or pg_catalog.has_table_privilege('service_role',to_regclass('public.crm_consent_events'),'insert,update,delete,truncate,references,trigger') then
    raise exception 'Privilèges de service incompatibles';
  end if;
  if not exists(select 1 from pg_catalog.pg_class c where c.oid=to_regclass('public.crm_consent_preferences') and c.relkind='v'
    and c.reloptions @> array['security_invoker=true'] and pg_catalog.has_table_privilege('service_role',c.oid,'select')
    and not pg_catalog.has_table_privilege('anon',c.oid,'select,insert,update,delete,truncate,references,trigger')
    and not pg_catalog.has_table_privilege('authenticated',c.oid,'select,insert,update,delete,truncate,references,trigger')
    and not pg_catalog.has_table_privilege('service_role',c.oid,'insert,update,delete,truncate,references,trigger')
    and pg_catalog.pg_get_viewdef(c.oid) like '%crm_consent_events%' and pg_catalog.pg_get_viewdef(c.oid) like '%bool_or%'
    and pg_catalog.pg_get_viewdef(c.oid) like '%opposed%') then
    raise exception 'Vue des préférences ou privilèges incompatibles';
  end if;
  if not exists(select 1 from pg_catalog.pg_trigger t where t.tgrelid=to_regclass('public.crm_contact_points')
    and t.tgname='crm_contact_point_value_guard_1033' and not t.tgisinternal and t.tgenabled in ('O','A')
    and t.tgfoid=to_regprocedure('public.protect_crm_contact_point_value_1033()')
    and exists(select 1 from pg_catalog.pg_proc p where p.oid=t.tgfoid and p.prosecdef
      and p.proconfig @> array['search_path=pg_catalog, public']
      and not pg_catalog.has_function_privilege('anon',p.oid,'execute')
      and not pg_catalog.has_function_privilege('authenticated',p.oid,'execute')
      and not pg_catalog.has_function_privilege('service_role',p.oid,'execute')
      and lower(pg_catalog.pg_get_functiondef(p.oid)) like '%new.value is distinct from old.value%')) then
    raise exception 'Protection du point de contact absente ou désactivée';
  end if;
end $$;

-- Absence of the history table is a documented limitation, not proof that a
-- version was never applied. Prior manual application is verified separately.
select '1045-catalogue-v2' as revision_precontrole, true as catalogue_conforme,
  case when to_regclass('supabase_migrations.schema_migrations') is null then 'absent_verification_manuelle'
       else 'present_version_non_enregistree' end as historique,
  'Confirmer projet, historique manuel et sauvegarde ; aucune donnée modifiée' as limite;
