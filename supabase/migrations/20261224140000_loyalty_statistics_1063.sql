begin;
set local search_path = pg_catalog, public;

-- Indexes support the period scan and the historical first-stamp lookup.
create index loyalty_stats_period_1063 on public.loyalty_stamps_1051 (workspace_id, scope_id, created_at, program_id, location_id) include (contact_id);
create index loyalty_stats_first_1063 on public.loyalty_stamps_1051 (workspace_id, scope_id, contact_id, created_at, id) include (program_id, location_id);

-- Only the trusted application server can execute this function. Access is
-- independently checked against authoritative rows in the same SQL snapshot.
create function public.loyalty_statistics_1063(
 p_user text, p_workspace text, p_location text, p_scope uuid,
 p_start timestamptz, p_end timestamptz, p_program uuid, p_sites text[]
) returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public as $$
begin
 if p_user is null or p_workspace is null or p_location is null or p_scope is null then return null; end if;
 if p_start is null or p_end is null or not isfinite(p_start) or not isfinite(p_end)
    or p_start >= p_end or p_end - p_start > interval '3660 days' then raise exception 'invalid period'; end if;
 if not exists (
  select 1 from public.merchant_workspace_memberships m
  join public.merchants l on l.id=p_location and l.workspace_id=m.workspace_id and l.location_status='active'
  join public.customer_scopes s on s.id=p_scope and s.workspace_id=m.workspace_id and s.status='active'
  where m.merchant_user_id=p_user and m.workspace_id=p_workspace and m.status='active'
    and m.role in ('owner','admin','manager','analyst')
    and exists(select 1 from public.merchant_membership_locations ml where ml.membership_id=m.id and ml.merchant_id=p_location)
    and exists(select 1 from public.customer_scope_locations sl where sl.workspace_id=p_workspace and sl.scope_id=p_scope and sl.location_id=p_location and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now()))
    and not exists(select 1 from public.customer_scope_locations sl where sl.workspace_id=p_workspace and sl.scope_id=p_scope and not exists(select 1 from public.merchant_membership_locations ml where ml.membership_id=m.id and ml.merchant_id=sl.location_id))
 ) then return null; end if;
 if p_program is not null and not exists(select 1 from public.loyalty_programs_1051 p where p.id=p_program and p.workspace_id=p_workspace and p.scope_id=p_scope) then raise exception 'invalid program'; end if;
 if p_sites is not null and (cardinality(p_sites) not between 1 and 100 or array_position(p_sites,null) is not null
    or (select count(distinct site) from unnest(p_sites) site) <> cardinality(p_sites)
    or exists(select 1 from unnest(p_sites) site where not exists(select 1 from public.customer_scope_locations sl where sl.workspace_id=p_workspace and sl.scope_id=p_scope and sl.location_id=site))) then raise exception 'invalid sites'; end if;
 return (
  with first_stamps as (
   select distinct on (s.contact_id) s.contact_id,s.created_at,s.location_id
   from public.loyalty_stamps_1051 s
   where s.workspace_id=p_workspace and s.scope_id=p_scope and (p_program is null or s.program_id=p_program)
   order by s.contact_id,s.created_at,s.id
  ), activity as (
   select s.contact_id from public.loyalty_stamps_1051 s
   where s.workspace_id=p_workspace and s.scope_id=p_scope and s.created_at>=p_start and s.created_at<p_end
     and (p_program is null or s.program_id=p_program) and (p_sites is null or s.location_id=any(p_sites))
  )
  select jsonb_build_object('stamps',count(*),'activeClients',count(distinct contact_id),
   'newClients',(select count(*) from first_stamps f where f.created_at>=p_start and f.created_at<p_end and (p_sites is null or f.location_id=any(p_sites)))) from activity
 );
end $$;
revoke all on function public.loyalty_statistics_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[]) from public,anon,authenticated,service_role;
grant execute on function public.loyalty_statistics_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[]) to service_role;
commit;
