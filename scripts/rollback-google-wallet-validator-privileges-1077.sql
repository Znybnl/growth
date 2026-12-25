begin;
set local search_path=pg_catalog,public;
-- Do not restore PUBLIC access while the validator security boundary exists.
do $$ begin
 if exists(select 1 from pg_roles where rolname='okado_google_validator_1077') then raise exception 'Rollback refused: validator role exists'; end if;
 if to_regprocedure('public.normalize_lead_consent_evidence()') is null or to_regprocedure('public.require_lead_capture_consent()') is null or to_regprocedure('public.rls_auto_enable()') is null or to_regprocedure('public.snapshot_draw_session_configuration()') is null or to_regprocedure('public.sync_lead_configuration_from_draw_session()') is null then raise exception 'Rollback refused: function missing'; end if;
end $$;
grant execute on function public.normalize_lead_consent_evidence(),public.require_lead_capture_consent(),public.rls_auto_enable(),public.snapshot_draw_session_configuration(),public.sync_lead_configuration_from_draw_session() to public;
commit;
