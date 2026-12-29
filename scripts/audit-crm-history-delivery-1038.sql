-- SQL Editor, lecture seule. Exécuter avant et après chaque étape.
-- Les états « absent », « présent » et « incohérent » décrivent les objets,
-- indépendamment d'un registre de migrations. Aucun identifiant n'est sélectionné.
with objects as (
  select
    to_regclass('public.crm_erasure_journal_head') as journal_head,
    to_regclass('public.crm_erasure_journal') as journal,
    to_regprocedure('public.append_crm_erasure_1038(bigint,text,uuid,text,text)') as append_journal,
    to_regprocedure('public.record_crm_erasure_idempotent_1038(text,uuid,text,text)') as record_erasure,
    to_regclass('public.crm_lead_qualification') as qualification,
    to_regprocedure('public.capture_crm_draw_provenance_1038()') as capture_provenance,
    to_regclass('public.crm_history_links_1038') as links,
    to_regclass('public.crm_contacts') as contacts,
    to_regclass('public.crm_contact_points') as contact_points,
    to_regclass('public.crm_consent_events') as consent_events,
    to_regprocedure('public.lock_crm_history_scope_1038(text,text,text,uuid)') as scope_lock,
    to_regprocedure('public.lock_crm_history_journal_1038()') as journal_lock,
    to_regprocedure('public.list_crm_contacts_1044(text,text,text,uuid,text,text,text,integer,integer,boolean,uuid)') as contacts_list,
    to_regprocedure('public.create_crm_contact_1044(text,text,text,uuid,text)') as contacts_create,
    to_regprocedure('public.loyalty_identity_restricted_1066(text,uuid,uuid)') as restriction
), checks as (
  select o.*,
    (select md5(btrim(regexp_replace(p.prosrc, '[[:space:]]+', ' ', 'g'))) from pg_proc p where p.oid=o.contacts_list) as list_hash,
    coalesce((select t.tgfoid=o.capture_provenance and t.tgenabled in ('O','A')
        and (t.tgtype::integer & 17)=17 and (t.tgtype::integer & 2)=0
      from pg_trigger t where t.tgrelid=to_regclass('public.draw_sessions') and t.tgname='crm_draw_provenance_1038'
        and not t.tgisinternal), false) as trigger_ok,
    exists(select 1 from pg_trigger t where t.tgrelid=to_regclass('public.draw_sessions')
      and t.tgname='crm_draw_provenance_1038' and not t.tgisinternal) as trigger_exists,
    not exists (
      select 1 from unnest(array[o.journal_head,o.journal,o.qualification,o.links]) t(oid)
      join pg_class c on c.oid=t.oid
      where not c.relrowsecurity or has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
        or has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
    ) as tables_private,
    not exists (
      select 1 from unnest(array[o.append_journal,o.record_erasure,o.scope_lock,o.journal_lock,o.contacts_list,o.contacts_create,o.restriction]) f(oid)
      where f.oid is not null and (not has_function_privilege('service_role',f.oid,'EXECUTE')
        or has_function_privilege('anon',f.oid,'EXECUTE') or has_function_privilege('authenticated',f.oid,'EXECUTE'))
    ) and (o.capture_provenance is null or (
      not has_function_privilege('service_role',o.capture_provenance,'EXECUTE')
      and not has_function_privilege('anon',o.capture_provenance,'EXECUTE')
      and not has_function_privilege('authenticated',o.capture_provenance,'EXECUTE')
    )) as rpc_private
  from objects o
)
select
  current_setting('server_version_num')::integer >= 150000 as postgres_compatible,
  to_regclass('supabase_migrations.schema_migrations') is not null as registre_versions_present,
  has_schema_privilege(current_user,'public','CREATE')
    and coalesce((select pg_has_role(current_user,p.proowner,'MEMBER') from pg_proc p where p.oid=checks.contacts_list),false)
    as role_sql_peut_preparer,
  case when num_nonnulls(journal_head,journal,append_journal)=3 then 'présent'
    when num_nonnulls(journal_head,journal,append_journal)=0 then 'absent' else 'incohérent' end as "20261220190000_journal",
  case when record_erasure is null then 'absent' else 'présent' end as "20261220210000_append_idempotent",
  case when qualification is null then 'absent' else 'présent' end as "20261220220000_qualification",
  case when trigger_ok and capture_provenance is not null then 'présent'
    when not trigger_exists and capture_provenance is null then 'absent' else 'incohérent' end as "20261220230000_provenance",
  case when num_nonnulls(links,scope_lock,journal_lock)=3 and list_hash='49534e2265bd2c0cd5ac2be0ff134e85' then 'présent'
    when num_nonnulls(links,scope_lock,journal_lock)=0 and list_hash='dd737f0c62511e6b65dabbc783111314' then 'absent'
    else 'incohérent' end as "20261229170000_bridge",
  case list_hash when 'dd737f0c62511e6b65dabbc783111314' then 'Contacts #1045'
    when '49534e2265bd2c0cd5ac2be0ff134e85' then 'Contacts #1045 et filtre #1043'
    else 'inattendue ou absente' end as definition_contacts,
  tables_private, rpc_private,
  not exists (
    select 1 from unnest(array[journal_head,journal,consent_events]) t(oid)
    where t.oid is not null and (not has_table_privilege('service_role',t.oid,'SELECT')
      or has_table_privilege('service_role',t.oid,'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER'))
  ) and (qualification is null or (
    has_table_privilege('service_role',qualification,'SELECT')
    and has_table_privilege('service_role',qualification,'INSERT')
    and has_table_privilege('service_role',qualification,'UPDATE')
    and not has_table_privilege('service_role',qualification,'DELETE,TRUNCATE,REFERENCES,TRIGGER')
  )) and (links is null or (
    has_table_privilege('service_role',links,'SELECT')
    and has_table_privilege('service_role',links,'INSERT')
    and has_table_privilege('service_role',links,'DELETE')
    and not has_table_privilege('service_role',links,'UPDATE,TRUNCATE,REFERENCES,TRIGGER')
  )) as grants_service_conformes,
  contacts is not null and contact_points is not null and not exists (
    select 1 from unnest(array[contacts,contact_points]) t(oid)
    where not has_table_privilege('service_role',t.oid,'SELECT')
      or not has_table_privilege('service_role',t.oid,'INSERT')
      or not has_table_privilege('service_role',t.oid,'UPDATE')
      or not has_table_privilege('service_role',t.oid,'DELETE')
      or has_table_privilege('service_role',t.oid,'TRUNCATE,REFERENCES,TRIGGER')
  ) as grants_service_contacts_1033_conformes,
  contacts_create is not null and restriction is not null and (
    select count(*)=13
    from unnest(array[
      'public.customer_scopes','public.customer_scope_locations','public.merchant_workspaces','public.merchants',
      'public.merchant_workspace_memberships','public.merchant_membership_locations',
      'public.crm_contacts','public.crm_contact_points','public.crm_consent_events','public.crm_consent_preferences',
      'public.leads','public.draw_sessions','public.preview_participations'
    ]) r(name) where to_regclass(r.name) is not null
  ) and to_regclass('public.archived_leads') is not null and to_regclass('public.campaigns') is not null as dependances_presentes,
  to_regprocedure('public.contacts_history_list_1091(text,text,text,text,integer,integer,boolean,text,text,text,text)') is not null as lecture_1091_presente
from checks;
