begin;
set local lock_timeout='4s';

-- Refuse to overwrite a reader changed by another release.
do $$
begin
  if exists (
    select from (values ('public.leads'), ('public.campaigns'), ('public.archived_leads'),
      ('crm_source_recovery.erasure')) required(relation)
    cross join lateral (select to_regclass(required.relation) as oid) r
    where r.oid is null or not has_table_privilege(r.oid,'select') or row_security_active(r.oid)
  ) then
    raise exception 'Install with the Contacts owner role that can read sources and the erasure journal without RLS filtering.';
  end if;
  if (select md5(replace(p.prosrc, chr(13), '')) from pg_proc p
      where pg_get_userbyid(p.proowner)=current_user
        and p.oid=to_regprocedure('crm_source_recovery.contacts_standard_history_1182(text,text,text,text,integer,integer,boolean,text,text,text,text)'))
      is distinct from 'ce3b952679caee507a259b680061c62e' then
    raise exception 'Unexpected standard Contacts reader definition. Stop and reconcile migrations.';
  end if;
end
$$;

-- The list and the aggregate share the same live site, scope and source rules.
-- These helpers are internal to the checked RPCs; none grants access by itself.
create function crm_source_recovery.contacts_standard_access_r10(
  p_user text,p_workspace text,p_location text,p_crm_verified boolean
) returns table (
  site_created_at timestamptz,site_assigned_at timestamptz,time_zone text,
  scope_id uuid,scope_from timestamptz,crm_link_present boolean
) language sql volatile set search_path=pg_catalog as $$
with permitted as materialized (
  select m.id as membership_id,l.created_at,l.contacts_assigned_at_1182,l.time_zone
  from public.merchant_workspace_memberships m
  join public.merchants l on l.id=p_location and l.workspace_id=m.workspace_id and l.location_status='active'
  join public.merchant_membership_locations ml on ml.membership_id=m.id and ml.merchant_id=l.id
  where m.merchant_user_id=p_user and m.workspace_id=p_workspace and m.status='active'
    and m.role in ('owner','admin','manager')
  for share of m,l,ml
), current_links as materialized (
  select sl.scope_id,sl.valid_from
  from public.customer_scope_locations sl cross join permitted
  where sl.workspace_id=p_workspace and sl.location_id=p_location
    and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now())
), crm_scope as materialized (
  select s.id,sl.valid_from
  from public.customer_scope_locations sl
  join public.customer_scopes s on s.workspace_id=p_workspace and s.id=sl.scope_id and s.status='active'
  cross join permitted
  where sl.workspace_id=p_workspace and sl.location_id=p_location
    and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now())
    and p_crm_verified is true and (select count(*) from current_links)=1
  for update of s for share of sl
), scope_locations as materialized (
  select historical.location_id
  from public.customer_scope_locations historical
  join crm_scope s on s.id=historical.scope_id
  where historical.workspace_id=p_workspace
  for share of historical
), allowed as (
  select s.id,s.valid_from
  from crm_scope s cross join permitted p
  where not exists(
    select 1 from scope_locations h where h.location_id<>p_location or not exists(
      select 1 from public.merchant_membership_locations ml
      where ml.membership_id=p.membership_id and ml.merchant_id=h.location_id for share
    )
  )
)
select p.created_at,p.contacts_assigned_at_1182,p.time_zone,a.id,a.valid_from,
  exists(select 1 from current_links)
from permitted p left join allowed a on true
$$;

create function crm_source_recovery.contacts_standard_game_facts_r10(
  p_workspace text,p_location text,p_site_assigned_at timestamptz
) returns setof public.leads language sql stable set search_path=pg_catalog set row_security=off as $$
  -- The locked readers supply the context. Resolve coverage once and check both incarnations.
  with coverage as materialized (
    select not public.contacts_history_erasure_unverified_1091()
      and crm_source_recovery.contacts_covered(p_workspace) as allowed,
      exists(select 1 from crm_source_recovery.erasure where observed) as has_erasures
  )
  select l.*
  from public.leads l
  join public.campaigns c on c.id=l.campaign_id and c.merchant_id=p_location
  where (select allowed from coverage) is true
    and nullif(btrim(l.email),'') is not null
    and btrim(l.id) <> '' and isfinite(l.created_at)
    and (l.pre_game_collected_at is null or isfinite(l.pre_game_collected_at))
    and not exists(select 1 from public.archived_leads a where a.id=l.id)
    and coalesce(l.pre_game_collected_at,l.created_at)>=coalesce(c.contacts_assigned_at_1182,'-infinity')
    and coalesce(l.pre_game_collected_at,l.created_at)>=coalesce(p_site_assigned_at,'-infinity')
    and not exists(
      select 1 from crm_source_recovery.erasure e
      where e.observed and e.source_token=case when (select has_erasures from coverage)
        then crm_source_recovery.source_key(l.id,l.created_at) end
    )
    and not exists(
      select 1 from crm_source_recovery.erasure e
      where e.observed and e.source_token=case when (select has_erasures from coverage)
        then crm_source_recovery.source_key(l.id,l.pre_game_collected_at) end
    )
$$;

create function crm_source_recovery.contacts_standard_manual_facts_r10(
  p_workspace text,p_scope uuid
) returns table (id uuid,workspace_id text,scope_id uuid,point_id uuid,email text,
  manual_first_name text,manual_last_name text,created_at timestamptz)
language sql stable set search_path=pg_catalog as $$
  select c.id,c.workspace_id,c.scope_id,cp.id,cp.value,c.manual_first_name,c.manual_last_name,c.created_at
  from public.crm_contacts c
  left join public.crm_contact_points cp on cp.workspace_id=c.workspace_id and cp.scope_id=c.scope_id
    and cp.contact_id=c.id and cp.kind='email'
  where c.workspace_id=p_workspace and c.scope_id=p_scope and c.source='manual'
    and public.contacts_history_manual_visible_1091(c.workspace_id,c.scope_id,c.id)
    and not public.contacts_history_is_projection_1091(c.id)
$$;

create function crm_source_recovery.contacts_standard_group_key_r10(p_id text,p_email text)
returns text language sql immutable as $$
  select coalesce('email:' operator(pg_catalog.||) public.contacts_history_email_1091(p_email),
    'source:' operator(pg_catalog.||) p_id)
$$;

create or replace function crm_source_recovery.contacts_standard_history_1182(
  p_user text, p_workspace text, p_location text, p_query text, p_page integer, p_limit integer,
  p_crm_verified boolean, p_anchor text, p_source text, p_marketing text, p_sort text
) returns jsonb language sql volatile security definer set search_path = pg_catalog, public as $$
with permitted as materialized (
  select *
  from crm_source_recovery.contacts_standard_access_r10(p_user,p_workspace,p_location,p_crm_verified)
  where p_page between 1 and 99999 and p_limit between 1 and 100
    and length(coalesce(p_query, '')) <= 100 and length(coalesce(p_anchor, '')) <= 200
    and p_source in ('all','game','manual')
    and p_marketing in ('all','unknown','not_allowed','opposed','allowed','unreachable')
    and p_sort in ('recent','first','participations','gains','name')
), crm_allowed as materialized (
  select scope_id from permitted where scope_id is not null
), facts as materialized (
  select 'legacy:' || l.id as id, l.first_name, l.email, l.created_at, l.prize_id,
    'game'::text as source, crm_source_recovery.contacts_standard_group_key_r10('legacy:'||l.id,l.email) collate "C" as grouping_key,
    l.id as legacy_id, l.campaign_id, c.title as campaign_title, l.contact_pending, l.status,
    coalesce(l.prize_label_snapshot, prize.label) as prize_label_snapshot, l.redeemed_at, l.marketing_consent, l.consent_timestamp,
    null::uuid as crm_contact_id, null::uuid as crm_point_id, null::uuid as crm_scope_id,
    'unknown'::text as marketing_state, l.created_at as activity_at,
    coalesce(l.pre_game_collected_at,l.created_at) as collected_at
  from permitted p
  cross join lateral crm_source_recovery.contacts_standard_game_facts_r10(p_workspace,p_location,p.site_assigned_at) l
  join public.campaigns c on c.id=l.campaign_id
  left join public.prizes prize on prize.id=l.prize_id and prize.campaign_id=c.id
  union all
  select 'crm:' || c.id::text || ':' || coalesce(c.point_id::text, 'none'), nullif(concat_ws(' ',c.manual_first_name,c.manual_last_name),''), c.email,
    c.created_at, null::text, 'manual'::text, crm_source_recovery.contacts_standard_group_key_r10('crm:'||c.id::text||':'||coalesce(c.point_id::text,'none'),c.email) collate "C",
    null::text, null::text, null::text, null::boolean, null::text,
    null::text, null::timestamptz, null::boolean, null::timestamptz,
    c.id, c.point_id, c.scope_id,
    case when exists(select 1 from public.crm_consent_events e where e.workspace_id=c.workspace_id
      and e.scope_id=c.scope_id and e.contact_id=c.id and e.purpose='marketing_email' and e.action='opposed') then 'opposed'
    when exists(select 1 from public.crm_consent_preferences pref where pref.workspace_id=c.workspace_id
      and pref.scope_id=c.scope_id and pref.contact_id=c.id and pref.contact_point_id=c.point_id
      and pref.purpose='marketing_email' and pref.latest_action in ('refused','withdrawn')) then 'not_allowed'
    else 'unknown' end,
    greatest(c.created_at,coalesce((select max(e.occurred_at) from public.crm_consent_events e
      where e.workspace_id=c.workspace_id and e.scope_id=c.scope_id and e.contact_id=c.id
        and e.contact_point_id=c.point_id),c.created_at)), c.created_at
  from crm_allowed s
  cross join lateral crm_source_recovery.contacts_standard_manual_facts_r10(p_workspace,s.scope_id) c
), anchor_group as materialized (
  -- The anchor is resolved only among already authorized, undeleted facts.
  select grouping_key from facts where p_anchor is not null and id=p_anchor
), scoped_keyed as materialized (
  select * from facts k
  where p_anchor is null or exists(select 1 from anchor_group a where a.grouping_key=k.grouping_key)
), authorized_plays as materialized (
  select cp.campaign_id, cp.participation_id, cp.created_at
  from public.campaign_participations cp
  join public.campaigns c on c.id=cp.campaign_id and c.merchant_id=p_location
  cross join permitted
), lead_play_keys as materialized (
  select grouping_key, campaign_id, 'lead:' || legacy_id as participation_id
  from scoped_keyed where legacy_id is not null
), session_play_keys as materialized (
  -- Resolve source/session links first. Otherwise a planner can join every
  -- contact to every play in the campaign before testing the event evidence.
  select k.grouping_key, k.campaign_id, 'session:' || (e.metadata->>'sessionId') as participation_id
  from public.campaign_events e
  join scoped_keyed k on k.campaign_id=e.campaign_id and k.legacy_id=e.lead_id
  where k.legacy_id is not null and e.event_type in ('lead_created','game_played')
    and nullif(e.metadata->>'sessionId','') is not null
), linked_participations as materialized (
  -- Only existing lead/session evidence links a play to a contact. The
  -- canonical view de-duplicates plays and excludes unfinished forms.
  select k.grouping_key, cp.campaign_id, cp.participation_id, cp.created_at
  from lead_play_keys k join authorized_plays cp using (campaign_id, participation_id)
  union
  select k.grouping_key, cp.campaign_id, cp.participation_id, cp.created_at
  from session_play_keys k join authorized_plays cp using (campaign_id, participation_id)
), participation_stats as materialized (
  select grouping_key, count(*) as participations, min(created_at) as first_participation,
    max(created_at) as last_participation
  from linked_participations group by grouping_key
), grouped as materialized (
  select grouping_key,
    (array_agg(id order by created_at desc, id desc))[1] as representative_id,
    (array_agg(email order by created_at desc, id desc))[1] as email,
    (array_agg(btrim(first_name) order by (crm_contact_id is not null) desc, created_at desc, id desc) filter (where length(btrim(coalesce(first_name, ''))) > 0))[1] as first_name,
    count(*) as source_count,
    count(*) filter (where prize_id is not null) as prize_sources,
    array_agg(distinct source order by source) as sources,
    case when bool_or(marketing_state='opposed') then 'opposed'
      when bool_or(marketing_state='not_allowed') then 'not_allowed' else 'unknown' end as marketing,
    min(collected_at) as first_at, max(activity_at) as last_at,
    min(created_at) filter(where crm_contact_id is not null) as crm_created_at,
    bool_or(coalesce(p_query, '') = '' or position(lower(p_query) in lower(coalesce(first_name, ''))) > 0
      or position(lower(p_query) in lower(coalesce(email, ''))) > 0) as matches
  from scoped_keyed group by grouping_key
), filtered as materialized (
  select g.*, coalesce(p.participations,0) as participations, p.first_participation, p.last_participation,
    greatest(g.last_at, coalesce(p.last_participation,g.last_at)) as last_activity
  from grouped g left join participation_stats p on p.grouping_key=g.grouping_key
  where g.matches and (p_source='all' or p_source=any(g.sources))
    and (p_marketing='all' or p_marketing=g.marketing)
),
page_rows as (
  select *, row_number() over (order by
    case when p_sort='name' then lower(coalesce(first_name,email,'')) end asc,
    case when p_sort='first' then first_participation end asc nulls last,
    case when p_sort='participations' then participations end desc,
    case when p_sort='gains' then prize_sources end desc,
    last_activity desc, representative_id desc) as sort_rank
  from filtered order by sort_rank
  limit p_limit offset case when p_anchor is null then (p_page - 1) * p_limit else 0 end
), selected_group as materialized (
  select grouping_key from facts where p_anchor is not null and id=p_anchor
), history_items as materialized (
  select k.id, k.source, k.first_name, k.email, k.created_at, k.campaign_title, k.contact_pending, k.status,
    k.prize_label_snapshot, k.redeemed_at, k.marketing_consent, k.consent_timestamp,
    case when k.legacy_id is not null then 'legacy' else 'crm' end as kind,
    null::text as purpose, null::text as consent_action, null::text as notice_version,
    null::text as consent_source, null::timestamptz as recorded_at
  from scoped_keyed k join selected_group selected on selected.grouping_key=k.grouping_key
  union all
  select 'consent:' || e.id::text, 'consent'::text, null::text, null::text, e.occurred_at,
    null::text, null::boolean, null::text, null::text, null::timestamptz, null::boolean, null::timestamptz,
    'consent'::text, e.purpose, e.action, e.notice_version, e.source, e.recorded_at
  from public.crm_consent_events e
  join scoped_keyed k on k.crm_contact_id=e.contact_id and k.crm_point_id=e.contact_point_id
    and k.crm_scope_id=e.scope_id
  join selected_group selected on selected.grouping_key=k.grouping_key
  where e.workspace_id=p_workspace
  union all
  -- Only a recorded send time is evidence of an outgoing reward email. The
  -- recipient, provider identifier, subject and webhook payload stay private.
  select 'reward-email:' || d.id::text, 'email'::text, null::text, null::text, d.sent_at,
    k.campaign_title, null::boolean, 'sent'::text, null::text, null::timestamptz, null::boolean, null::timestamptz,
    'email'::text, null::text, null::text, null::text, null::text, null::timestamptz
  from scoped_keyed k join selected_group selected on selected.grouping_key=k.grouping_key
  join public.reward_email_deliveries d on d.lead_id=k.legacy_id and d.campaign_id=k.campaign_id
  where k.legacy_id is not null and d.sent_at is not null
), history_rows as (
  select * from history_items order by created_at desc, id desc limit p_limit offset (p_page - 1) * p_limit
)
select jsonb_build_object(
  'authorized', exists(select 1 from permitted),
  'historicalIncomplete', exists(select 1 from permitted) and public.contacts_history_erasure_unverified_1091(),
  'crmIncomplete', exists(select 1 from permitted)
    and exists(select 1 from permitted where crm_link_present and scope_id is null),
  'loyaltyIncomplete', exists(select 1 from public.crm_contacts c join crm_allowed a on a.scope_id=c.scope_id
    where c.workspace_id=p_workspace and c.source='loyalty'),
  'total', (select count(*) from filtered),
  'uniqueAddresses', (select count(*) from filtered where grouping_key like 'email:%'),
  'sources', coalesce((select sum(source_count) from filtered), 0),
  'participations', coalesce((select sum(participations) from filtered), 0),
  'rows', coalesce((select jsonb_agg(jsonb_build_object(
    'id', representative_id, 'email', email, 'firstName', first_name,
    'sources', source_count, 'sourceTypes', sources, 'marketing', marketing, 'prizeSources', prize_sources,
    'participations', participations, 'firstParticipationAt', first_participation,
    'lastParticipationAt', last_participation, 'firstSourceAt', first_at, 'lastSourceAt', last_at, 'crmCreatedAt', crm_created_at
  ) order by sort_rank) from page_rows), '[]'::jsonb),
  'historyTotal', (select count(*) from history_items),
  'history', coalesce((select jsonb_agg(jsonb_build_object(
    'id', id, 'kind', kind, 'source', source, 'firstName', first_name, 'email', email, 'createdAt', created_at,
    'campaignTitle', campaign_title, 'contactPending', contact_pending, 'status', status,
    'prizeLabel', prize_label_snapshot, 'redeemedAt', redeemed_at,
    'historicalMarketingChoice', marketing_consent, 'historicalChoiceAt', consent_timestamp,
    'purpose', purpose, 'consentAction', consent_action, 'noticeVersion', notice_version,
    'consentSource', consent_source, 'recordedAt', recorded_at
  ) order by created_at desc, id desc) from history_rows), '[]'::jsonb)
);
$$;

-- Stock and graph use the same authorized snapshot. The graph describes the
-- first admissible facts of the currently readable stock, including facts
-- before the chart. It cannot certify what a restoration or purge removed.
create function public.contacts_home_standard_indicators_r10(
  p_user text,p_workspace text,p_location text,p_crm_verified boolean default false
) returns jsonb language plpgsql volatile security definer set search_path=pg_catalog
set lock_timeout='150ms' as $$
declare
  access record;
  result jsonb;
  local_day date;
  journal_allows_current_sources boolean;
  previous_recovery text;
  previous_workspace text;
  unavailable constant jsonb:='{"state":"unavailable","total":null,"scope":null,"timeZone":null,"days":[]}';
begin
  perform 1 from crm_source_recovery.checkpoint where singleton and not armed and suspended for share;
  journal_allows_current_sources:=found;
  select * into access from crm_source_recovery.contacts_standard_access_r10(
    p_user,p_workspace,p_location,p_crm_verified);
  if not found then return null; end if;
  if not journal_allows_current_sources then return unavailable; end if;

  if access.time_zone not in ('Europe/Paris','America/Toronto','America/Winnipeg','America/Edmonton','America/Vancouver')
    and not exists(select 1 from pg_timezone_names z where z.name=access.time_zone)
  then access.time_zone:=null; end if;
  local_day:=timezone(access.time_zone,statement_timestamp())::date;
  previous_recovery:=current_setting('okado.contacts_recovery_1098',true);
  previous_workspace:=current_setting('okado.contacts_workspace_1098',true);
  perform set_config('okado.contacts_recovery_1098','{"current_sources":true}',true);
  perform set_config('okado.contacts_workspace_1098',p_workspace,true);

  with facts as (
    select crm_source_recovery.contacts_standard_group_key_r10('legacy:'||l.id,l.email) collate "C" as group_key,
      coalesce(l.pre_game_collected_at,l.created_at) as first_at,
      case when l.contact_visit_id is not null and not l.contact_pending and l.pre_game_collected_at is null
        then l.created_at end as unclear_until
    from crm_source_recovery.contacts_standard_game_facts_r10(p_workspace,p_location,access.site_assigned_at) l
    union all
    select crm_source_recovery.contacts_standard_group_key_r10('crm:'||c.id::text||':'||coalesce(c.point_id::text,'none'),c.email) collate "C",
      c.created_at,null::timestamptz
    from crm_source_recovery.contacts_standard_manual_facts_r10(p_workspace,access.scope_id) c
  ), groups as materialized (
    select group_key,min(first_at) as first_at,max(unclear_until) as unclear_until,
      bool_and(isfinite(first_at) and first_at<=statement_timestamp()) as dates_valid
    from facts group by group_key
  ), bounds as materialized (
    select count(*) as total,
      case when coalesce(bool_and(dates_valid),true) and isfinite(access.site_created_at)
        then greatest(access.site_created_at,access.site_assigned_at,access.scope_from,
          (select max(c.contacts_assigned_at_1182) from public.campaigns c where c.merchant_id=p_location),
          max(unclear_until)+interval '1 microsecond')
      end as opens_at
    from groups
  ), days as (
    select local_day-n as day,
      timezone(access.time_zone,(local_day-n)::timestamp)>=b.opens_at as covered
    from generate_series(1,30) n cross join bounds b
    where local_day is not null
  ), counts as (
    select timezone(access.time_zone,g.first_at)::date as day,count(*) as count
    from groups g cross join bounds b
    where isfinite(g.first_at) and g.first_at>=b.opens_at
    group by 1
  ), chart as (
    select count(*) filter(where d.covered) as covered,
      coalesce(jsonb_agg(jsonb_build_object('date',d.day,'count',
        case when d.covered then coalesce(c.count,0) end) order by d.day),'[]'::jsonb) as days
    from days d left join counts c on c.day=d.day
  )
  select jsonb_build_object(
    'state',case when chart.covered=30 and not (access.crm_link_present and access.scope_id is null)
      then 'complete' else 'partial' end,
    'scope',case when access.scope_id is null then 'game' else 'standard' end,
    'total',bounds.total,'timeZone',access.time_zone,'days',chart.days)
  into result from bounds cross join chart;

  perform set_config('okado.contacts_recovery_1098',previous_recovery,true);
  perform set_config('okado.contacts_workspace_1098',previous_workspace,true);
  return result;
end
$$;

revoke all on function crm_source_recovery.contacts_standard_access_r10(text,text,text,boolean),
  crm_source_recovery.contacts_standard_game_facts_r10(text,text,timestamptz),
  crm_source_recovery.contacts_standard_manual_facts_r10(text,uuid),
  crm_source_recovery.contacts_standard_group_key_r10(text,text),
  public.contacts_home_standard_indicators_r10(text,text,text,boolean)
  from public,anon,authenticated,service_role;
grant execute on function public.contacts_home_standard_indicators_r10(text,text,text,boolean) to service_role;
commit;
