with expected(name, result_type, relation_name, trigger_name) as (values
 ('normalize_lead_consent_evidence','trigger','leads','leads_normalize_consent_evidence'),
 ('require_lead_capture_consent','trigger','leads','leads_require_lead_capture_consent'),
 ('rls_auto_enable','event_trigger',null,'ensure_rls'),
 ('snapshot_draw_session_configuration','trigger','draw_sessions','draw_sessions_snapshot_configuration'),
 ('sync_lead_configuration_from_draw_session','trigger','draw_sessions','draw_sessions_sync_lead_configuration')
), checked as (
 select x.*,p.oid,p.proacl,p.proowner,p.prosecdef,p.prorettype
 from expected x left join pg_proc p on p.oid=to_regprocedure(format('public.%I()',x.name))
)
select
 not exists(select 1 from pg_roles where rolname='okado_google_validator_1077') as validator_absent,
 (select count(*)=5 and bool_and(oid is not null and prosecdef and pg_get_userbyid(proowner)='postgres' and prorettype::regtype::text=result_type) from checked) as fonctions_attendues,
 (select bool_and(exists(select 1 from aclexplode(coalesce(c.proacl,acldefault('f',c.proowner))) a where a.grantee=0 and a.privilege_type='EXECUTE')) from checked c) as public_actuellement_autorise,
 (select bool_and(not exists(select 1 from (values ('anon'),('authenticated'),('service_role')) r(name) where not exists(select 1 from aclexplode(c.proacl) a join pg_roles pr on pr.oid=a.grantee where pr.rolname=r.name and a.privilege_type='EXECUTE'))) from checked c) as droits_explicites_applicatifs_presents,
 (select bool_and(case when result_type='trigger' then exists(select 1 from pg_trigger t join pg_class r on r.oid=t.tgrelid join pg_namespace n on n.oid=r.relnamespace where t.tgfoid=c.oid and not t.tgisinternal and n.nspname='public' and r.relname=c.relation_name and t.tgname=c.trigger_name) else exists(select 1 from pg_event_trigger et where et.evtfoid=c.oid and et.evtname=c.trigger_name) end) from checked c) as declencheurs_attendus_presents,
 not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname not in ('pg_catalog','information_schema') and n.nspname not like 'pg_%' and p.prosecdef and (n.nspname='public' or exists(select 1 from aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) a where a.grantee=0 and a.privilege_type='USAGE')) and exists(select 1 from aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a where a.grantee=0 and a.privilege_type='EXECUTE') and p.oid not in (select oid from checked where oid is not null)) as aucune_autre_fonction_privilegiee_publique;
