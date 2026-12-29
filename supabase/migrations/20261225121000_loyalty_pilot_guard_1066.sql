begin;
set local search_path = pg_catalog, public;

-- Primitive for future guarded transactions. It is not a complete application
-- gate: callers must also enforce the global flag and authenticate the actor.
-- Locks are held through transaction end, so revocation waits for an accepted
-- operation and operations arriving after revocation observe the new state.
create function public.loyalty_pilot_site_allowed_1066(
  p_workspace text, p_scope uuid, p_location text, p_read_only boolean
) returns boolean language plpgsql volatile security definer
set search_path = pg_catalog, public as $$
declare v_state text; v_from timestamptz; v_until timestamptz;
begin
  if p_workspace is null or p_scope is null or p_location is null or p_read_only is null then return false; end if;
  perform 1 from public.customer_scopes where workspace_id=p_workspace and id=p_scope and status='active' for share;
  if not found then return false; end if;
  select state into v_state from public.loyalty_pilot_authorizations_1066
    where workspace_id=p_workspace and scope_id=p_scope and location_id=p_location for share;
  if not found or (v_state <> 'active' and not (p_read_only and v_state='suspended')) then return false; end if;
  perform 1 from public.merchants where workspace_id=p_workspace and id=p_location and location_status='active' for share;
  if not found then return false; end if;
  select valid_from,valid_until into v_from,v_until from public.customer_scope_locations
    where workspace_id=p_workspace and scope_id=p_scope and location_id=p_location
      and valid_from <= clock_timestamp() and (valid_until is null or valid_until > clock_timestamp())
    order by valid_from desc limit 1 for share;
  if not found then return false; end if;
  return v_from <= clock_timestamp() and (v_until is null or v_until > clock_timestamp());
end $$;
revoke all on function public.loyalty_pilot_site_allowed_1066(text,uuid,text,boolean) from public,anon,authenticated,service_role;
grant execute on function public.loyalty_pilot_site_allowed_1066(text,uuid,text,boolean) to service_role;
comment on function public.loyalty_pilot_site_allowed_1066(text,uuid,text,boolean) is
  'Transactional pilot-site primitive; caller must also enforce global flag and actor authorization.';
commit;
