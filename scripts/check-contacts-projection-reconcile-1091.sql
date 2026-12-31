-- Read-only catalogue check; emits no customer or token data.
with f as (select to_regprocedure('public.contacts_projection_reconcile_1091(text,integer)') as reconcile,
  to_regprocedure('public.contacts_projection_capture_transition_1091()') as capture_transition,
  to_regprocedure('public.contacts_projection_campaign_move_1091()') as campaign_move)
select reconcile is not null and capture_transition is not null and campaign_move is not null as functions_present,
  not coalesce(has_function_privilege('service_role',reconcile,'execute'),true)
    and not coalesce(has_function_privilege('service_role',capture_transition,'execute'),true)
    and not coalesce(has_function_privilege('service_role',campaign_move,'execute'),true)
    and not coalesce(has_function_privilege('anon',reconcile,'execute'),true)
    and not coalesce(has_function_privilege('authenticated',reconcile,'execute'),true)
    and not exists(select 1 from pg_proc p, lateral aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
      where p.oid in (reconcile,capture_transition,campaign_move) and a.grantee=0 and a.privilege_type='EXECUTE') as functions_private,
  exists(select 1 from pg_trigger where tgrelid=to_regclass('public.contacts_projection_capture_1091')
    and tgname='contacts_projection_capture_transition_1091' and not tgisinternal)
    and exists(select 1 from pg_trigger where tgrelid=to_regclass('public.campaigns')
      and tgname='contacts_projection_campaign_move_1091' and not tgisinternal) as triggers_present
from f;
