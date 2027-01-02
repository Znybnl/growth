-- #1188 : vérifier le schéma présent avant l’installation.
select
  to_regclass('crm_source_recovery.checkpoint') is not null
    and to_regprocedure('public.contacts_rollout_history_1182(text,text,text,jsonb)') is not null
    as contacts_standard_present,
  coalesce((
    select md5(replace(p.prosrc, chr(13), '')) = 'ce3b952679caee507a259b680061c62e'
      and pg_get_userbyid(p.proowner) = current_user
      and has_table_privilege(to_regclass('crm_source_recovery.erasure'), 'SELECT')
    from pg_proc p where p.oid = to_regprocedure(
      'crm_source_recovery.contacts_standard_history_1182(text,text,text,text,integer,integer,boolean,text,text,text,text)')
  ), false) as definition_1184_et_proprietaire_conformes,
  not exists (
    select from (values
      ('public.contacts_home_standard_indicators_r10(text,text,text,boolean)'),
      ('crm_source_recovery.contacts_standard_access_r10(text,text,text,boolean)'),
      ('crm_source_recovery.contacts_standard_game_facts_r10(text,text,timestamptz)'),
      ('crm_source_recovery.contacts_standard_manual_facts_r10(text,uuid)'),
      ('crm_source_recovery.contacts_standard_group_key_r10(text,text)')
    ) expected(signature) where to_regprocedure(expected.signature) is not null
  ) as extension_absente;
