-- #1188 : vérifier la définition et les droits des lecteurs installés.
with expected(signature, exposed) as (values
  ('public.contacts_home_standard_indicators_r10(text,text,text,boolean)', true),
  ('crm_source_recovery.contacts_standard_access_r10(text,text,text,boolean)', false),
  ('crm_source_recovery.contacts_standard_game_facts_r10(text,text,timestamptz)', false),
  ('crm_source_recovery.contacts_standard_manual_facts_r10(text,uuid)', false),
  ('crm_source_recovery.contacts_standard_group_key_r10(text,text)', false)
),
functions as (
  select p.oid, p.prosrc, p.prosecdef, p.proconfig, e.exposed
  from expected e left join pg_proc p on p.oid = to_regprocedure(e.signature)
)
select
  coalesce((
    select md5(replace(p.prosrc, chr(13), '')) = 'b8e362663077016ed224ecccc9b12420'
    from pg_proc p where p.oid = to_regprocedure(
      'crm_source_recovery.contacts_standard_history_1182(text,text,text,text,integer,integer,boolean,text,text,text,text)')
  ), false) as lecteur_partage_conforme,
  coalesce((
    select md5(replace(f.prosrc, chr(13), '')) = '567f90305cd902e275615e3f96d707c5'
    from functions f where f.exposed
  ), false) as agregat_conforme,
  not exists (
    select from functions f
    where f.oid is null or f.prosecdef is distinct from f.exposed
      or not coalesce(f.proconfig @> array['search_path=pg_catalog'], false)
      or has_function_privilege('service_role', f.oid, 'EXECUTE') is distinct from f.exposed
      or has_function_privilege('anon', f.oid, 'EXECUTE')
      or has_function_privilege('authenticated', f.oid, 'EXECUTE')
  ) as privileges_conformes;
