begin;
set local search_path=pg_catalog,public;

-- Requeue stale or missing authoritative sources in bounded pages. The reader
-- already refuses exposure until these discrepancies and the queue are empty.
create or replace function public.contacts_projection_reconcile_1091(p_location text,p_limit integer)
returns integer language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare v_count integer;
begin
  if p_location is null or p_limit is null or p_limit not between 1 and 200 then raise exception 'Invalid projection reconciliation'; end if;
  if public.contacts_history_erasure_unverified_1091() or not coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false) then return 0; end if;
  insert into public.contacts_projection_pending_1091(lead_id,campaign_id,priority)
  select s.source_id,s.source_parent_id,1 from public.contacts_projection_sources_1091 s
  left join public.leads l on l.id::text=s.source_id
  left join public.campaigns c on c.id=l.campaign_id and c.merchant_id=p_location
  where s.location_id=p_location and s.source_kind='lead' and s.source_parent_id is not null
    and (l.id is null or c.id is null or l.campaign_id::text is distinct from s.source_parent_id
      or l.first_name is distinct from s.first_name or l.email is distinct from s.email or l.created_at is distinct from s.source_at
      or public.contacts_history_lead_visible_1091(s.workspace_id,s.source_id) is distinct from true
      or exists(select 1 from public.archived_leads a where a.id=l.id))
  order by s.workspace_id,s.source_id limit p_limit on conflict(lead_id,campaign_id) do nothing;
  get diagnostics v_count=row_count;
  return v_count;
end $$;
revoke all on function public.contacts_projection_reconcile_1091(text,integer) from public,anon,authenticated,service_role;

-- A capture gap invalidates every checkpoint. No source is made visible by
-- this transition; the next wake rescans and reconciles before readiness.
create function public.contacts_projection_capture_transition_1091()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  if new.enabled is distinct from old.enabled then
    update public.contacts_projection_bootstrap_1091 set cursor_id=null,scan_complete=false,updated_at=clock_timestamp();
  end if;
  return new;
end $$;
create trigger contacts_projection_capture_transition_1091 after update of enabled on public.contacts_projection_capture_1091
  for each row execute function public.contacts_projection_capture_transition_1091();

-- A moved game invalidates both sites without scanning participants on the
-- merchant's request path. Subsequent wakes rebuild each site separately.
create function public.contacts_projection_campaign_move_1091()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  if new.merchant_id is distinct from old.merchant_id and coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false) then
    update public.contacts_projection_bootstrap_1091 set cursor_id=null,scan_complete=false,updated_at=clock_timestamp()
      where location_id in (old.merchant_id::text,new.merchant_id::text);
  end if;
  return new;
end $$;
create trigger contacts_projection_campaign_move_1091 after update of merchant_id on public.campaigns
  for each row execute function public.contacts_projection_campaign_move_1091();
revoke all on function public.contacts_projection_capture_transition_1091() from public,anon,authenticated,service_role;
revoke all on function public.contacts_projection_campaign_move_1091() from public,anon,authenticated,service_role;
commit;
