-- One read-only result; no tokens or personal data are returned.
select
  (select count(*)=2 and bool_and(c.relrowsecurity)
   from pg_class c join pg_namespace n on n.oid=c.relnamespace
   where n.nspname='public' and c.relname in ('crm_erasure_journal','crm_erasure_journal_head')) as rls_active,
  (select count(*)=2 and bool_and(
    not has_table_privilege('anon',c.oid,'select,insert,update,delete,truncate,references,trigger')
    and not has_table_privilege('authenticated',c.oid,'select,insert,update,delete,truncate,references,trigger')
    and has_table_privilege('service_role',c.oid,'select')
    and not has_table_privilege('service_role',c.oid,'insert,update,delete,truncate,references,trigger')
    and not exists(select 1 from aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a where a.grantee=0))
   from pg_class c join pg_namespace n on n.oid=c.relnamespace
   where n.nspname='public' and c.relname in ('crm_erasure_journal','crm_erasure_journal_head')) as grants_corrects,
  (select count(*)=0 from pg_policy p join pg_class c on c.oid=p.polrelid join pg_namespace n on n.oid=c.relnamespace
   where n.nspname='public' and c.relname in ('crm_erasure_journal','crm_erasure_journal_head')) as aucune_politique,
  (select count(*)=1 and bool_and(p.prosecdef and not has_function_privilege('anon',p.oid,'execute')
    and not has_function_privilege('authenticated',p.oid,'execute') and has_function_privilege('service_role',p.oid,'execute'))
   from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='append_crm_erasure_1038') as fonction_privee,
  (select revision from public.crm_erasure_journal_head where singleton) as revision,
  (select count(*) from public.crm_erasure_journal) as evenements;
