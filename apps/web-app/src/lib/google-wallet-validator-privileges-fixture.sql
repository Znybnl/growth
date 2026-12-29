-- Synthetic fixture only: reproduces the observed privileges without real data.
create table public.leads(id integer);
create table public.draw_sessions(id integer);
create table public.validator_privilege_test_audit(name text);
create function public.normalize_lead_consent_evidence() returns trigger language plpgsql security definer as $$begin insert into public.validator_privilege_test_audit values('normalize');return new;end$$;
create function public.require_lead_capture_consent() returns trigger language plpgsql security definer as $$begin insert into public.validator_privilege_test_audit values('require');return new;end$$;
create function public.snapshot_draw_session_configuration() returns trigger language plpgsql security definer as $$begin insert into public.validator_privilege_test_audit values('snapshot');return new;end$$;
create function public.sync_lead_configuration_from_draw_session() returns trigger language plpgsql security definer as $$begin insert into public.validator_privilege_test_audit values('sync');return new;end$$;
create function public.rls_auto_enable() returns event_trigger language plpgsql security definer as $$begin insert into public.validator_privilege_test_audit values('event');end$$;
create trigger leads_normalize_consent_evidence before insert on public.leads for each row execute function public.normalize_lead_consent_evidence();
create trigger leads_require_lead_capture_consent before insert on public.leads for each row execute function public.require_lead_capture_consent();
create trigger draw_sessions_snapshot_configuration before insert on public.draw_sessions for each row execute function public.snapshot_draw_session_configuration();
create trigger draw_sessions_sync_lead_configuration before insert on public.draw_sessions for each row execute function public.sync_lead_configuration_from_draw_session();
create event trigger ensure_rls on ddl_command_end execute function public.rls_auto_enable();
grant execute on function public.normalize_lead_consent_evidence(),public.require_lead_capture_consent(),public.rls_auto_enable(),public.snapshot_draw_session_configuration(),public.sync_lead_configuration_from_draw_session() to anon,authenticated,service_role;
grant insert on public.leads,public.draw_sessions to anon,authenticated,service_role;
