begin;
set local lock_timeout = '4s';

-- Separate from the Contacts pilot installation. This table holds evidence
-- about a projection, never contact data or a restoration authorization.
create table crm_source_recovery.contacts_home_checkpoint_r10 (
  location_id text primary key,
  revision bigint not null default 0,
  invalidated_by xid8,
  workspace_id text,
  scope_id uuid,
  verified_at timestamptz,
  check (verified_at is null or (workspace_id is not null and scope_id is not null))
);
alter table crm_source_recovery.contacts_home_checkpoint_r10 enable row level security;
revoke all on crm_source_recovery.contacts_home_checkpoint_r10 from public,anon,authenticated,service_role;

create function crm_source_recovery.invalidate_contacts_home_checkpoint_r10()
returns trigger language plpgsql security definer set search_path=pg_catalog as $$
declare writer xid8 := pg_current_xact_id();
begin
  if tg_table_name='contacts_projection_capture_1091' then
    update crm_source_recovery.contacts_home_checkpoint_r10
      set revision=revision+1,invalidated_by=writer,verified_at=null
      where location_id in (old.pilot_location,new.pilot_location)
        and (invalidated_by is distinct from writer or verified_at is not null);
    if new.pilot_location is not null then
      insert into crm_source_recovery.contacts_home_checkpoint_r10(location_id)
        values (new.pilot_location) on conflict do nothing;
    end if;
  elsif tg_op='TRUNCATE' then
    update crm_source_recovery.contacts_home_checkpoint_r10
      set revision=revision+1,invalidated_by=writer,verified_at=null
      where invalidated_by is distinct from writer or verified_at is not null;
  else
    update crm_source_recovery.contacts_home_checkpoint_r10
      set revision=revision+1,invalidated_by=writer,verified_at=null
      where location_id in (
        case when tg_op<>'INSERT' then old.location_id end,
        case when tg_op<>'DELETE' then new.location_id end
      ) and (invalidated_by is distinct from writer or verified_at is not null);
  end if;
  return null;
end
$$;
revoke all on function crm_source_recovery.invalidate_contacts_home_checkpoint_r10()
  from public,anon,authenticated,service_role;

-- Serialize registration with activation and invalidate certificates even
-- for a derived write that did not come from a routine queue worker.
lock table public.contacts_projection_capture_1091 in share row exclusive mode;
insert into crm_source_recovery.contacts_home_checkpoint_r10(location_id)
  select pilot_location from public.contacts_projection_capture_1091
  where singleton and pilot_location is not null;
create trigger contacts_home_checkpoint_r10 after update on public.contacts_projection_capture_1091
  for each row execute function crm_source_recovery.invalidate_contacts_home_checkpoint_r10();
create trigger contacts_home_checkpoint_r10 after insert or update or delete on public.contacts_projection_bootstrap_1091
  for each row execute function crm_source_recovery.invalidate_contacts_home_checkpoint_r10();
create trigger contacts_home_checkpoint_r10 after insert or update or delete on public.contacts_projection_sources_1091
  for each row execute function crm_source_recovery.invalidate_contacts_home_checkpoint_r10();
create trigger contacts_home_checkpoint_r10 after insert or update or delete on public.contacts_projection_groups_1091
  for each row execute function crm_source_recovery.invalidate_contacts_home_checkpoint_r10();
create trigger contacts_home_checkpoint_truncate_r10 after truncate on public.contacts_projection_bootstrap_1091
  for each statement execute function crm_source_recovery.invalidate_contacts_home_checkpoint_r10();
create trigger contacts_home_checkpoint_truncate_r10 after truncate on public.contacts_projection_sources_1091
  for each statement execute function crm_source_recovery.invalidate_contacts_home_checkpoint_r10();
create trigger contacts_home_checkpoint_truncate_r10 after truncate on public.contacts_projection_groups_1091
  for each statement execute function crm_source_recovery.invalidate_contacts_home_checkpoint_r10();

-- Maintenance path. The optimistic revision prevents a certificate from
-- surviving a write committed during the exhaustive verification.
create function public.refresh_contacts_home_checkpoint_r10(
  p_user text,p_workspace text,p_location text,p_scope uuid
) returns boolean language plpgsql volatile security definer set search_path=pg_catalog
set lock_timeout='150ms' as $$
declare
  previous_revision bigint;
  result jsonb;
  evidence jsonb;
begin
  if not exists (
    select 1 from public.contacts_projection_capture_1091 c cross join crm_source_recovery.checkpoint j
      where c.singleton and c.pilot_location=p_location and c.enabled and c.pilot_current_sources
        and j.singleton and not j.armed and j.suspended
  ) then return false; end if;
  select revision into previous_revision from crm_source_recovery.contacts_home_checkpoint_r10
    where location_id=p_location;
  if not found then return false; end if;

  result:=public.contacts_history_pilot_1091('loyalty_projection',p_scope,jsonb_build_object(
    'p_user',p_user,'p_workspace',p_workspace,'p_location',p_location,
    'p_query','','p_page',1,'p_limit',1,'p_source','all','p_marketing','all','p_sort','recent'
  ),null);
  evidence:=result->'projectionEvidence';
  if evidence->>'game' is distinct from 'complete' or evidence->>'manual' is distinct from 'complete'
    or evidence->>'loyalty' is distinct from 'absent'
  then return false; end if;

  update crm_source_recovery.contacts_home_checkpoint_r10 c
    set workspace_id=p_workspace,scope_id=p_scope,
        verified_at=(evidence->>'verifiedAt')::timestamptz
    where c.location_id=p_location and c.revision=previous_revision
      and not exists(select 1 from public.contacts_projection_pending_1091)
      and not exists(select 1 from public.contacts_projection_crm_pending_1091);
  return found;
end
$$;
revoke all on function public.refresh_contacts_home_checkpoint_r10(text,text,text,uuid)
  from public,anon,authenticated,service_role;
grant execute on function public.refresh_contacts_home_checkpoint_r10(text,text,text,uuid) to service_role;

-- The existing maintenance worker may certify only its configured pilot.
-- It derives an active member and scope in SQL and never returns their IDs.
create function public.refresh_contacts_home_for_pilot_r10(p_location text)
returns boolean language sql volatile security definer set search_path=pg_catalog
set lock_timeout='150ms' as $$
  select coalesce((
    select public.refresh_contacts_home_checkpoint_r10(m.merchant_user_id,l.workspace_id,l.id,sc.id)
    from public.contacts_projection_capture_1091 c
    join public.merchants l on l.id=c.pilot_location and l.location_status='active'
    join public.customer_scope_locations sl on sl.workspace_id=l.workspace_id and sl.location_id=l.id
      and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now())
    join public.customer_scopes sc on sc.id=sl.scope_id and sc.workspace_id=l.workspace_id and sc.status='active'
    join public.merchant_workspace_memberships m on m.workspace_id=l.workspace_id
      and m.status='active' and m.role in ('owner','admin','manager')
    join public.merchant_membership_locations ml on ml.membership_id=m.id and ml.merchant_id=l.id
    where c.singleton and c.enabled and c.pilot_current_sources and c.pilot_location=p_location
    order by case m.role when 'owner' then 0 when 'admin' then 1 else 2 end,m.id,sc.id
    limit 1
  ),false)
$$;
revoke all on function public.refresh_contacts_home_for_pilot_r10(text)
  from public,anon,authenticated,service_role;
grant execute on function public.refresh_contacts_home_for_pilot_r10(text) to service_role;

-- Read inside B's already locked SQL statement. No aggregate recomputation,
-- queue flush, refresh, or per-fact comparison occurs on this path.
create function crm_source_recovery.contacts_home_current_evidence_r10(
  p_workspace text,p_location text,p_scope uuid,p_loyalty_scope uuid
) returns table (
  game text,manual text,loyalty text,verified_at timestamptz,
  first_seen_from timestamptz,first_seen_until timestamptz
) language sql stable set search_path=pg_catalog as $$
  select 'complete'::text,'complete'::text,
    case when p_loyalty_scope is null then 'absent'::text when p_loyalty_scope=p_scope then 'complete'::text
      else 'unavailable'::text end,e.verified_at,null::timestamptz,null::timestamptz
  from crm_source_recovery.contacts_home_checkpoint_r10 e
  join public.contacts_projection_capture_1091 c on c.singleton and c.pilot_location=e.location_id
    and c.enabled and c.pilot_current_sources
  join crm_source_recovery.checkpoint j on j.singleton and not j.armed and j.suspended
  join public.contacts_projection_bootstrap_1091 b on (b.workspace_id,b.location_id)=(e.workspace_id,e.location_id)
    and b.scan_complete and b.manual_complete
  join public.customer_scopes sc on sc.id=e.scope_id and sc.workspace_id=e.workspace_id and sc.status='active'
  join public.merchants l on l.id=e.location_id and l.workspace_id=e.workspace_id and l.location_status='active'
  where (e.workspace_id,e.location_id,e.scope_id)=(p_workspace,p_location,p_scope)
    and isfinite(e.verified_at) and e.verified_at<=statement_timestamp()
    and not exists(select 1 from public.contacts_projection_pending_1091)
    and not exists(select 1 from public.contacts_projection_crm_pending_1091)
    and exists (
      select 1 from public.customer_scope_locations sl
      where (sl.workspace_id,sl.location_id,sl.scope_id)=(p_workspace,p_location,p_scope)
        and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now())
    )
    and not exists (
      select 1 from public.customer_scope_locations sl
      where sl.workspace_id=p_workspace and (
        (sl.scope_id=p_scope and sl.location_id<>p_location)
        or (sl.location_id=p_location and sl.scope_id<>p_scope and sl.valid_from<=now()
          and (sl.valid_until is null or sl.valid_until>now()))
      )
    )
  $$;
revoke all on function crm_source_recovery.contacts_home_current_evidence_r10(text,text,uuid,uuid)
  from public,anon,authenticated,service_role;

commit;
