begin;
set local search_path=pg_catalog,public;

-- Preserve the existing session, expiry, rotation and rate-limit checks.
alter function public.loyalty_present_1062(text,uuid,text) rename to loyalty_present_base_1066;
revoke all on function public.loyalty_present_base_1066(text,uuid,text) from public,anon,authenticated,service_role;

create function public.loyalty_present_1062(p_session text,p_scope uuid,p_digest text)
returns timestamptz language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare v_workspace text;
begin
  -- Follow checkout's session-before-scope lock order. The original function
  -- rechecks expiry after any wait on the pilot authorization locks.
  select workspace_id into v_workspace from public.loyalty_sessions
    where token_digest=p_session and scope_id=p_scope and revoked_at is null and expires_at>clock_timestamp() for share;
  if not found or not public.loyalty_pilot_scope_allowed_1066(v_workspace,p_scope) then return null; end if;
  return public.loyalty_present_base_1066(p_session,p_scope,p_digest);
end $$;
revoke all on function public.loyalty_present_1062(text,uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.loyalty_present_1062(text,uuid,text) to service_role;
commit;
