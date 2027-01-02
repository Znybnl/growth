begin;

create index contacts_projection_groups_first_r10 on public.contacts_projection_groups_1091
  (workspace_id, location_id, first_source_at);
create index contacts_projection_manual_link_r10 on public.contacts_projection_sources_1091
  (workspace_id, location_id, source_parent_id, group_key) where source_kind = 'crm';

-- The existing bootstrap marker is not a freshness proof. This private
-- adapter stays closed until a verified projection checkpoint can supply it.
create function crm_source_recovery.contacts_home_evidence_r10(
  p_workspace text, p_location text, p_scope uuid, p_loyalty_scope uuid,
  p_generation uuid, p_revision bigint, p_receipt uuid
) returns table (
  game text, manual text, loyalty text, verified_at timestamptz,
  first_seen_from timestamptz, first_seen_until timestamptz
) language sql stable set search_path = pg_catalog as $$
  select 'unavailable'::text, 'unavailable'::text, 'unavailable'::text,
    null::timestamptz, null::timestamptz, null::timestamptz
$$;
revoke all on function crm_source_recovery.contacts_home_evidence_r10(text,text,uuid,uuid,uuid,bigint,uuid)
  from public, anon, authenticated, service_role;

create function public.contacts_home_indicators_r10(
  p_user text, p_workspace text, p_location text, p_scope uuid, p_loyalty_scope uuid,
  p_include_loyalty boolean, p_proof jsonb, p_stock_only boolean default false,
  p_known_stock_version text default null, p_known_series_version text default null
) returns jsonb language plpgsql volatile security definer set search_path = pg_catalog
set lock_timeout = '150ms' as $$
declare
  zone text;
  proof record;
  current_sources boolean := p_proof is null;
  loyalty_allowed boolean := false;
  indicators jsonb;
begin
  if p_include_loyalty is null or p_stock_only is null
    or (not p_stock_only and (p_known_stock_version is not null or p_known_series_version is not null))
    or length(p_known_stock_version) > 64 or length(p_known_series_version) > 160
    or (not current_sources and jsonb_typeof(p_proof) is distinct from 'object')
  then return null; end if;

  select l.time_zone into zone from public.merchant_workspace_memberships m
  join public.merchants l on l.id = p_location and l.workspace_id = m.workspace_id and l.location_status = 'active'
  join public.merchant_membership_locations ml on ml.membership_id = m.id and ml.merchant_id = l.id
  where m.merchant_user_id = p_user and m.workspace_id = p_workspace and m.status = 'active'
    and m.role in ('owner', 'admin', 'manager') for share of m, l, ml;
  if not found or zone is null then return null; end if;
  -- The merchant form uses these IANA names. Retain the catalog check for existing settings outside that list.
  if zone not in ('Europe/Paris','America/Toronto','America/Winnipeg','America/Edmonton','America/Vancouver') then
    if not exists (select 1 from pg_timezone_names where name = zone) then return null; end if;
  end if;

  perform 1 from public.customer_scopes sc where sc.id = p_scope and sc.workspace_id = p_workspace
    and sc.status = 'active' for update;
  if not found then return null; end if;
  perform 1 from public.customer_scope_locations sl
    where sl.workspace_id = p_workspace and (sl.location_id = p_location or sl.scope_id = p_scope) for share;
  if not exists (select 1 from public.customer_scope_locations sl
    where sl.workspace_id = p_workspace and sl.scope_id = p_scope and sl.location_id = p_location
      and sl.valid_from <= now() and (sl.valid_until is null or sl.valid_until > now()))
    or exists (select 1 from public.customer_scope_locations sl
      where sl.workspace_id = p_workspace and sl.scope_id = p_scope and sl.location_id <> p_location)
    or (select count(*) from public.customer_scope_locations sl
      where sl.workspace_id = p_workspace and sl.location_id = p_location
        and sl.valid_from <= now() and (sl.valid_until is null or sl.valid_until > now())) <> 1
  then return null; end if;

  select * into proof from jsonb_to_record(p_proof) as p(
    generation uuid, revision bigint, receipt uuid, "expiresAt" timestamptz);
  if current_sources then
    perform 1 from crm_source_recovery.checkpoint where singleton and not armed and suspended for share;
    if not found then return null; end if;
    perform 1 from public.contacts_projection_capture_1091 c
    where c.singleton and c.pilot_current_sources and c.enabled and c.pilot_location = p_location
    for share of c;
    if not found then return null; end if;
  elsif crm_source_recovery.lock_segment(p_workspace, 'leads', proof.generation, proof.revision,
      proof.receipt, proof."expiresAt") is distinct from 'ready' then return null;
  end if;

  if p_include_loyalty and p_loyalty_scope = p_scope then
    loyalty_allowed := public.contacts_loyalty_access_b2(p_user,p_workspace,p_location,p_loyalty_scope) is true;
  end if;

  -- The stable evidence function and all counts read the same snapshot.
  with evidence as materialized (
    select coalesce(e.game, 'unavailable') as game, coalesce(e.manual, 'unavailable') as manual,
      case when not p_include_loyalty or e.loyalty_applicability = 'absent' then 'absent'
        when e.loyalty_applicability is not null and e.loyalty_applicability <> 'applies' then 'unavailable'
        when loyalty_allowed and e.loyalty in ('complete','partial') then e.loyalty else 'unavailable' end as loyalty,
      e.verified_at,
      e.first_seen_from, e.first_seen_until,
      coalesce(e.stock_pending, false) and (not p_include_loyalty or loyalty_allowed
        or coalesce(e.loyalty_applicability in ('applies','absent','unknown'), false)) as stock_pending,
      case when not p_include_loyalty or e.loyalty_applicability in ('applies','absent') then e.stock_revision end as stock_revision,
      case when not p_include_loyalty or e.loyalty_applicability in ('applies','absent') then e.series_revision end as series_revision,
      e.standard_from, e.standard_until, e.standard_stock_revision, e.standard_series_revision
    from (select 1) base left join lateral (
      select h.game, h.manual, h.loyalty, h.verified_at, h.first_seen_from, h.first_seen_until,
        false as stock_pending, null::text as loyalty_applicability, null::uuid as stock_revision, null::uuid as series_revision,
        null::timestamptz as standard_from, null::timestamptz as standard_until,
        null::uuid as standard_stock_revision, null::uuid as standard_series_revision
      from crm_source_recovery.contacts_home_evidence_r10(
        p_workspace,p_location,p_scope,case when loyalty_allowed then p_loyalty_scope end,
        proof.generation,proof.revision,proof.receipt
      ) h where not current_sources
      union all
      select c.game, c.manual, c.loyalty, c.verified_at, c.first_seen_from, c.first_seen_until,
        (to_jsonb(c)->'stock_pending') = 'true'::jsonb, to_jsonb(c)->>'loyalty_applicability',
        (to_jsonb(c)->>'stock_version')::uuid, (to_jsonb(c)->>'series_version')::uuid,
        (to_jsonb(c)->>'standard_first_seen_from')::timestamptz, (to_jsonb(c)->>'standard_first_seen_until')::timestamptz,
        (to_jsonb(c)->>'standard_stock_version')::uuid, (to_jsonb(c)->>'standard_series_version')::uuid
      from crm_source_recovery.contacts_home_current_evidence_r10(
        p_workspace,p_location,p_scope,case when loyalty_allowed then p_loyalty_scope end
      ) c where current_sources
    ) e on (isfinite(e.verified_at) and e.verified_at <= statement_timestamp())
      or (e.stock_pending and e.verified_at is null)
  ), windows as materialized (
    select e.*,
      first_seen_from < first_seen_until and first_seen_until <= verified_at
        and loyalty in ('absent','partial','complete') as full_window,
      standard_from < standard_until and standard_until <= verified_at as standard_window
    from evidence e
  ), availability as materialized (
    select *, not stock_pending and verified_at is not null and game = 'complete' and manual = 'complete'
      and loyalty in ('absent','complete') as total_ready,
      not stock_pending and verified_at is not null and game = 'complete' and manual = 'complete'
        and standard_stock_revision is not null as standard_total_ready,
      case when full_window and loyalty <> 'absent' then 'all'
        when standard_window or full_window then 'standard' end as series_scope,
      case when full_window and (loyalty <> 'absent' or not coalesce(standard_window, false)) then first_seen_from
        when standard_window then standard_from end as series_from,
      case when full_window and (loyalty <> 'absent' or not coalesce(standard_window, false)) then first_seen_until
        when standard_window then standard_until end as series_until,
      case when full_window and (loyalty <> 'absent' or not coalesce(standard_window, false)) then series_revision
        when standard_window then standard_series_revision end as active_series_revision
    from windows
  ), versions as materialized (
    select *, case when total_ready and loyalty <> 'absent' then stock_revision::text || ':all:v2'
      when total_ready then coalesce(standard_stock_revision,stock_revision)::text || ':all-standard'
      when standard_total_ready then standard_stock_revision::text || ':standard'
    end as stock_version
    from availability
  ), decision as materialized (
    select *, (total_ready or standard_total_ready) and coalesce(stock_version = p_known_stock_version, false) as stock_unchanged,
      case when game in ('partial','complete') and manual in ('partial','complete')
        then active_series_revision::text || ':' || to_char(statement_timestamp() at time zone zone, 'YYYY-MM-DD') || ':' || zone || ':' || series_scope || case when series_scope='all' then ':v2' else '' end
      end as series_version
    from versions
  ), calendar as (
    select (statement_timestamp() at time zone zone)::date - n as day from generate_series(1,30) n
    where not p_stock_only
  ), days as materialized (
    select day, day::timestamp at time zone zone as start_at,
      (day + 1)::timestamp at time zone zone as end_at from calendar
  ), covered_days as materialized (
    select d.day, d.start_at, d.end_at from days d cross join decision a
    where a.series_from <= d.start_at and d.end_at <= a.series_until
      and a.game in ('partial','complete') and a.manual in ('partial','complete')
  ), bounds as (
    select min(start_at) as start_at, max(end_at) as end_at from covered_days
  ), cards as materialized (
    select c.contact_id, c.card_only, c.card_created_at, c.email from decision a
    cross join lateral public.contacts_loyalty_facts_b2(p_workspace,p_location,
      case when loyalty_allowed and a.loyalty in ('complete','partial') and not a.stock_unchanged
        and (a.total_ready or (a.series_scope = 'all' and exists (select 1 from covered_days)))
        then p_loyalty_scope end) c
    where loyalty_allowed and a.loyalty in ('complete','partial') and not a.stock_unchanged
      and (a.total_ready or (a.series_scope = 'all' and exists (select 1 from covered_days)))
  ), independent_cards as materialized (
    -- Only a card with an authorized standard group shares that presentation key.
    select c.card_created_at, g.group_key from cards c
    left join public.contacts_projection_groups_1091 g on g.workspace_id=p_workspace and g.location_id=p_location
      and g.group_key='email:'||public.contacts_history_email_1091(c.email)
    where c.card_only
  ), card_first_seen as (
    select s.group_key, c.card_created_at as first_at from cards c
    join public.contacts_projection_sources_1091 s
      on s.workspace_id = p_workspace and s.location_id = p_location and s.source_kind = 'crm'
      and s.source_parent_id = c.contact_id::text
    where not c.card_only and exists (select 1 from covered_days)
      and (select series_scope from decision) = 'all'
    union all
    select c.group_key, c.card_created_at from independent_cards c
    where c.group_key is not null and exists (select 1 from covered_days)
      and (select series_scope from decision) = 'all'
  ), linked as materialized (
    select group_key,min(first_at) as first_at from card_first_seen group by group_key
  ), first_seen as (
    select g.first_source_at as at from bounds b
    join public.contacts_projection_groups_1091 g on g.workspace_id = p_workspace and g.location_id = p_location
      and g.first_source_at >= b.start_at and g.first_source_at < b.end_at
    where not exists (select 1 from linked l where l.group_key = g.group_key)
    union all
    select least(g.first_source_at, l.first_at) from linked l
    join public.contacts_projection_groups_1091 g on g.workspace_id = p_workspace
      and g.location_id = p_location and g.group_key = l.group_key
    union all
    select c.card_created_at from independent_cards c where c.group_key is null and exists (select 1 from covered_days)
      and (select series_scope from decision) = 'all'
  ), daily_counts as (
    select (f.at at time zone zone)::date as day, count(*) as count from first_seen f
    cross join bounds b where f.at >= b.start_at and f.at < b.end_at group by 1
  ), daily as (
    select d.day, coalesce(c.count,0) as count from covered_days d left join daily_counts c using (day)
  ), series as (
    select coalesce(jsonb_agg(jsonb_build_object('date', d.day, 'count', daily.count) order by d.day), '[]'::jsonb) as points,
      count(daily.day) as covered_count from days d left join daily using (day)
  )
  select jsonb_build_object(
    'state', case when a.total_ready and (p_stock_only or
        (s.covered_count = 30 and (a.series_scope = 'all' or a.loyalty = 'absent'))) then 'complete'
      when a.total_ready or a.standard_total_ready or s.covered_count > 0 or a.game in ('complete','partial')
        or a.manual in ('complete','partial') or a.loyalty in ('complete','partial') then 'partial' else 'unavailable' end,
    'total', case when a.total_ready and not a.stock_unchanged then
      standard.groups + (select count(*) from independent_cards where group_key is null) end,
    'standardTotal', case when not a.total_ready and a.standard_total_ready and not a.stock_unchanged then standard.groups end,
    'totalScope', case when a.total_ready then 'all' when a.standard_total_ready then 'standard' end,
    'totalStatus', case when a.stock_pending then 'updating' end,
    'stockVersion', a.stock_version,
    'seriesScope', case when s.covered_count > 0 then a.series_scope end,
    'seriesVersion', case when s.covered_count > 0 then a.series_version end,
    'stockUnchanged', a.stock_unchanged,
    'seriesConfirmed', coalesce(a.series_version = p_known_series_version, false),
    'sources', jsonb_build_object('game', a.game, 'manual', a.manual, 'loyalty', a.loyalty),
    'verifiedAt', a.verified_at, 'timeZone', zone, 'days', s.points
  ) into indicators from decision a cross join series s
  left join lateral (
    select case when not a.stock_unchanged and (a.total_ready or a.standard_total_ready) then
      (select count(*) from public.contacts_projection_groups_1091 g where g.workspace_id = p_workspace and g.location_id = p_location)
    end as groups
  ) standard on true;

  if not current_sources and proof."expiresAt" <= clock_timestamp() then return null; end if;
  return indicators;
end
$$;
revoke all on function public.contacts_home_indicators_r10(text,text,text,uuid,uuid,boolean,jsonb,boolean,text,text)
  from public, anon, authenticated, service_role;
grant execute on function public.contacts_home_indicators_r10(text,text,text,uuid,uuid,boolean,jsonb,boolean,text,text) to service_role;

commit;
