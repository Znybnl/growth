begin;
set local search_path=pg_catalog,public;
-- Fail closed if the five observed objects, their owners, grants or trigger
-- bindings differ. Only PUBLIC is changed; application grants remain intact.
do $$
declare item record; target oid; expected record;
begin
 if exists(select 1 from pg_roles where rolname='okado_google_validator_1077') then raise exception 'Validator role already exists'; end if;
 for item in select * from (values
  ('normalize_lead_consent_evidence','trigger','leads','leads_normalize_consent_evidence'),
  ('require_lead_capture_consent','trigger','leads','leads_require_lead_capture_consent'),
  ('rls_auto_enable','event_trigger',null,'ensure_rls'),
  ('snapshot_draw_session_configuration','trigger','draw_sessions','draw_sessions_snapshot_configuration'),
  ('sync_lead_configuration_from_draw_session','trigger','draw_sessions','draw_sessions_sync_lead_configuration')
 ) as x(name,result_type,relation_name,trigger_name) loop
  target:=to_regprocedure(format('public.%I()',item.name));
  select p.oid,p.proacl,p.proowner,p.prosecdef,p.prorettype into expected from pg_proc p where p.oid=target;
  if not found or not expected.prosecdef or pg_get_userbyid(expected.proowner)<>'postgres' or expected.prorettype::regtype::text<>item.result_type then raise exception 'Unexpected function configuration'; end if;
  if not exists(select 1 from aclexplode(coalesce(expected.proacl,acldefault('f',expected.proowner))) a where a.grantee=0 and a.privilege_type='EXECUTE') then raise exception 'Expected PUBLIC grant missing'; end if;
  if exists(select 1 from (values ('anon'),('authenticated'),('service_role')) r(name) where not exists(select 1 from aclexplode(expected.proacl) a join pg_roles pr on pr.oid=a.grantee where pr.rolname=r.name and a.privilege_type='EXECUTE')) then raise exception 'Expected explicit application grant missing'; end if;
  if item.result_type='trigger' then
   if not exists(select 1 from pg_trigger t join pg_class r on r.oid=t.tgrelid join pg_namespace n on n.oid=r.relnamespace where t.tgfoid=target and not t.tgisinternal and n.nspname='public' and r.relname=item.relation_name and t.tgname=item.trigger_name) then raise exception 'Expected trigger missing'; end if;
  elsif not exists(select 1 from pg_event_trigger et where et.evtfoid=target and et.evtname=item.trigger_name) then raise exception 'Expected event trigger missing'; end if;
 end loop;
 if exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname not in ('pg_catalog','information_schema') and n.nspname not like 'pg_%' and p.prosecdef and (n.nspname='public' or exists(select 1 from aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) a where a.grantee=0 and a.privilege_type='USAGE')) and exists(select 1 from aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a where a.grantee=0 and a.privilege_type='EXECUTE') and p.oid not in (to_regprocedure('public.normalize_lead_consent_evidence()'),to_regprocedure('public.require_lead_capture_consent()'),to_regprocedure('public.rls_auto_enable()'),to_regprocedure('public.snapshot_draw_session_configuration()'),to_regprocedure('public.sync_lead_configuration_from_draw_session()'))) then raise exception 'Other PUBLIC privileged functions present'; end if;
end $$;
revoke execute on function public.normalize_lead_consent_evidence(),public.require_lead_capture_consent(),public.rls_auto_enable(),public.snapshot_draw_session_configuration(),public.sync_lead_configuration_from_draw_session() from public;
commit;
