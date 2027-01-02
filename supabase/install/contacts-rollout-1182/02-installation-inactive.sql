-- Généré par scripts/build-contacts-rollout-install-sql.mjs. Copier le fichier entier.
begin;

set local lock_timeout='4s';

select pg_advisory_xact_lock(1182, 0);

do $guard$
declare failure text;
begin
  select string_agg(key, ', ' order by key) into failure
  from (select
  to_regclass('crm_source_recovery.checkpoint') is not null
    and to_regclass('public.contacts_projection_capture_1091') is not null
    and to_regclass('public.archived_leads') is not null
    and to_regclass('public.customer_scope_locations') is not null as objets_requis,
  to_regprocedure('public.contacts_history_lead_visible_1091(text,text)') is not null
    and to_regprocedure('public.contacts_history_manual_visible_1091(text,uuid,uuid)') is not null
    and to_regprocedure('public.contacts_manual_save_b2(text,text,text,uuid,uuid,uuid,uuid,integer,text,text,text,boolean)') is not null
    and to_regprocedure('public.crm_legacy_history_available_1098(text,boolean,jsonb)') is not null as protections_requises,
  exists(select 1 from crm_source_recovery.checkpoint where singleton and not armed and suspended)
    as journal_desarme_suspendu,
  exists(select 1 from public.contacts_projection_capture_1091 where singleton and (
    (pilot_location is null and not enabled) or pilot_location='merchant-f0059390'
  )) as capture_existante_compatible,
  not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='crm_source_recovery' and c.relname like 'contacts_rollout%1182')
    and not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
      where n.nspname in ('public','crm_source_recovery') and p.proname like '%1182')
    and not exists(select 1 from pg_trigger where tgname like 'contacts%1182')
    and not exists(select 1 from pg_attribute where attname='contacts_assigned_at_1182' and not attisdropped)
    as aucune_installation_partielle) checks cross join lateral jsonb_each(to_jsonb(checks))
  where value is distinct from 'true'::jsonb;
  if failure is not null then raise exception 'Précontrôle en échec #1182 : %', failure; end if;
end
$guard$;

set local lock_timeout='4s';

-- A reassignment admits new collections without transferring earlier facts.
alter table public.campaigns add column contacts_assigned_at_1182 timestamptz;
alter table public.merchants add column contacts_assigned_at_1182 timestamptz;

create function crm_source_recovery.track_contacts_assignment_1182()
returns trigger language plpgsql set search_path=pg_catalog as $$
begin
  if (to_jsonb(new)->'merchant_id') is distinct from (to_jsonb(old)->'merchant_id')
    or (to_jsonb(new)->'workspace_id') is distinct from (to_jsonb(old)->'workspace_id')
  then new.contacts_assigned_at_1182:=statement_timestamp();
  else new.contacts_assigned_at_1182:=old.contacts_assigned_at_1182;
  end if;
  return new;
end $$;

create trigger contacts_assignment_1182 before update of merchant_id,contacts_assigned_at_1182 on public.campaigns
for each row execute function crm_source_recovery.track_contacts_assignment_1182();
create trigger contacts_assignment_1182 before update of workspace_id,contacts_assigned_at_1182 on public.merchants
for each row execute function crm_source_recovery.track_contacts_assignment_1182();

-- No projection, resumption job or external-proof assertion is created.

-- Standard Contacts reuses the established list and history contract. Scope,
-- source and campaign restrictions are applied before grouping and counts.
create function crm_source_recovery.contacts_standard_history_1182(
  p_user text, p_workspace text, p_location text, p_query text, p_page integer, p_limit integer,
  p_crm_verified boolean, p_anchor text, p_source text, p_marketing text, p_sort text
) returns jsonb language sql volatile security definer set search_path = pg_catalog, public as $$
with permitted as materialized (
  select m.id as membership_id, m.role, l.contacts_assigned_at_1182 as site_assigned_at
  from public.merchant_workspace_memberships m
  join public.merchants l on l.id = p_location and l.workspace_id = m.workspace_id and l.location_status = 'active'
  join public.merchant_membership_locations ml on ml.membership_id = m.id and ml.merchant_id = l.id
  where m.merchant_user_id = p_user and m.workspace_id = p_workspace and m.status = 'active'
    and m.role in ('owner', 'admin', 'manager')
    and p_page between 1 and 99999 and p_limit between 1 and 100
    and length(coalesce(p_query, '')) <= 100 and length(coalesce(p_anchor, '')) <= 200
    and p_source in ('all','game','manual')
    and p_marketing in ('all','unknown','not_allowed','opposed','allowed','unreachable')
    and p_sort in ('recent','first','participations','gains','name')
  for share of m, l, ml
), crm_scope as materialized (
  select s.id as scope_id
  from permitted p
  join public.customer_scope_locations sl on sl.workspace_id=p_workspace and sl.location_id=p_location
    and sl.valid_from <= now() and (sl.valid_until is null or sl.valid_until > now())
  join public.customer_scopes s on s.workspace_id=p_workspace and s.id=sl.scope_id and s.status='active'
  where p_crm_verified is true and p.role in ('owner','admin','manager')
    and (select count(*) from public.customer_scope_locations candidate
      where candidate.workspace_id=p_workspace and candidate.location_id=p_location
        and candidate.valid_from<=now() and (candidate.valid_until is null or candidate.valid_until>now())) = 1
  for update of s for share of sl
), scope_locations as materialized (
  select historical.scope_id, historical.location_id
  from public.customer_scope_locations historical
  join crm_scope s on s.scope_id=historical.scope_id
  where historical.workspace_id=p_workspace
  for share of historical
), crm_allowed as materialized (
  select s.scope_id
  from crm_scope s cross join permitted p
  where not exists (
    select 1 from scope_locations historical
    where historical.scope_id=s.scope_id and (historical.location_id<>p_location or not exists (
      select 1 from public.merchant_membership_locations ml
      where ml.membership_id=p.membership_id and ml.merchant_id=historical.location_id for share
    ))
  )
), facts as materialized (
  select 'legacy:' || l.id as id, l.first_name, l.email, l.created_at, l.prize_id,
    'game'::text as source, public.contacts_history_email_1091(l.email) as canonical,
    l.id as legacy_id, l.campaign_id, c.title as campaign_title, l.contact_pending, l.status,
    coalesce(l.prize_label_snapshot, prize.label) as prize_label_snapshot, l.redeemed_at, l.marketing_consent, l.consent_timestamp,
    null::uuid as crm_contact_id, null::uuid as crm_point_id, null::uuid as crm_scope_id,
    'unknown'::text as marketing_state, l.created_at as activity_at,
    coalesce(l.pre_game_collected_at,l.created_at) as collected_at
  from public.leads l
  join public.campaigns c on c.id = l.campaign_id and c.merchant_id = p_location
  left join public.prizes prize on prize.id=l.prize_id and prize.campaign_id=c.id
  cross join permitted
  where nullif(btrim(l.email), '') is not null
    and not public.contacts_history_erasure_unverified_1091()
    and public.contacts_history_lead_visible_1091(p_workspace,l.id::text) is true
    and (l.pre_game_collected_at is null or crm_source_recovery.source_erased(
      crm_source_recovery.source_key(l.id,l.pre_game_collected_at)) is false)
    and not exists (select 1 from public.archived_leads a where a.id=l.id)
    and coalesce(l.pre_game_collected_at,l.created_at)>=coalesce(c.contacts_assigned_at_1182,'-infinity')
    and coalesce(l.pre_game_collected_at,l.created_at)>=coalesce(permitted.site_assigned_at,'-infinity')
  union all
  select 'crm:' || c.id::text || ':' || coalesce(cp.id::text, 'none'), nullif(concat_ws(' ',c.manual_first_name,c.manual_last_name),''), cp.value,
    c.created_at, null::text, coalesce(c.source, 'unknown'), public.contacts_history_email_1091(cp.value),
    null::text, null::text, null::text, null::boolean, null::text,
    null::text, null::timestamptz, null::boolean, null::timestamptz,
    c.id, cp.id, c.scope_id,
    case when exists(select 1 from public.crm_consent_events e where e.workspace_id=c.workspace_id
      and e.scope_id=c.scope_id and e.contact_id=c.id and e.purpose='marketing_email' and e.action='opposed') then 'opposed'
    when exists(select 1 from public.crm_consent_preferences pref where pref.workspace_id=c.workspace_id
      and pref.scope_id=c.scope_id and pref.contact_id=c.id and pref.contact_point_id=cp.id
      and pref.purpose='marketing_email' and pref.latest_action in ('refused','withdrawn')) then 'not_allowed'
    else 'unknown' end,
    greatest(c.created_at,coalesce((select max(e.occurred_at) from public.crm_consent_events e
      where e.workspace_id=c.workspace_id and e.scope_id=c.scope_id and e.contact_id=c.id
        and e.contact_point_id=cp.id),c.created_at)), c.created_at
  from public.crm_contacts c
  join crm_allowed s on s.scope_id=c.scope_id
  left join public.crm_contact_points cp on cp.workspace_id=c.workspace_id and cp.scope_id=c.scope_id
    and cp.contact_id=c.id and cp.kind='email'
  -- CRM origin alone does not establish a right to expose a loyalty source.
  -- Exclude it before grouping, search, counts, detail and export until a
  -- per-card link and authorization are available in the same snapshot.
  where c.workspace_id=p_workspace and c.source='manual'
    and (c.source is distinct from 'manual' or public.contacts_history_manual_visible_1091(c.workspace_id,c.scope_id,c.id))
    and not public.contacts_history_is_projection_1091(c.id)
), keyed as materialized (
  select *, (case when canonical is null then 'source:' || id else 'email:' || canonical end) collate "C" as grouping_key
  from facts
), anchor_group as materialized (
  -- The anchor is resolved only among already authorized, undeleted facts.
  select grouping_key from keyed where p_anchor is not null and id=p_anchor
), scoped_keyed as materialized (
  select * from keyed k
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
  select grouping_key from keyed where p_anchor is not null and id=p_anchor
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
    and exists(select 1 from public.customer_scope_locations candidate where candidate.workspace_id=p_workspace
      and candidate.location_id=p_location and candidate.valid_from<=now() and (candidate.valid_until is null or candidate.valid_until>now()))
    and not exists(select 1 from crm_allowed),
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

-- Scope and erasure checks remain in the publishing transaction. This
-- permission is limited to live canonical sources in ordinary operation.
create function public.contacts_rollout_history_1182(
  p_user text,p_workspace text,p_location text,p_args jsonb
) returns jsonb language plpgsql volatile security definer set search_path=pg_catalog
as $$
declare
  a record;
  result jsonb;
  previous_recovery text;
  previous_workspace text;
begin
  if jsonb_typeof(p_args) is distinct from 'object' then return null; end if;
  perform 1 from crm_source_recovery.checkpoint where singleton and not armed and suspended for share;
  if not found then return null; end if;
  select * into a from jsonb_to_record(p_args) x(
    p_query text,p_page integer,p_limit integer,p_crm_verified boolean,p_anchor text,
    p_source text,p_marketing text,p_sort text);
  if a.p_anchor is not null and not (starts_with(a.p_anchor,'legacy:') or starts_with(a.p_anchor,'crm:'))
    then return null; end if;
  -- Hosted SQL cannot store these custom settings in CREATE FUNCTION.
  previous_recovery:=current_setting('okado.contacts_recovery_1098',true);
  previous_workspace:=current_setting('okado.contacts_workspace_1098',true);
  perform set_config('okado.contacts_recovery_1098','{"current_sources":true}',true);
  perform set_config('okado.contacts_workspace_1098',p_workspace,true);
  result:=crm_source_recovery.contacts_standard_history_1182(
    p_user,p_workspace,p_location,a.p_query,a.p_page,a.p_limit,
    a.p_crm_verified,a.p_anchor,a.p_source,a.p_marketing,a.p_sort);
  perform set_config('okado.contacts_recovery_1098',previous_recovery,true);
  perform set_config('okado.contacts_workspace_1098',previous_workspace,true);
  if result->>'authorized' is distinct from 'true'
    or result->>'historicalIncomplete' is distinct from 'false'
  then return null; end if;
  return result || jsonb_build_object('loyaltyIncomplete',false,'loyaltyAvailable',false);
end
$$;

-- An authorized first save may create its own monosite scope. Never reassign
-- an existing scope or change a verified controller through this entry point.
create function public.contacts_rollout_create_1182(
  p_user text,p_workspace text,p_location text,p_request uuid,p_email text,p_controller text,p_first_name text,p_last_name text
) returns jsonb language plpgsql volatile security definer set search_path=pg_catalog as $$
declare
  site record;
  scope_id uuid;
  created_scope boolean:=false;
  result jsonb;
begin
  if p_request is null or p_email is null or length(p_email)>320 or p_email<>btrim(p_email)
    or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  then return jsonb_build_object('code','invalid'); end if;
  if length(btrim(p_first_name))>80 or p_first_name ~ '[[:cntrl:]]'
    or length(btrim(p_last_name))>80 or p_last_name ~ '[[:cntrl:]]'
  then return jsonb_build_object('code','invalid'); end if;
  perform 1 from crm_source_recovery.checkpoint where singleton and not armed and suspended for share;
  if not found then return null; end if;
  select l.company_name,l.time_zone into site
  from public.merchants l
  join public.merchant_workspace_memberships m on m.workspace_id=l.workspace_id
  join public.merchant_membership_locations ml on ml.membership_id=m.id and ml.merchant_id=l.id
  where l.id=p_location and l.workspace_id=p_workspace and l.location_status='active'
    and m.merchant_user_id=p_user and m.status='active' and m.role in ('owner','admin')
  for no key update of l for share of m,ml;
  if not found then return null; end if;
  select s.id into scope_id
  from public.customer_scope_locations sl
  join public.customer_scopes s on (s.id,s.workspace_id)=(sl.scope_id,sl.workspace_id)
  where (sl.workspace_id,sl.location_id)=(p_workspace,p_location) and sl.valid_from<=now()
    and (sl.valid_until is null or sl.valid_until>now()) and s.status='active'
    and not exists(select 1 from public.customer_scope_locations other
      where (other.workspace_id,other.scope_id)=(s.workspace_id,s.id) and other.location_id<>p_location)
  for update of s for share of sl;
  if scope_id is null then
    -- Historical or scheduled links require their existing resolution.
    if exists(select 1 from public.customer_scope_locations sl
      where (sl.workspace_id,sl.location_id)=(p_workspace,p_location))
    then return jsonb_build_object('code','scope_unavailable'); end if;
    if p_controller is null or p_controller<>btrim(p_controller)
      or length(p_controller) not between 2 and 180 or p_controller ~ '[[:cntrl:]]'
    then return jsonb_build_object('code','controller_required'); end if;
    insert into public.customer_scopes(workspace_id,display_name,legal_controller_label,time_zone,status,verified_config_at)
      values(p_workspace,coalesce(nullif(btrim(site.company_name),''),p_controller),p_controller,
        coalesce(nullif(site.time_zone,''),'Europe/Paris'),'active',statement_timestamp())
      returning id into scope_id;
    insert into public.customer_scope_locations(workspace_id,scope_id,location_id,valid_from)
      values(p_workspace,scope_id,p_location,now());
    created_scope:=true;
  end if;
  result:=public.contacts_manual_save_b2(
    p_user,p_workspace,p_location,scope_id,p_request,null,null,null,p_email,p_first_name,p_last_name,false);
  if created_scope and result->>'code' is distinct from 'saved' then
    raise exception 'Le premier contact n’a pas été enregistré.';
  end if;
  return result;
end
$$;

revoke all on function crm_source_recovery.track_contacts_assignment_1182(),
  crm_source_recovery.contacts_standard_history_1182(text,text,text,text,integer,integer,boolean,text,text,text,text),
  public.contacts_rollout_history_1182(text,text,text,jsonb),
  public.contacts_rollout_create_1182(text,text,text,uuid,text,text,text,text)
  from public,anon,authenticated,service_role;
grant execute on function public.contacts_rollout_history_1182(text,text,text,jsonb),
  public.contacts_rollout_create_1182(text,text,text,uuid,text,text,text,text) to service_role;

do $guard$
declare failure text;
begin
  select string_agg(key, ', ' order by key) into failure
  from (with entrypoints(signature) as (values
  ('public.contacts_rollout_history_1182(text,text,text,jsonb)'::regprocedure),
  ('public.contacts_rollout_create_1182(text,text,text,uuid,text,text,text,text)'::regprocedure)
)
select
  exists(select 1 from crm_source_recovery.checkpoint where singleton and not armed and suspended)
    as journal_desarme_suspendu,
  exists(select 1 from public.contacts_projection_capture_1091 where singleton and (
    (pilot_location is null and not enabled) or pilot_location='merchant-f0059390'
  )) as pilote_inchange,
  (select count(*)=2 and bool_and(has_function_privilege('service_role',signature,'execute')
    and not has_function_privilege('anon',signature,'execute') and not has_function_privilege('authenticated',signature,'execute'))
    from entrypoints) as rpc_reservees_au_serveur,
  not has_function_privilege('service_role',
    'crm_source_recovery.contacts_standard_history_1182(text,text,text,text,integer,integer,boolean,text,text,text,text)','execute')
    and not has_function_privilege('service_role','crm_source_recovery.track_contacts_assignment_1182()','execute')
    as fonctions_internes_privees,
  (select count(*)=2 from pg_trigger where tgname='contacts_assignment_1182'
    and tgrelid in ('public.campaigns'::regclass,'public.merchants'::regclass) and tgenabled='O')
    as rattachements_proteges,
  to_regclass('crm_source_recovery.contacts_rollout_work_1182') is null
    and to_regclass('crm_source_recovery.contacts_rollout_pending_1182') is null as aucune_projection_multisite) checks cross join lateral jsonb_each(to_jsonb(checks))
  where value is distinct from 'true'::jsonb;
  if failure is not null then raise exception 'Postcontrôle en échec #1182 : %', failure; end if;
end
$guard$;

commit;
