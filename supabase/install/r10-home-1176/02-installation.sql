-- Généré par node scripts/build-r10-home-install-sql.mjs. Copier le fichier entier.
begin;

set local search_path = pg_catalog, public;
set local lock_timeout = '4s';
set local statement_timeout = '1min';
do $r10_install_lock$
begin
  if not pg_try_advisory_xact_lock(1176, 0) then
    raise exception 'Une opération SQL Accueil R10 est déjà en cours';
  end if;
end $r10_install_lock$;

do $r10_install_guard$
declare failures text;
begin
  select string_agg(result.key, ', ' order by result.key) into failures
  from (
    select
      (select count(*) = 3 from pg_roles where rolname in ('anon','authenticated','service_role')) as roles_supabase,
      to_regnamespace('crm_source_recovery') is not null as schema_prive,
      not exists (select from (values
        ('crm_source_recovery.checkpoint'),
        ('crm_source_recovery.erasure'),
        ('public.archived_leads'),
        ('public.campaigns'),
        ('public.contacts_projection_bootstrap_1091'),
        ('public.contacts_projection_capture_1091'),
        ('public.contacts_projection_crm_pending_1091'),
        ('public.contacts_projection_groups_1091'),
        ('public.contacts_projection_pending_1091'),
        ('public.contacts_projection_sources_1091'),
        ('public.crm_contact_points'),
        ('public.crm_contacts'),
        ('public.crm_history_links_1038'),
        ('public.customer_scope_locations'),
        ('public.customer_scopes'),
        ('public.leads'),
        ('public.loyalty_cycles_1051'),
        ('public.loyalty_identities'),
        ('public.loyalty_identity_contacts_1058'),
        ('public.loyalty_identity_restrictions_1066'),
        ('public.loyalty_program_sites_1051'),
        ('public.loyalty_programs_1051'),
        ('public.loyalty_reward_redemptions_1062'),
        ('public.loyalty_stamps_1051'),
        ('public.merchant_membership_locations'),
        ('public.merchant_workspace_memberships'),
        ('public.merchants')) x(name) where to_regclass(name) is null)
        as relations_requises,
      not exists (select from (values
        ('crm_source_recovery.lock_segment(text,text,uuid,bigint,uuid,timestamptz)'),
        ('crm_source_recovery.source_erased(text)'),
        ('crm_source_recovery.source_tokens(text,timestamptz,timestamptz)'),
        ('public.contacts_history_email_1091(text)'),
        ('public.contacts_history_pilot_1091(text,uuid,jsonb,jsonb)'),
        ('public.contacts_loyalty_access_b2(text,text,text,uuid)'),
        ('public.contacts_loyalty_facts_b2(text,text,uuid,uuid)'),
        ('public.contacts_projection_ingest_lead_1091()'),
        ('public.contacts_projection_ingest_manual_1091()'),
        ('public.loyalty_pilot_site_allowed_1066(text,uuid,text,boolean)')) x(name) where to_regprocedure(name) is null)
        as fonctions_requises,
      not exists (select from (values
        ('public.contacts_projection_capture_1091', 'pilot_location'),
        ('public.contacts_projection_capture_1091', 'pilot_current_sources'),
        ('public.leads', 'pre_game_collected_at'),
        ('public.merchants', 'time_zone')) x(relation, column_name) where not exists (
        select from pg_attribute where attrelid = to_regclass(x.relation) and attname = x.column_name
          and attnum > 0 and not attisdropped
      )) as colonnes_requises,
      not exists (select from (values
        ('crm_source_recovery.contacts_home_checkpoint_r10'),
        ('public.contacts_projection_groups_first_r10'),
        ('public.contacts_projection_manual_link_r10')) x(name)
        where to_regclass(name) is not null) as tables_et_index_r10_absents,
      not exists (select from (values
        ('public.contacts_home_indicators_r10(text,text,text,uuid,uuid,boolean,jsonb,boolean,text,text)'),
        ('public.advance_contacts_home_for_pilot_r10(text)'),
        ('public.refresh_contacts_home_checkpoint_r10(text,text,text,uuid)'),
        ('public.refresh_contacts_home_for_pilot_r10(text)'),
        ('public.loyalty_home_indicators_r10(text,text,text,uuid)'),
        ('crm_source_recovery.contacts_home_evidence_r10(text,text,uuid,uuid,uuid,bigint,uuid)'),
        ('crm_source_recovery.contacts_home_current_evidence_r10(text,text,uuid,uuid)'),
        ('crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('crm_source_recovery.invalidate_contacts_home_ambiguous_lead_r10()'),
        ('crm_source_recovery.invalidate_contacts_home_loyalty_r10()')) x(name)
        where to_regprocedure(name) is not null) as fonctions_r10_absentes,
      not exists (select from (values
        ('contacts_home_checkpoint_r10', 'public.contacts_projection_capture_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_checkpoint_r10', 'public.contacts_projection_bootstrap_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_checkpoint_r10', 'public.contacts_projection_sources_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_checkpoint_r10', 'public.contacts_projection_groups_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_checkpoint_truncate_r10', 'public.contacts_projection_bootstrap_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_checkpoint_truncate_r10', 'public.contacts_projection_sources_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_checkpoint_truncate_r10', 'public.contacts_projection_groups_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_boundary_r10', 'crm_source_recovery.checkpoint', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'crm_source_recovery.erasure', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.customer_scope_locations', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.customer_scopes', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.crm_history_links_1038', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.loyalty_identity_contacts_1058', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.loyalty_identity_restrictions_1066', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.merchants', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_ambiguous_lead_r10', 'public.leads', 'crm_source_recovery.invalidate_contacts_home_ambiguous_lead_r10()'),
        ('contacts_home_boundary_r10', 'public.leads', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.archived_leads', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.crm_contacts', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.crm_contact_points', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_loyalty_version_r10', 'public.loyalty_identities', 'crm_source_recovery.invalidate_contacts_home_loyalty_r10()'),
        ('contacts_home_loyalty_version_r10', 'public.loyalty_program_sites_1051', 'crm_source_recovery.invalidate_contacts_home_loyalty_r10()'),
        ('contacts_home_loyalty_version_r10', 'public.loyalty_programs_1051', 'crm_source_recovery.invalidate_contacts_home_loyalty_r10()'),
        ('contacts_home_loyalty_version_r10', 'public.loyalty_cycles_1051', 'crm_source_recovery.invalidate_contacts_home_loyalty_r10()'),
        ('contacts_home_loyalty_version_r10', 'public.crm_contacts', 'crm_source_recovery.invalidate_contacts_home_loyalty_r10()')) x(name, relation, fn)
        join pg_trigger t on t.tgrelid = to_regclass(x.relation) and t.tgname = x.name)
        as declencheurs_r10_absents
  ) as checks
  cross join lateral jsonb_each(to_jsonb(checks)) as result
  where result.value is distinct from 'true'::jsonb;
  if failures is not null then
    raise exception 'Installation Accueil R10 refusé : %', failures;
  end if;
end $r10_install_guard$;

-- 20270101090000_contacts_home_indicators_r10.sql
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

-- 20270101100000_contacts_home_checkpoint_r10.sql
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

-- 20270101130500_loyalty_home_indicators_r10.sql
create function public.loyalty_home_indicators_r10(p_user text,p_workspace text,p_location text,p_scope uuid)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare v_zone text; v_day date; v_start timestamptz; v_end timestamptz;
 v_program uuid; v_shared boolean; v_configured boolean; v_cards bigint;
 v_stamps bigint; v_rewards bigint; v_days jsonb;
begin
 -- Recheck the statistics role and the complete scope in the database, then
 -- use the existing pilot site guard before touching any ledger.
 if public.loyalty_pilot_site_allowed_1066(p_workspace,p_scope,p_location,false) is not true then return null; end if;
 select coalesce(nullif(l.time_zone,''),'Europe/Paris') into v_zone
 from public.merchant_workspace_memberships m
 join public.merchants l on l.id=p_location and l.workspace_id=m.workspace_id and l.location_status='active'
 join public.customer_scopes s on s.id=p_scope and s.workspace_id=m.workspace_id and s.status='active'
 where m.merchant_user_id=p_user and m.workspace_id=p_workspace and m.status='active'
  and m.role in ('owner','admin','manager','analyst')
  and exists(select 1 from public.merchant_membership_locations ml where ml.membership_id=m.id and ml.merchant_id=p_location)
  and exists(select 1 from public.customer_scope_locations sl where sl.workspace_id=p_workspace and sl.scope_id=p_scope
   and sl.location_id=p_location and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now()))
  and not exists(select 1 from public.customer_scope_locations sl where sl.workspace_id=p_workspace and sl.scope_id=p_scope
   and not exists(select 1 from public.merchant_membership_locations ml where ml.membership_id=m.id and ml.merchant_id=sl.location_id));
 if not found or not exists(select 1 from pg_timezone_names z where z.name=v_zone) then return null; end if;

 select exists(select 1 from public.loyalty_program_sites_1051
  where workspace_id=p_workspace and scope_id=p_scope and location_id=p_location and selected)
 into v_configured;
 if not v_configured then return jsonb_build_object('state','no_program'); end if;

 select p.id into v_program from public.loyalty_programs_1051 p
 join public.loyalty_program_sites_1051 ps on ps.program_id=p.id and ps.scope_id=p.scope_id and ps.workspace_id=p.workspace_id
 where p.workspace_id=p_workspace and p.scope_id=p_scope and p.active and ps.location_id=p_location and ps.selected and ps.active;

 -- An identity with its verified linkage is one logical card for an active
 -- program, regardless of pass or device. Creation is scope-level only.
 select count(*)>1 into v_shared from public.customer_scope_locations
  where workspace_id=p_workspace and scope_id=p_scope;

 v_day := (clock_timestamp() at time zone v_zone)::date;
 v_start := (v_day-30)::timestamp at time zone v_zone;
 v_end := v_day::timestamp at time zone v_zone;

 with eligible_cards as materialized (
  select c.created_at
   from public.loyalty_identity_contacts_1058 l
   join public.crm_contacts c on c.workspace_id=l.workspace_id and c.scope_id=l.scope_id and c.id=l.contact_id
   left join public.loyalty_identity_restrictions_1066 x on x.workspace_id=l.workspace_id and x.scope_id=l.scope_id and x.identity_id=l.identity_id
  where l.workspace_id=p_workspace and l.scope_id=p_scope and x.identity_id is null
 ), card_days as (
  select (created_at at time zone v_zone)::date as activity_day,count(*) as amount from eligible_cards
   where created_at>=v_start and created_at<v_end group by 1
 ), stamp_days as (
  select (created_at at time zone v_zone)::date as activity_day,count(*) as amount from public.loyalty_stamps_1051
   where workspace_id=p_workspace and scope_id=p_scope and location_id=p_location and created_at>=v_start and created_at<v_end group by 1
 )
 select case when v_program is null then 0 else (select count(*) from eligible_cards) end,
  jsonb_agg(jsonb_build_object('date',v_day-n,'cards',coalesce(c.amount,0),'stamps',coalesce(s.amount,0)) order by n desc)
 into v_cards,v_days
 from generate_series(1,30) n left join card_days c on c.activity_day=v_day-n left join stamp_days s on s.activity_day=v_day-n;

 select count(*) into v_stamps from public.loyalty_stamps_1051
  where workspace_id=p_workspace and scope_id=p_scope and location_id=p_location;
 select count(*) into v_rewards from public.loyalty_reward_redemptions_1062
  where workspace_id=p_workspace and scope_id=p_scope and location_id=p_location;

 return jsonb_build_object('state','ready','cards',v_cards,'shared',v_shared,
  'stamps',v_stamps,'rewards',v_rewards,'days',v_days);
end $$;

revoke all on function public.loyalty_home_indicators_r10(text,text,text,uuid) from public,anon,authenticated,service_role;
grant execute on function public.loyalty_home_indicators_r10(text,text,text,uuid) to service_role;

do $r10_install_guard$
declare failures text;
begin
  select string_agg(result.key, ', ' order by result.key) into failures
  from (
    select
      coalesce((select relrowsecurity from pg_class where oid = 'crm_source_recovery.contacts_home_checkpoint_r10'::regclass), false) as certificat_rls,
      not exists (select from pg_roles r where r.rolname in ('anon','authenticated','service_role') and (
        has_table_privilege(r.oid, 'crm_source_recovery.contacts_home_checkpoint_r10', 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
        or has_any_column_privilege(r.oid, 'crm_source_recovery.contacts_home_checkpoint_r10', 'SELECT,INSERT,UPDATE,REFERENCES')
      )) as certificat_prive,
      not exists (select from (values
        ('public.contacts_home_indicators_r10(text,text,text,uuid,uuid,boolean,jsonb,boolean,text,text)', true, 'pg_catalog', true),
        ('public.advance_contacts_home_for_pilot_r10(text)', true, 'pg_catalog', true),
        ('public.refresh_contacts_home_checkpoint_r10(text,text,text,uuid)', true, 'pg_catalog', true),
        ('public.refresh_contacts_home_for_pilot_r10(text)', true, 'pg_catalog', true),
        ('public.loyalty_home_indicators_r10(text,text,text,uuid)', true, 'pg_catalog, public', true),
        ('crm_source_recovery.contacts_home_evidence_r10(text,text,uuid,uuid,uuid,bigint,uuid)', false, 'pg_catalog', false),
        ('crm_source_recovery.contacts_home_current_evidence_r10(text,text,uuid,uuid)', false, 'pg_catalog', false),
        ('crm_source_recovery.invalidate_contacts_home_checkpoint_r10()', false, 'pg_catalog', true),
        ('crm_source_recovery.invalidate_contacts_home_boundary_r10()', false, 'pg_catalog', true),
        ('crm_source_recovery.invalidate_contacts_home_ambiguous_lead_r10()', false, 'pg_catalog', true),
        ('crm_source_recovery.invalidate_contacts_home_loyalty_r10()', false, 'pg_catalog', true)) x(fn, rpc, path, definer)
        left join pg_proc p on p.oid = to_regprocedure(x.fn)
        where p.oid is null or p.prosecdef is distinct from x.definer
          or not coalesce(p.proconfig @> array['search_path=' || x.path], false)
          or exists (select from unnest(p.proconfig) as cfg where cfg like 'okado.%')
          or has_function_privilege('anon', p.oid, 'EXECUTE')
          or has_function_privilege('authenticated', p.oid, 'EXECUTE')
          or has_function_privilege('service_role', p.oid, 'EXECUTE') is distinct from x.rpc
      ) as fonctions_et_droits_conformes,
      not exists (select from (values
        ('public.contacts_projection_groups_first_r10', 'public.contacts_projection_groups_1091'),
        ('public.contacts_projection_manual_link_r10', 'public.contacts_projection_sources_1091')) x(index_name, relation)
        where not exists (select from pg_index i where i.indexrelid = to_regclass(x.index_name)
          and i.indrelid = to_regclass(x.relation) and i.indisvalid and i.indisready)
      ) as index_valides,
      not exists (select from (values
        ('contacts_home_checkpoint_r10', 'public.contacts_projection_capture_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_checkpoint_r10', 'public.contacts_projection_bootstrap_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_checkpoint_r10', 'public.contacts_projection_sources_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_checkpoint_r10', 'public.contacts_projection_groups_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_checkpoint_truncate_r10', 'public.contacts_projection_bootstrap_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_checkpoint_truncate_r10', 'public.contacts_projection_sources_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_checkpoint_truncate_r10', 'public.contacts_projection_groups_1091', 'crm_source_recovery.invalidate_contacts_home_checkpoint_r10()'),
        ('contacts_home_boundary_r10', 'crm_source_recovery.checkpoint', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'crm_source_recovery.erasure', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.customer_scope_locations', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.customer_scopes', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.crm_history_links_1038', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.loyalty_identity_contacts_1058', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.loyalty_identity_restrictions_1066', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.merchants', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_ambiguous_lead_r10', 'public.leads', 'crm_source_recovery.invalidate_contacts_home_ambiguous_lead_r10()'),
        ('contacts_home_boundary_r10', 'public.leads', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.archived_leads', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.crm_contacts', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_boundary_r10', 'public.crm_contact_points', 'crm_source_recovery.invalidate_contacts_home_boundary_r10()'),
        ('contacts_home_loyalty_version_r10', 'public.loyalty_identities', 'crm_source_recovery.invalidate_contacts_home_loyalty_r10()'),
        ('contacts_home_loyalty_version_r10', 'public.loyalty_program_sites_1051', 'crm_source_recovery.invalidate_contacts_home_loyalty_r10()'),
        ('contacts_home_loyalty_version_r10', 'public.loyalty_programs_1051', 'crm_source_recovery.invalidate_contacts_home_loyalty_r10()'),
        ('contacts_home_loyalty_version_r10', 'public.loyalty_cycles_1051', 'crm_source_recovery.invalidate_contacts_home_loyalty_r10()'),
        ('contacts_home_loyalty_version_r10', 'public.crm_contacts', 'crm_source_recovery.invalidate_contacts_home_loyalty_r10()')) x(name, relation, fn)
        where not exists (select from pg_trigger t where t.tgrelid = to_regclass(x.relation)
          and t.tgname = x.name and t.tgfoid = to_regprocedure(x.fn) and t.tgenabled = 'O')
      ) as declencheurs_actifs,
      not exists (select from crm_source_recovery.contacts_home_checkpoint_r10
        where verified_at is not null or observed_from is not null or closed_through is not null or delta_open)
        as aucune_certification_lancee
  ) as checks
  cross join lateral jsonb_each(to_jsonb(checks)) as result
  where result.value is distinct from 'true'::jsonb;
  if failures is not null then
    raise exception 'Installation Accueil R10 refusé : %', failures;
  end if;
end $r10_install_guard$;

commit;
