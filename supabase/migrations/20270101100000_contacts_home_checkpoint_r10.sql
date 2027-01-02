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
  delta_open boolean not null default false,
  observed_from timestamptz,
  closed_through timestamptz,
  loyalty_window_valid boolean not null default false,
  stock_version uuid not null default gen_random_uuid(),
  series_version uuid not null default gen_random_uuid(),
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
      set revision=revision+1,invalidated_by=writer,verified_at=null,delta_open=false,observed_from=null,closed_through=null
      where location_id in (old.pilot_location,new.pilot_location)
        and (invalidated_by is distinct from writer or verified_at is not null or delta_open);
    if new.pilot_location is not null then
      insert into crm_source_recovery.contacts_home_checkpoint_r10(location_id)
        values (new.pilot_location) on conflict do nothing;
    end if;
  elsif tg_op='TRUNCATE' then
    update crm_source_recovery.contacts_home_checkpoint_r10
      set revision=revision+1,invalidated_by=writer,verified_at=null,delta_open=false,observed_from=null,closed_through=null
      where invalidated_by is distinct from writer or verified_at is not null or delta_open;
  else
    update crm_source_recovery.contacts_home_checkpoint_r10
      set revision=revision+1,invalidated_by=writer,verified_at=null,delta_open=false,observed_from=null,closed_through=null
      where location_id in (
        case when tg_op<>'INSERT' then old.location_id end,
        case when tg_op<>'DELETE' then new.location_id end
      ) and (invalidated_by is distinct from writer or verified_at is not null or delta_open);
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

-- Changes outside the two queues require a new exhaustive baseline.
create function crm_source_recovery.invalidate_contacts_home_boundary_r10()
returns trigger language plpgsql security definer set search_path=pg_catalog as $$
declare
  previous_workspace text;
  next_workspace text;
begin
  if tg_level='ROW' then
    if tg_op<>'INSERT' then previous_workspace:=old.workspace_id; end if;
    if tg_op<>'DELETE' then next_workspace:=new.workspace_id; end if;
  end if;
  update crm_source_recovery.contacts_home_checkpoint_r10 c
    set revision=revision+1,invalidated_by=pg_current_xact_id(),verified_at=null,delta_open=false,observed_from=null,closed_through=null
    where tg_level='STATEMENT' or c.workspace_id in (previous_workspace,next_workspace)
      or exists(select 1 from public.merchants m where m.id=c.location_id
        and m.workspace_id in (previous_workspace,next_workspace));
  return null;
end
$$;
revoke all on function crm_source_recovery.invalidate_contacts_home_boundary_r10() from public,anon,authenticated,service_role;

create trigger contacts_home_boundary_r10 after update or delete or truncate on crm_source_recovery.checkpoint
  for each statement execute function crm_source_recovery.invalidate_contacts_home_boundary_r10();
create trigger contacts_home_boundary_r10 after insert or update or delete or truncate on crm_source_recovery.erasure
  for each statement execute function crm_source_recovery.invalidate_contacts_home_boundary_r10();
create trigger contacts_home_boundary_r10 after insert or update or delete on public.customer_scope_locations
  for each row execute function crm_source_recovery.invalidate_contacts_home_boundary_r10();
create trigger contacts_home_boundary_r10 after update or delete on public.customer_scopes
  for each row execute function crm_source_recovery.invalidate_contacts_home_boundary_r10();
create trigger contacts_home_boundary_r10 after insert or update or delete on public.crm_history_links_1038
  for each row execute function crm_source_recovery.invalidate_contacts_home_boundary_r10();
create trigger contacts_home_boundary_r10 after insert or update or delete on public.loyalty_identity_contacts_1058
  for each row execute function crm_source_recovery.invalidate_contacts_home_boundary_r10();
create trigger contacts_home_boundary_r10 after insert or update or delete on public.loyalty_identity_restrictions_1066
  for each row execute function crm_source_recovery.invalidate_contacts_home_boundary_r10();
create trigger contacts_home_boundary_r10 after update of workspace_id,location_status on public.merchants
  for each row when ((old.workspace_id,old.location_status) is distinct from (new.workspace_id,new.location_status))
  execute function crm_source_recovery.invalidate_contacts_home_boundary_r10();
create function crm_source_recovery.invalidate_contacts_home_ambiguous_lead_r10()
returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin
  update crm_source_recovery.contacts_home_checkpoint_r10 e
    set revision=e.revision+1,observed_from=null,closed_through=null
    from public.campaigns c where c.id=new.campaign_id and c.merchant_id=e.location_id;
  return null;
end
$$;
revoke all on function crm_source_recovery.invalidate_contacts_home_ambiguous_lead_r10()
  from public,anon,authenticated,service_role;
create trigger contacts_home_ambiguous_lead_r10
  after insert or update of contact_visit_id,contact_pending,created_at,pre_game_collected_at on public.leads
  for each row when (new.contact_visit_id is not null and not new.contact_pending and new.pre_game_collected_at is null)
  execute function crm_source_recovery.invalidate_contacts_home_ambiguous_lead_r10();
create trigger contacts_home_boundary_r10 after truncate on public.leads
  for each statement execute function crm_source_recovery.invalidate_contacts_home_boundary_r10();
create trigger contacts_home_boundary_r10 after truncate on public.archived_leads
  for each statement execute function crm_source_recovery.invalidate_contacts_home_boundary_r10();
create trigger contacts_home_boundary_r10 after truncate on public.crm_contacts
  for each statement execute function crm_source_recovery.invalidate_contacts_home_boundary_r10();
create trigger contacts_home_boundary_r10 after truncate on public.crm_contact_points
  for each statement execute function crm_source_recovery.invalidate_contacts_home_boundary_r10();

-- Loyalty is live in the readership snapshot. A write moves its versions
-- without moving the Games/CRM checkpoint or granting any card access.
create function crm_source_recovery.invalidate_contacts_home_loyalty_r10()
returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin
  update crm_source_recovery.contacts_home_checkpoint_r10 e
    set revision=e.revision+1,stock_version=gen_random_uuid(),series_version=gen_random_uuid(),
        loyalty_window_valid=false
    where (e.workspace_id,e.scope_id) in (
      (case when tg_op<>'INSERT' then old.workspace_id end,case when tg_op<>'INSERT' then old.scope_id end),
      (case when tg_op<>'DELETE' then new.workspace_id end,case when tg_op<>'DELETE' then new.scope_id end)
    );
  return null;
end
$$;
revoke all on function crm_source_recovery.invalidate_contacts_home_loyalty_r10()
  from public,anon,authenticated,service_role;

create trigger contacts_home_loyalty_version_r10 after insert or update or delete on public.loyalty_identities
  for each row execute function crm_source_recovery.invalidate_contacts_home_loyalty_r10();
create trigger contacts_home_loyalty_version_r10 after insert or update or delete on public.loyalty_program_sites_1051
  for each row execute function crm_source_recovery.invalidate_contacts_home_loyalty_r10();
create trigger contacts_home_loyalty_version_r10 after insert or update or delete on public.loyalty_programs_1051
  for each row execute function crm_source_recovery.invalidate_contacts_home_loyalty_r10();
create trigger contacts_home_loyalty_version_r10 after insert or update or delete on public.loyalty_cycles_1051
  for each row execute function crm_source_recovery.invalidate_contacts_home_loyalty_r10();
create trigger contacts_home_loyalty_version_r10 after update of source,scope_id,workspace_id on public.crm_contacts
  for each row execute function crm_source_recovery.invalidate_contacts_home_loyalty_r10();

-- Continue only a certified baseline using the existing confined ingestion.
-- Bootstrap, reconciliation and recovery with a witness still use maintenance.
create function public.advance_contacts_home_for_pilot_r10(p_location text)
returns text language plpgsql volatile security definer set search_path=pg_catalog
set lock_timeout='150ms' as $$
declare
  target_workspace text;
  previous_recovery text;
  previous_workspace text;
  baseline_scope uuid;
  baseline_from timestamptz;
  baseline_through timestamptz;
  processed integer;
  pending boolean;
begin
  select m.workspace_id into target_workspace from public.merchants m
    where m.id=p_location and m.location_status='active' for share;
  if not found then return 'unavailable'; end if;
  perform 1 from crm_source_recovery.checkpoint where singleton and not armed and suspended for share;
  if not found then return 'unavailable'; end if;
  perform 1 from public.contacts_projection_capture_1091
    where singleton and enabled and pilot_current_sources and pilot_location=p_location for share;
  if not found then return 'unavailable'; end if;
  perform 1 from public.contacts_projection_bootstrap_1091
    where (workspace_id,location_id)=(target_workspace,p_location) and scan_complete and manual_complete
    for update nowait;
  if not found then return 'unavailable'; end if;

  select c.scope_id,c.observed_from,c.closed_through into baseline_scope,baseline_from,baseline_through from crm_source_recovery.contacts_home_checkpoint_r10 c
    where (c.workspace_id,c.location_id)=(target_workspace,p_location)
      and (c.delta_open or (isfinite(c.verified_at) and c.verified_at<=statement_timestamp()))
    for update nowait;
  if not found then return 'unavailable'; end if;
  -- A dated reassignment must not let an old certificate become current again.
  if not exists (
    select 1 from public.customer_scope_locations sl
    join public.customer_scopes sc on (sc.workspace_id,sc.id)=(sl.workspace_id,sl.scope_id) and sc.status='active'
    where (sl.workspace_id,sl.location_id,sl.scope_id)=(target_workspace,p_location,baseline_scope)
      and sl.valid_from<=statement_timestamp() and sl.valid_until is null
  ) or exists (
    select 1 from public.customer_scope_locations sl where sl.workspace_id=target_workspace and (
      (sl.scope_id=baseline_scope and sl.location_id<>p_location)
      or (sl.location_id=p_location and sl.scope_id<>baseline_scope
        and (sl.valid_until is null or sl.valid_until>statement_timestamp())))
  ) then return 'unavailable'; end if;

  if not exists(select 1 from public.contacts_projection_pending_1091)
    and not exists(select 1 from public.contacts_projection_crm_pending_1091)
  then return 'current'; end if;

  previous_recovery:=current_setting('okado.contacts_recovery_1098',true);
  previous_workspace:=current_setting('okado.contacts_workspace_1098',true);
  perform set_config('okado.contacts_recovery_1098','{"current_sources":true}',true);
  perform set_config('okado.contacts_workspace_1098',target_workspace,true);
  for processed in 1..20 loop
    exit when public.contacts_projection_ingest_lead_1091()<>'processed';
  end loop;
  for processed in 1..20 loop
    exit when public.contacts_projection_ingest_manual_1091()<>'processed';
  end loop;

  pending:=exists(select 1 from public.contacts_projection_pending_1091)
    or exists(select 1 from public.contacts_projection_crm_pending_1091);
  update crm_source_recovery.contacts_home_checkpoint_r10
    set delta_open=pending,verified_at=case when not pending then statement_timestamp() end,
        observed_from=baseline_from,closed_through=baseline_through,
        stock_version=gen_random_uuid(),series_version=gen_random_uuid()
    where (workspace_id,location_id,scope_id)=(target_workspace,p_location,baseline_scope);
  perform set_config('okado.contacts_recovery_1098',previous_recovery,true);
  perform set_config('okado.contacts_workspace_1098',previous_workspace,true);
  return case when pending then 'pending' else 'current' end;
end
$$;
revoke all on function public.advance_contacts_home_for_pilot_r10(text) from public,anon,authenticated,service_role;
grant execute on function public.advance_contacts_home_for_pilot_r10(text) to service_role;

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
  checked_at timestamptz;
  assignment_from timestamptz;
  retrospective_from timestamptz;
  unclear_until timestamptz;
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

  -- Read the entire retained, admissible site history. A range filter here
  -- would treat a repeat of an older contact as a new contact.
  if exists (
    select 1 from public.campaigns c join public.leads l on l.campaign_id=c.id
    where c.merchant_id=p_location and isfinite(l.created_at) and btrim(l.id)<>''
      and not exists(select 1 from public.archived_leads a where a.id=l.id)
      and not exists (
        select 1 from unnest(crm_source_recovery.source_tokens(l.id,l.created_at,l.pre_game_collected_at)) t(token)
        where crm_source_recovery.source_erased(t.token) is distinct from false
      )
      and not exists (
        select 1 from public.contacts_projection_sources_1091 s
        where (s.workspace_id,s.location_id,s.source_kind,s.source_id,s.source_parent_id)=
          (p_workspace,p_location,'lead',l.id,l.campaign_id)
      )
  ) then return false; end if;

  if exists (
    select 1 from public.contacts_projection_sources_1091 s
    join public.leads l on l.id=s.source_id and l.campaign_id=s.source_parent_id
    cross join lateral unnest(crm_source_recovery.source_tokens(l.id,l.created_at,l.pre_game_collected_at)) t(token)
    where (s.workspace_id,s.location_id,s.source_kind)=(p_workspace,p_location,'lead')
      and crm_source_recovery.source_erased(t.token) is distinct from false
  ) then return false; end if;

  -- Daily certification also checks the grouping and effective collection dates.
  if exists (
    with expected as (
      select s.group_key,min(coalesce(l.pre_game_collected_at,s.source_at)) as first_at,count(*) as facts
      from public.contacts_projection_sources_1091 s
      left join public.leads l on s.source_kind='lead' and l.id=s.source_id and l.campaign_id=s.source_parent_id
      where (s.workspace_id,s.location_id)=(p_workspace,p_location)
      group by s.group_key
    ), actual as (
      select g.group_key,g.first_source_at as first_at,g.source_count as facts
      from public.contacts_projection_groups_1091 g where (g.workspace_id,g.location_id)=(p_workspace,p_location)
    )
    select 1 from expected e full join actual a using(group_key)
      where (e.first_at,e.facts) is distinct from (a.first_at,a.facts) or not isfinite(e.first_at)
  ) then return false; end if;
  checked_at:=(evidence->>'verifiedAt')::timestamptz;
  select max(sl.valid_from) into assignment_from from public.customer_scope_locations sl
    where (sl.workspace_id,sl.location_id,sl.scope_id)=(p_workspace,p_location,p_scope)
      and sl.valid_from<=checked_at and sl.valid_until is null;
  -- Legacy finalization sometimes replaced the collection timestamp. A
  -- surviving visit id establishes ambiguity, not a reconstruction.
  select max(l.created_at) into unclear_until
  from public.contacts_projection_sources_1091 s
  join public.leads l on l.id=s.source_id and l.campaign_id=s.source_parent_id
  where (s.workspace_id,s.location_id,s.source_kind)=(p_workspace,p_location,'lead')
    and l.contact_visit_id is not null and not l.contact_pending and l.pre_game_collected_at is null;
  if assignment_from is not null then
    retrospective_from:=greatest(assignment_from,checked_at-interval '32 days',unclear_until);
  end if;

  update crm_source_recovery.contacts_home_checkpoint_r10 c
    set workspace_id=p_workspace,scope_id=p_scope,delta_open=false,
        stock_version=gen_random_uuid(),series_version=gen_random_uuid(),
        loyalty_window_valid=not exists (
          select 1 from public.loyalty_identities i
          where (i.workspace_id,i.scope_id)=(p_workspace,p_scope)
            and (not isfinite(i.created_at) or i.created_at>checked_at or not exists (
              select 1 from public.loyalty_identity_contacts_1058 lk
              where (lk.workspace_id,lk.scope_id,lk.identity_id)=(i.workspace_id,i.scope_id,i.id)
            ))
        ),
        verified_at=checked_at,
        observed_from=case when retrospective_from<checked_at then retrospective_from end,
        closed_through=case when retrospective_from<checked_at then checked_at end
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
  first_seen_from timestamptz,first_seen_until timestamptz,stock_pending boolean,
  loyalty_applicability text,stock_version uuid,series_version uuid,
  standard_first_seen_from timestamptz,standard_first_seen_until timestamptz,
  standard_stock_version uuid,standard_series_version uuid
) language sql stable set search_path=pg_catalog as $$
  select 'complete'::text,'complete'::text,
    case when applies.state='absent' then 'absent'::text when applies.state='applies' and p_loyalty_scope=p_scope then 'complete'::text
      else 'unavailable'::text end,e.verified_at,
    case when span.available and e.closed_through is not null then e.observed_from end,
    case when span.available then e.closed_through end,e.delta_open,applies.state,
    case when span.stock_available then e.stock_version end,
    case when span.available and e.closed_through is not null then e.series_version end,
    case when not e.delta_open and e.closed_through is not null then e.observed_from end,
    case when not e.delta_open then e.closed_through end,
    case when not e.delta_open then e.stock_version end,
    case when not e.delta_open and e.closed_through is not null then e.series_version end
  from crm_source_recovery.contacts_home_checkpoint_r10 e
  join public.contacts_projection_capture_1091 c on c.singleton and c.pilot_location=e.location_id
    and c.enabled and c.pilot_current_sources
  join crm_source_recovery.checkpoint j on j.singleton and not j.armed and j.suspended
  join public.contacts_projection_bootstrap_1091 b on (b.workspace_id,b.location_id)=(e.workspace_id,e.location_id)
    and b.scan_complete and b.manual_complete
  join public.customer_scopes sc on sc.id=e.scope_id and sc.workspace_id=e.workspace_id and sc.status='active'
  join public.merchants l on l.id=e.location_id and l.workspace_id=e.workspace_id and l.location_status='active'
  cross join lateral (
    select case
      when exists(select 1 from public.loyalty_program_sites_1051 ps
        where (ps.workspace_id,ps.location_id)=(p_workspace,p_location) and ps.selected and ps.scope_id<>p_scope)
        then 'unknown'
      when exists(select 1 from public.loyalty_program_sites_1051 ps
        where (ps.workspace_id,ps.location_id,ps.scope_id)=(p_workspace,p_location,p_scope) and ps.selected)
        then 'applies'
      else 'absent' end as state
  ) applies
  cross join lateral (
    select not e.delta_open and (
      applies.state='absent'
      or (applies.state='applies' and p_loyalty_scope=p_scope and e.loyalty_window_valid)
    ) as available, not e.delta_open and (
      applies.state='absent'
      or (applies.state='applies' and p_loyalty_scope=p_scope)
    ) as stock_available
  ) span
  where (e.workspace_id,e.location_id,e.scope_id)=(p_workspace,p_location,p_scope)
    and (
      (e.delta_open and e.verified_at is null and (
        exists(select 1 from public.contacts_projection_pending_1091)
        or exists(select 1 from public.contacts_projection_crm_pending_1091)))
      or (isfinite(e.verified_at) and e.verified_at<=statement_timestamp()
        and not exists(select 1 from public.contacts_projection_pending_1091)
        and not exists(select 1 from public.contacts_projection_crm_pending_1091))
    )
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
