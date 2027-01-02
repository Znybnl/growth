-- #1188 : vérifier la définition et les droits des lecteurs installés.
with reader as (
  select p.proowner, p.prosrc
  from pg_proc p where p.oid = to_regprocedure(
    'crm_source_recovery.contacts_standard_history_1182(text,text,text,text,integer,integer,boolean,text,text,text,text)')
),
expected(signature, body_hash, exposed, pinned_path) as (values
  ('public.contacts_home_standard_indicators_r10(text,text,text,boolean)', '567f90305cd902e275615e3f96d707c5', true, true),
  ('crm_source_recovery.contacts_standard_access_r10(text,text,text,boolean)', '7d311cd18223f83fdaf08820c40689e3', false, true),
  ('crm_source_recovery.contacts_standard_game_facts_r10(text,text,timestamptz)', '3457f585e449e96b6974924395ad60ab', false, true),
  ('crm_source_recovery.contacts_standard_manual_facts_r10(text,uuid)', 'b4ba11e56a21e039112f754f646fc1cd', false, true),
  ('crm_source_recovery.contacts_standard_group_key_r10(text,text)', '2844ef2781b4f2c6e1d229d400d9ee3b', false, false)
),
functions as (
  select p.oid, p.prosrc, p.proowner, p.prosecdef, p.proconfig, e.signature, e.body_hash, e.exposed, e.pinned_path
  from expected e left join pg_proc p on p.oid = to_regprocedure(e.signature)
)
select
  coalesce((select md5(replace(r.prosrc, chr(13), '')) = 'b8e362663077016ed224ecccc9b12420' from reader r), false)
    as lecteur_partage_conforme,
  not exists (
    select from functions f where md5(replace(f.prosrc, chr(13), '')) is distinct from f.body_hash
  ) as fonctions_conformes,
  not exists (
    select from functions f
    where f.oid is null or f.proowner is distinct from (select r.proowner from reader r)
      or f.prosecdef is distinct from f.exposed
      or (f.pinned_path and not coalesce(f.proconfig @> array['search_path=pg_catalog'], false))
      or (f.signature = 'crm_source_recovery.contacts_standard_game_facts_r10(text,text,timestamptz)'
        and not coalesce(f.proconfig @> array['row_security=off'], false))
      or (not f.pinned_path and f.proconfig is not null)
      or has_function_privilege('service_role', f.oid, 'EXECUTE') is distinct from f.exposed
      or has_function_privilege('anon', f.oid, 'EXECUTE')
      or has_function_privilege('authenticated', f.oid, 'EXECUTE')
  ) as privileges_conformes,
  coalesce((select pg_get_userbyid(r.proowner) = current_user from reader r), false)
    and not exists (
      select from (values ('public.leads'), ('public.campaigns'), ('public.archived_leads'),
        ('crm_source_recovery.erasure')) required(relation)
      cross join lateral (select to_regclass(required.relation) as oid) r
      where r.oid is null or not has_table_privilege(r.oid,'SELECT') or row_security_active(r.oid)
    ) as lectures_sans_filtrage_rls;
