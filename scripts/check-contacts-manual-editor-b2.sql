-- Read-only. This checks SQL objects and ACLs only.
with routines as (
  select to_regprocedure('public.contacts_manual_editor_b2(text,text,text,uuid,uuid,uuid)') as reader,
    to_regprocedure('public.contacts_manual_save_b2(text,text,text,uuid,uuid,uuid,uuid,integer,text,text,text,boolean)') as writer,
    to_regprocedure('public.contacts_manual_access_b2(text,text,text,uuid)') as guard
), acl as (
  select r as oid, a.grantee, a.privilege_type
  from routines cross join lateral unnest(array[reader,writer,guard]) as ids(r)
  join pg_proc p on p.oid=r
  cross join lateral aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
)
select
  reader is not null and writer is not null and guard is not null as functions_present,
  exists(select 1 from pg_class where oid=to_regclass('public.contacts_manual_receipts_b2') and relrowsecurity) as receipts_rls,
  exists(select 1 from pg_constraint where conrelid=to_regclass('public.contacts_manual_receipts_b2')
    and contype='f' and confdeltype='c' and confrelid=to_regclass('public.crm_contacts')) as erasure_cascades,
  coalesce(has_function_privilege('service_role',reader,'execute'),false)
    and coalesce(has_function_privilege('service_role',writer,'execute'),false)
    and not coalesce(has_function_privilege('service_role',guard,'execute'),true) as service_access_expected,
  not exists(select 1 from acl where grantee in (0,'anon'::regrole,'authenticated'::regrole)
    and privilege_type='EXECUTE') as browser_denied,
  not has_table_privilege('service_role','public.contacts_manual_receipts_b2','select') as receipts_private
from routines;
