begin;
set local search_path=pg_catalog,public;

-- Called only after the current scope has been resolved. Both existing
-- checks take the locks needed to serialize revocations with the read.
create function public.contacts_loyalty_access_b2(p_user text,p_workspace text,p_location text,p_scope uuid)
returns boolean language sql volatile set search_path=pg_catalog,public as $$
  select case when p_scope is not null
    and public.loyalty_checkout_access_1062(p_user,p_workspace,p_location,p_scope) is true
  then public.loyalty_pilot_site_allowed_1066(p_workspace,p_scope,p_location,false) is true
    and exists(select 1 from public.merchant_workspace_memberships m
      where m.merchant_user_id=p_user and m.workspace_id=p_workspace and m.status='active'
        and m.role in ('owner','admin','manager') for share)
    and (select count(*)=1 from public.customer_scope_locations sl
      where sl.workspace_id=p_workspace and sl.location_id=p_location and sl.valid_from<=clock_timestamp()
        and (sl.valid_until is null or sl.valid_until>clock_timestamp()))
  else false end
$$;

-- The canonical explicit link is persisted by the verified issuance flow.
-- Absence of a CRM origin is normal for cards issued by the older flow.
-- Only manual contacts can use a CRM group, via the exact contact id.
create function public.contacts_loyalty_facts_b2(p_workspace text,p_location text,p_scope uuid,p_contact uuid default null)
returns table(contact_id uuid,email text,created_at timestamptz,card_only boolean,card_created_at timestamptz)
language sql stable set search_path=pg_catalog,public as $$
  select c.id,i.email,c.created_at,c.source is distinct from 'manual',i.created_at
  from public.loyalty_identity_contacts_1058 l
  join public.loyalty_identities i on i.workspace_id=l.workspace_id and i.scope_id=l.scope_id and i.id=l.identity_id
  join public.crm_contacts c on c.workspace_id=l.workspace_id and c.scope_id=l.scope_id and c.id=l.contact_id
  where l.workspace_id=p_workspace and l.scope_id=p_scope and (p_contact is null or l.contact_id=p_contact)
    and (c.source is null or c.source in ('manual','loyalty'))
    and not public.contacts_history_is_projection_1091(c.id)
    and not exists(select 1 from public.loyalty_identity_restrictions_1066 r
      where r.workspace_id=l.workspace_id and r.scope_id=l.scope_id and r.identity_id=l.identity_id)
    and exists(select 1 from public.loyalty_program_sites_1051 ps
      join public.loyalty_programs_1051 p on p.workspace_id=ps.workspace_id and p.scope_id=ps.scope_id and p.id=ps.program_id
      where ps.workspace_id=p_workspace and ps.scope_id=p_scope and ps.location_id=p_location and ps.selected
        and ((ps.active and p.active) or exists(select 1 from public.loyalty_cycles_1051 c
          where c.workspace_id=p.workspace_id and c.scope_id=p.scope_id and c.program_id=p.id and c.contact_id=l.contact_id)))
$$;

create function public.contacts_loyalty_programs_b2(p_workspace text,p_location text,p_scope uuid,p_contact uuid)
returns jsonb language sql stable set search_path=pg_catalog,public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'active',p.active and ps.active,'threshold',coalesce(c.threshold,p.threshold),
    'stamps',case when c.id is null then 0 else (select count(*) from public.loyalty_stamps_1051 t
      where t.workspace_id=p_workspace and t.scope_id=p_scope and t.program_id=p.id and t.contact_id=p_contact and t.cycle_id=c.id) end,
    'reward',coalesce((coalesce(c.reward_terms,p.reward_terms))->>'reward',''),
    'availableRewards',(select count(*) from public.loyalty_rewards_1051 r
      where r.workspace_id=p_workspace and r.scope_id=p_scope and r.program_id=p.id and r.contact_id=p_contact
        and not exists(select 1 from public.loyalty_reward_redemptions_1062 d
          where d.workspace_id=r.workspace_id and d.scope_id=r.scope_id and d.reward_id=r.id))
  ) order by (p.active and ps.active) desc,p.id),'[]'::jsonb)
  from public.loyalty_programs_1051 p
  join public.loyalty_program_sites_1051 ps on ps.workspace_id=p.workspace_id and ps.scope_id=p.scope_id
    and ps.program_id=p.id and ps.location_id=p_location and ps.selected
  left join public.loyalty_cycles_1051 c on c.workspace_id=p_workspace and c.scope_id=p_scope
    and c.program_id=p.id and c.contact_id=p_contact and c.completed_at is null
  where p.workspace_id=p_workspace and p.scope_id=p_scope and ((p.active and ps.active) or exists(
    select 1 from public.loyalty_cycles_1051 h where h.workspace_id=p_workspace and h.scope_id=p_scope
      and h.program_id=p.id and h.contact_id=p_contact))
$$;

create function public.contacts_loyalty_activity_b2(p_workspace text,p_location text,p_scope uuid,p_contact uuid,p_card_created_at timestamptz)
returns table(id text,kind text,at timestamptz,reward text)
language sql volatile set search_path=pg_catalog,public as $$
with selected_programs as materialized (
  select ps.program_id from public.loyalty_program_sites_1051 ps
  where ps.workspace_id=p_workspace and ps.scope_id=p_scope and ps.location_id=p_location and ps.selected
  for share of ps
)
  select 'loyalty-card:'||p_contact::text as id,'loyalty_card'::text as kind,p_card_created_at as at,null::text as reward
  union all
  select 'loyalty-stamp:'||s.id::text,'loyalty_stamp',s.created_at,null::text
  from public.loyalty_stamps_1051 s join selected_programs p on p.program_id=s.program_id
  where s.workspace_id=p_workspace and s.scope_id=p_scope and s.contact_id=p_contact
  union all
  select 'loyalty-reward:'||r.id::text,'loyalty_reward',r.awarded_at,r.reward_terms->>'reward'
  from public.loyalty_rewards_1051 r join selected_programs p on p.program_id=r.program_id
  where r.workspace_id=p_workspace and r.scope_id=p_scope and r.contact_id=p_contact
  union all
  select 'loyalty-redemption:'||d.reward_id::text,'loyalty_redemption',d.used_at,r.reward_terms->>'reward'
  from public.loyalty_rewards_1051 r join selected_programs p on p.program_id=r.program_id
  join public.loyalty_reward_redemptions_1062 d on d.workspace_id=r.workspace_id and d.scope_id=r.scope_id and d.reward_id=r.id
  where r.workspace_id=p_workspace and r.scope_id=p_scope and r.contact_id=p_contact
$$;

-- The card is addressed by an opaque server-bound route. Card events always
-- belong to this explicit CRM identity, even if an address is shared.
create function public.contacts_loyalty_card_b2(
  p_user text,p_workspace text,p_location text,p_scope uuid,p_contact uuid,p_page integer,p_limit integer
) returns jsonb language sql volatile security definer set search_path=pg_catalog,public as $$
with permission as materialized (
  select p_scope as id where p_contact is not null and p_page between 1 and 99999 and p_limit between 1 and 100
    and public.contacts_loyalty_access_b2(p_user,p_workspace,p_location,p_scope)
), card as materialized (
  select f.* from permission p
  cross join lateral public.contacts_loyalty_facts_b2(p_workspace,p_location,p.id,p_contact) f
), activity as materialized (
  select a.* from card c cross join lateral public.contacts_loyalty_activity_b2(
    p_workspace,p_location,p_scope,c.contact_id,c.card_created_at) a
), event_page as (
  select * from activity order by at desc,id desc limit p_limit offset (p_page-1)*p_limit
)
select jsonb_build_object('email',card.email,'createdAt',card.created_at,'cardOnly',card.card_only,
  'programs',public.contacts_loyalty_programs_b2(p_workspace,p_location,p_scope,card.contact_id),
  'historyTotal',(select count(*) from activity),'lastAt',(select max(at) from activity),
  'events',coalesce((select jsonb_agg(to_jsonb(e) order by at desc,id desc) from event_page e),'[]'::jsonb))
from card
$$;

revoke all on function public.contacts_loyalty_access_b2(text,text,text,uuid),
  public.contacts_loyalty_facts_b2(text,text,uuid,uuid),
  public.contacts_loyalty_programs_b2(text,text,uuid,uuid),
  public.contacts_loyalty_card_b2(text,text,text,uuid,uuid,integer,integer),
  public.contacts_loyalty_activity_b2(text,text,uuid,uuid,timestamptz)
from public,anon,authenticated,service_role;
grant execute on function public.contacts_loyalty_card_b2(text,text,text,uuid,uuid,integer,integer) to service_role;

create function public.contacts_projection_b2_list_1091(
  p_user text,p_workspace text,p_location text,p_query text,p_page integer,p_limit integer,
  p_source text,p_marketing text,p_sort text,p_loyalty_scope uuid
) returns jsonb language sql volatile security definer set search_path=pg_catalog,public as $$
with permitted as materialized (
  select m.id from public.merchant_workspace_memberships m
  join public.merchants l on l.id=p_location and l.workspace_id=m.workspace_id and l.location_status='active'
  join public.merchant_membership_locations ml on ml.membership_id=m.id and ml.merchant_id=l.id
  where m.merchant_user_id=p_user and m.workspace_id=p_workspace and m.status='active' and m.role in ('owner','admin','manager')
    and p_page between 1 and 99999 and (p_limit between 1 and 100 or (p_limit between 101 and 1001 and m.role in ('owner','admin'))) and length(coalesce(p_query,''))<=100
    and p_source in ('all','game','manual','loyalty') and p_marketing in ('all','unknown','not_allowed','opposed','allowed','unreachable')
    and p_sort in ('recent','first','participations','gains','name')
  for share of m,l,ml
), current_scope as materialized (
  select sc.id from public.customer_scopes sc
  join public.customer_scope_locations sl on sl.workspace_id=sc.workspace_id and sl.scope_id=sc.id
  cross join permitted
  where sc.workspace_id=p_workspace and sc.status='active' and sl.location_id=p_location
    and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now())
    and (select count(*) from public.customer_scope_locations s where s.workspace_id=p_workspace and s.location_id=p_location
      and s.valid_from<=now() and (s.valid_until is null or s.valid_until>now()))=1
  for update of sc for share of sl
), history_sites as materialized (
  select sl.location_id from public.customer_scope_locations sl join current_scope sc on sc.id=sl.scope_id
  where sl.workspace_id=p_workspace for share of sl
), allowed_scope as materialized (
  select sc.id from current_scope sc cross join permitted p
  where not exists(select 1 from history_sites h where not exists(
    select 1 from public.merchant_membership_locations ml where ml.membership_id=p.id and ml.merchant_id=h.location_id for share))
), loyalty_scope as materialized (
  select a.id from allowed_scope a where a.id=p_loyalty_scope
    and public.contacts_loyalty_access_b2(p_user,p_workspace,p_location,a.id)
), manual_expected as materialized (
  select f.*, nullif(concat_ws(' ',c.manual_first_name,c.manual_last_name),'') as display_name
  from allowed_scope a join public.contacts_projection_manual_facts_1091(p_location) f on f.scope_id=a.id
  join public.crm_contacts c on c.id=f.contact_id and c.scope_id=f.scope_id and c.workspace_id=f.workspace_id
  where f.workspace_id=p_workspace
), manual_difference as (
  (select source_id,contact_id::text,source_at,email,group_key,display_name from manual_expected
  except select source_id,source_parent_id,source_at,email,group_key,first_name from public.contacts_projection_sources_1091
    where workspace_id=p_workspace and location_id=p_location and source_kind='crm')
  union all
  (select source_id,source_parent_id,source_at,email,group_key,first_name from public.contacts_projection_sources_1091
    where workspace_id=p_workspace and location_id=p_location and source_kind='crm'
  except select source_id,contact_id::text,source_at,email,group_key,display_name from manual_expected)
), ready as materialized (
  select case when exists(select 1 from allowed_scope)
    and public.contacts_projection_readiness_1091(p_workspace,p_location) is true
    and public.contacts_projection_bootstrap_complete_1091(p_workspace,p_location) is true
    and exists(select 1 from public.contacts_projection_bootstrap_1091 b
      where b.workspace_id=p_workspace and b.location_id=p_location and b.manual_complete)
    and not public.contacts_history_erasure_unverified_1091()
    and coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false)
    and not exists(select 1 from public.contacts_projection_pending_1091)
    and not exists(select 1 from public.contacts_projection_crm_pending_1091)
  then not exists(select 1 from manual_difference)
    and not exists(select 1 from public.crm_contacts c join allowed_scope a on a.id=c.scope_id
      where c.workspace_id=p_workspace and c.source is distinct from 'manual' and c.source is distinct from 'loyalty'
        and not public.contacts_history_is_projection_1091(c.id)
        and not (c.source is null and exists(select 1 from public.loyalty_identity_contacts_1058 l
          where l.workspace_id=c.workspace_id and l.scope_id=c.scope_id and l.contact_id=c.id)))
    and public.contacts_projection_leads_current_1091(p_workspace,p_location) else false end as ok
), manual_preferences as materialized (
  select f.group_key,
    bool_or(exists(select 1 from public.crm_consent_events e where e.workspace_id=p_workspace and e.scope_id=f.scope_id
      and e.contact_id=f.contact_id and e.purpose='marketing_email' and e.action='opposed')) as opposed,
    bool_or(exists(select 1 from public.crm_consent_preferences pref where pref.workspace_id=p_workspace and pref.scope_id=f.scope_id
      and pref.contact_id=f.contact_id and pref.contact_point_id=f.point_id and pref.purpose='marketing_email'
      and pref.latest_action in ('refused','withdrawn'))) as not_allowed,
    count(*) as manual_count, min(f.source_at) as crm_created_at, max(f.source_at) as manual_at,
    max((select max(e.occurred_at) from public.crm_consent_events e where e.workspace_id=p_workspace and e.scope_id=f.scope_id
      and e.contact_id=f.contact_id and e.contact_point_id=f.point_id)) as consent_at
  from manual_expected f group by f.group_key
), search_hits as materialized (
  -- Search stored source names and addresses once. A join by group key then
  -- keeps the result identical for groups with an older name or address.
  select distinct s.group_key
  from public.contacts_projection_sources_1091 s cross join ready
  where ready.ok and coalesce(p_query,'')<>'' and s.workspace_id=p_workspace and s.location_id=p_location
    and (position(lower(p_query) in lower(coalesce(s.first_name,'')))>0
      or position(lower(p_query) in lower(coalesce(s.email,'')))>0)

), cards as materialized (
  select s.id as scope_id,f.* from loyalty_scope s
  cross join lateral public.contacts_loyalty_facts_b2(p_workspace,p_location,s.id) f
), card_programs as materialized (
  select ps.workspace_id,ps.scope_id,ps.program_id from public.loyalty_program_sites_1051 ps
  join loyalty_scope s on s.id=ps.scope_id
  where ps.workspace_id=p_workspace and ps.location_id=p_location and ps.selected and exists(select 1 from cards)
  for share of ps
), card_events as (
  select c.contact_id,c.card_created_at as happened_at,'loyalty_card' as kind from cards c
  union all
  select c.contact_id,t.created_at,'loyalty_stamp' from cards c join public.loyalty_stamps_1051 t
    on t.workspace_id=p_workspace and t.scope_id=c.scope_id and t.contact_id=c.contact_id
  join card_programs p on p.workspace_id=t.workspace_id and p.scope_id=t.scope_id and p.program_id=t.program_id
  union all
  select c.contact_id,greatest(r.awarded_at,d.used_at),
    case when d.used_at>=r.awarded_at then 'loyalty_redemption' else 'loyalty_reward' end
  from cards c join public.loyalty_rewards_1051 r
    on r.workspace_id=p_workspace and r.scope_id=c.scope_id and r.contact_id=c.contact_id
  join card_programs p on p.workspace_id=r.workspace_id and p.scope_id=r.scope_id and p.program_id=r.program_id
  left join public.loyalty_reward_redemptions_1062 d on d.workspace_id=r.workspace_id and d.scope_id=r.scope_id and d.reward_id=r.id
), card_activity as materialized (
  select contact_id,max(happened_at) as last_at,
    case max(happened_at)
      when max(happened_at) filter (where kind='loyalty_redemption') then 'loyalty_redemption'
      when max(happened_at) filter (where kind='loyalty_reward') then 'loyalty_reward'
      when max(happened_at) filter (where kind='loyalty_stamp') then 'loyalty_stamp'
      when max(happened_at) filter (where kind='loyalty_card') then 'loyalty_card'
    end as kind
  from card_events group by contact_id
), linked_cards as materialized (
  select f.group_key,array_agg(c.contact_id order by c.contact_id) as related_cards,max(a.last_at) as last_at,
    (array_agg(a.kind order by a.last_at desc nulls last,c.contact_id))[1] as kind
  from manual_expected f join cards c on c.contact_id=f.contact_id and c.scope_id=f.scope_id and not c.card_only
  join card_activity a on a.contact_id=c.contact_id
  group by f.group_key
), groups as (
  select g.group_key,g.first_name,g.email,g.first_source_at,g.source_count,g.participation_count,g.prize_count,
    g.representative_id,g.first_participation_at,g.last_participation_at,
    greatest(g.last_source_at,p.consent_at,l.last_at) as last_at,p.crm_created_at,
    coalesce(p.manual_count,0) as manual_count,
    case when p.opposed then 'opposed' when p.not_allowed then 'not_allowed' else 'unknown' end as marketing,
    l.related_cards,case when g.group_key like 'email:%' then substr(g.group_key,7) end as unique_email,
    case greatest(g.last_source_at,g.last_participation_at,p.consent_at,l.last_at)
      when l.last_at then l.kind
      when p.consent_at then 'consent'
      when g.last_participation_at then 'participation'
      when p.manual_at then 'manual'
    end as last_activity_kind
  from public.contacts_projection_groups_1091 g cross join ready
  left join manual_preferences p on p.group_key=g.group_key
  left join linked_cards l on l.group_key=g.group_key
  where ready.ok and g.workspace_id=p_workspace and g.location_id=p_location
    and (p_source='all' or (p_source='manual' and p.manual_count>0)
      or (p_source='game' and g.source_count>coalesce(p.manual_count,0))
      or (p_source='loyalty' and l.related_cards is not null))
    and (coalesce(p_query,'')='' or g.group_key in (select group_key from search_hits))
  union all
  -- The game segment can lose coverage while CRM and the verified card
  -- ledger remain readable. Build only the authorized CRM groups then.
  select f.group_key,(array_agg(f.display_name order by f.source_at desc,f.source_id desc)
      filter(where f.display_name is not null))[1],
    (array_agg(f.email order by f.source_at desc,f.source_id desc))[1],
    min(f.source_at),count(*),0,0,'crm:'||(array_agg(f.source_id order by f.source_at desc,f.source_id desc))[1],
    null::timestamptz,null::timestamptz,greatest(max(f.source_at),max(p.consent_at),max(l.last_at)),min(f.source_at),
    count(*),case when bool_or(p.opposed) then 'opposed' when bool_or(p.not_allowed) then 'not_allowed' else 'unknown' end,
    l.related_cards,case when f.group_key like 'email:%' then substr(f.group_key,7) end,
    case greatest(max(f.source_at),max(p.consent_at),max(l.last_at))
      when max(l.last_at) then l.kind
      when max(p.consent_at) then 'consent'
      when max(f.source_at) then 'manual'
    end
  from manual_expected f cross join ready
  join manual_preferences p on p.group_key=f.group_key
  left join linked_cards l on l.group_key=f.group_key
  where not ready.ok and (p_source in ('all','manual') or (p_source='loyalty' and l.related_cards is not null))
  group by f.group_key,l.related_cards,l.kind
  having coalesce(p_query,'')='' or bool_or(position(lower(p_query) in lower(coalesce(f.display_name,'')))>0
    or position(lower(p_query) in lower(coalesce(f.email,'')))>0)
  union all
  select 'loyalty:'||c.contact_id::text,null::text,c.email,c.created_at,1,0,0,
    'loyalty:'||c.contact_id::text,null::timestamptz,null::timestamptz,a.last_at,c.created_at,0,'unknown',
    array[c.contact_id],public.contacts_history_email_1091(c.email),a.kind
  from cards c join card_activity a on a.contact_id=c.contact_id where c.card_only and p_source in ('all','loyalty')
    and (coalesce(p_query,'')='' or position(lower(p_query) in lower(c.email))>0)
), filtered as materialized (
  select * from groups where p_marketing='all' or marketing=p_marketing
), indicators as (
  select count(*) as total,count(distinct unique_email) as unique_addresses,
    coalesce(sum(source_count),0) as source_count,coalesce(sum(participation_count),0) as participations
  from filtered
), page_rows as materialized (
  select *,row_number() over(order by
    case when p_sort='name' then lower(coalesce(first_name,email,'')) end,
    case when p_sort='first' then first_participation_at end asc nulls last,
    case when p_sort='participations' then participation_count end desc,
    case when p_sort='gains' then prize_count end desc,
    greatest(last_at,last_participation_at) desc, representative_id desc, group_key desc) as sort_rank
  from filtered order by sort_rank limit p_limit offset (p_page-1)*p_limit
), page_cards as (
  select r.group_key,jsonb_agg(public.contacts_loyalty_programs_b2(p_workspace,p_location,s.id,c.contact_id)
    order by c.contact_id) as programs
  from page_rows r cross join loyalty_scope s
  cross join lateral unnest(r.related_cards) c(contact_id)
  group by r.group_key
)
select jsonb_build_object('ready',(select ok from ready),'partialAvailable',exists(select 1 from loyalty_scope),
  'authorized',exists(select 1 from permitted),
  'crmIncomplete',not (select ok from ready),'historicalIncomplete',not (select ok from ready),
  'loyaltyAvailable',exists(select 1 from loyalty_scope),'loyaltyIncomplete',not exists(select 1 from loyalty_scope),
  'total',i.total,'uniqueAddresses',i.unique_addresses,'sources',i.source_count,'participations',i.participations,
  'historyTotal',0,'history','[]'::jsonb,
  'rows',coalesce((select jsonb_agg(jsonb_build_object(
    'id',r.representative_id,'email',r.email,'firstName',r.first_name,'sources',r.source_count,
    'sourceTypes',to_jsonb(array_remove(array[
      case when r.source_count>r.manual_count and not starts_with(r.group_key,'loyalty:') then 'game' end,
      case when r.manual_count>0 then 'manual' end,
      case when r.related_cards is not null then 'loyalty' end],null)),
    'loyaltyPrograms',c.programs,
    'marketing',r.marketing,'prizeSources',r.prize_count,'participations',r.participation_count,
    'firstParticipationAt',r.first_participation_at,'lastParticipationAt',r.last_participation_at,
    'firstSourceAt',r.first_source_at,'lastSourceAt',r.last_at,'lastActivityKind',r.last_activity_kind,
    'crmCreatedAt',r.crm_created_at) order by r.sort_rank)
    from page_rows r left join page_cards c on c.group_key=r.group_key),'[]'::jsonb))
from indicators i;
$$;
revoke all on function public.contacts_projection_b2_list_1091(text,text,text,text,integer,integer,text,text,text,uuid)
  from public,anon,authenticated,service_role;
grant execute on function public.contacts_projection_b2_list_1091(text,text,text,text,integer,integer,text,text,text,uuid) to service_role;

-- Scope-aware lookups find the handful of source rows for a single contact.
create index contacts_leads_address_b2 on public.leads(campaign_id,public.contacts_history_email_1091(email));
create index contacts_crm_address_b2 on public.crm_contact_points(workspace_id,scope_id,public.contacts_history_email_1091(value))
  where kind='email';

create function public.contacts_history_detail_b2(
  p_user text,p_workspace text,p_location text,p_page integer,p_limit integer,
  p_crm_verified boolean,p_anchor text,p_event text,p_loyalty_scope uuid
) returns jsonb language sql volatile security definer
set search_path=pg_catalog,public set jit=off as $$
with permitted as materialized (
  select m.id as membership_id, m.role
  from public.merchant_workspace_memberships m
  join public.merchants l on l.id = p_location and l.workspace_id = m.workspace_id and l.location_status = 'active'
  join public.merchant_membership_locations ml on ml.membership_id = m.id and ml.merchant_id = l.id
  where m.merchant_user_id = p_user and m.workspace_id = p_workspace and m.status = 'active'
    and m.role in ('owner', 'admin', 'manager', 'cashier', 'analyst')
    and p_page between 1 and 99999 and p_limit between 1 and 100 and length(p_anchor) between 1 and 200
    and p_event in ('all','loyalty','game','email','contact')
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
    where historical.scope_id=s.scope_id and not exists (
      select 1 from public.merchant_membership_locations ml
      where ml.membership_id=p.membership_id and ml.merchant_id=historical.location_id for share
    )
  )
), anchor_hint as materialized (
  select public.contacts_history_email_1091(l.email) as canonical
    from public.leads l join public.campaigns c on c.id=l.campaign_id and c.merchant_id=p_location
    cross join permitted
    where starts_with(p_anchor,'legacy:') and l.id=substring(p_anchor from 8)
      and not public.contacts_history_erasure_unverified_1091()
      and public.contacts_history_lead_visible_1091(p_workspace,l.id::text) is true
      and not exists(select 1 from public.archived_leads a where a.id=l.id)
  union all
  select public.contacts_history_email_1091(cp.value)
    from public.crm_contacts c join crm_allowed a on a.scope_id=c.scope_id
    left join public.crm_contact_points cp on cp.contact_id=c.id and cp.scope_id=c.scope_id and cp.workspace_id=c.workspace_id and cp.kind='email'
    where starts_with(p_anchor,'crm:') and c.workspace_id=p_workspace
      and c.id=case when split_part(p_anchor,':',2)~'^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
        then split_part(p_anchor,':',2)::uuid end
      and coalesce(cp.id::text,'none')=split_part(p_anchor,':',3)
      and c.source is distinct from 'loyalty' and not public.contacts_history_is_projection_1091(c.id)
      and (c.source is distinct from 'manual' or public.contacts_history_manual_visible_1091(c.workspace_id,c.scope_id,c.id))
), facts as materialized (
  select 'legacy:' || l.id as id, l.first_name, l.email, l.created_at, l.prize_id,
    'game'::text as source, public.contacts_history_email_1091(l.email) as canonical,
    l.id as legacy_id, l.campaign_id, c.title as campaign_title, l.contact_pending, l.status,
    coalesce(l.prize_label_snapshot, prize.label) as prize_label_snapshot, l.redeemed_at, l.marketing_consent, l.consent_timestamp,
    null::uuid as crm_contact_id, null::uuid as crm_point_id, null::uuid as crm_scope_id,
    'unknown'::text as marketing_state, l.created_at as activity_at
  from public.leads l
  join public.campaigns c on c.id = l.campaign_id and c.merchant_id = p_location
  left join public.prizes prize on prize.id=l.prize_id and prize.campaign_id=c.id
  cross join permitted
  where not public.contacts_history_erasure_unverified_1091()
    and public.contacts_history_lead_visible_1091(p_workspace,l.id::text) is true
    and not exists (select 1 from public.archived_leads a where a.id = l.id)
    and (l.id=case when starts_with(p_anchor,'legacy:') then substring(p_anchor from 8) end
      or public.contacts_history_email_1091(l.email)=(select h.canonical from anchor_hint h))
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
        and e.contact_point_id=cp.id),c.created_at))
  from public.crm_contacts c
  join crm_allowed s on s.scope_id=c.scope_id
  left join public.crm_contact_points cp on cp.workspace_id=c.workspace_id and cp.scope_id=c.scope_id
    and cp.contact_id=c.id and cp.kind='email'
  -- CRM origin alone does not establish a right to expose a loyalty source.
  -- Exclude it before grouping, search, counts, detail and export until a
  -- per-card link and authorization are available in the same snapshot.
  where c.workspace_id=p_workspace and c.source is distinct from 'loyalty'
    and (c.source is distinct from 'manual' or public.contacts_history_manual_visible_1091(c.workspace_id,c.scope_id,c.id))
    and not public.contacts_history_is_projection_1091(c.id)
    and ('crm:'||c.id::text||':'||coalesce(cp.id::text,'none')=p_anchor
      or public.contacts_history_email_1091(cp.value)=(select h.canonical from anchor_hint h))
), keyed as materialized (
  select *, (case when canonical is null then 'source:' || id else 'email:' || canonical end) collate "C" as grouping_key
  from facts
), anchor_group as materialized (
  -- The anchor is resolved only among already authorized, undeleted facts.
  select grouping_key from keyed where p_anchor is not null and id=p_anchor
), scoped_keyed as materialized (
  select * from keyed k
  where p_anchor is null or exists(select 1 from anchor_group a where a.grouping_key=k.grouping_key)
),
loyalty_scope as materialized (
  select a.scope_id from crm_allowed a where a.scope_id=p_loyalty_scope
    and public.contacts_loyalty_access_b2(p_user,p_workspace,p_location,a.scope_id)
), linked_cards as materialized (
  select f.* from loyalty_scope s join (
    select distinct crm_contact_id,crm_scope_id from scoped_keyed where source='manual'
  ) m on m.crm_scope_id=s.scope_id
  cross join lateral public.contacts_loyalty_facts_b2(p_workspace,p_location,s.scope_id,m.crm_contact_id) f
  where not f.card_only
), detail_projection as materialized (
  -- The primary key of the projection resolves this group only. Fresh
  -- authorized source rows must agree with it before using cached metrics.
  select g.* from anchor_group a join public.contacts_projection_groups_1091 g
    on g.workspace_id=p_workspace and g.location_id=p_location and g.group_key=a.grouping_key
  where not public.contacts_history_erasure_unverified_1091()
    and public.contacts_projection_readiness_1091(p_workspace,p_location) is true
    and public.contacts_projection_bootstrap_complete_1091(p_workspace,p_location) is true
    and coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false)
    and not exists(select 1 from public.contacts_projection_pending_1091)
    and not exists(select 1 from public.contacts_projection_crm_pending_1091)
    and g.source_count=(select count(*) from scoped_keyed)
    and g.source_count=(select count(*) from public.contacts_projection_sources_1091 s
      where s.workspace_id=p_workspace and s.location_id=p_location and s.group_key=g.group_key)
    and not exists(select 1 from scoped_keyed k where not exists(
      select 1 from public.contacts_projection_sources_1091 s
      where s.workspace_id=p_workspace and s.location_id=p_location and s.group_key=g.group_key
        and (case when s.source_kind='lead' then 'legacy:' else 'crm:' end)||s.source_id=k.id
        and s.source_at=k.created_at and s.email is not distinct from k.email and s.first_name is not distinct from k.first_name
    ))
), authorized_plays as materialized (
  select cp.campaign_id, cp.participation_id, cp.created_at
  from public.campaign_participations cp
  join public.campaigns c on c.id=cp.campaign_id and c.merchant_id=p_location
  cross join permitted
  where not exists(select 1 from detail_projection)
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
    min(created_at) as first_at, max(activity_at) as last_at,
    min(created_at) filter(where crm_contact_id is not null) as crm_created_at
  from scoped_keyed group by grouping_key
), filtered as materialized (
  select g.*,coalesce(dp.participation_count,p.participations,0) as participations,
    coalesce(dp.first_participation_at,p.first_participation) as first_participation,
    coalesce(dp.last_participation_at,p.last_participation) as last_participation,
    greatest(g.last_at,dp.last_participation_at,p.last_participation) as last_activity
  from grouped g left join participation_stats p on p.grouping_key=g.grouping_key
  left join detail_projection dp on dp.group_key=g.grouping_key
), page_rows as (select *,1 as sort_rank from filtered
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
  union all
  select 'reward-email-event:'||e.id::text,'email',null::text,null::text,e.created_at,
    k.campaign_title,null::boolean,case when e.event_type='email.delivered' then 'delivered' else 'failed' end,
    null::text,null::timestamptz,null::boolean,null::timestamptz,'email',
    null::text,null::text,null::text,null::text,null::timestamptz
  from scoped_keyed k join public.reward_email_deliveries d on d.lead_id=k.legacy_id and d.campaign_id=k.campaign_id
  join public.reward_email_events e on e.reward_email_delivery_id=d.id
  where e.created_at is not null and e.event_type in ('email.delivered','email.bounced','email.failed','email.suppressed')
  union all
  select 'withdrawal:'||k.id,'game',null::text,null::text,k.redeemed_at,k.campaign_title,null::boolean,'redeemed',
    k.prize_label_snapshot,k.redeemed_at,null::boolean,null::timestamptz,'game_redemption',
    null::text,null::text,null::text,null::text,null::timestamptz
  from scoped_keyed k where k.legacy_id is not null and k.status='redeemed' and k.redeemed_at is not null
  union all
  select a.id,'loyalty',null::text,null::text,a.at,null::text,null::boolean,null::text,
    a.reward,null::timestamptz,null::boolean,null::timestamptz,a.kind,
    null::text,null::text,null::text,null::text,null::timestamptz
  from linked_cards c cross join loyalty_scope s cross join lateral public.contacts_loyalty_activity_b2(
    p_workspace,p_location,s.scope_id,c.contact_id,c.card_created_at) a
), history_filtered as materialized (
  select * from history_items where p_event='all' or (p_event='loyalty' and source='loyalty')
    or (p_event='game' and kind in ('legacy','game_redemption'))
    or (p_event='email' and kind='email') or (p_event='contact' and kind in ('crm','consent'))
), history_rows as (
  select * from history_filtered order by created_at desc, id desc limit p_limit offset (p_page - 1) * p_limit
)
select jsonb_build_object(
  'authorized', exists(select 1 from permitted),
  'historicalIncomplete', exists(select 1 from permitted) and public.contacts_history_erasure_unverified_1091(),
  'crmIncomplete', exists(select 1 from permitted)
    and exists(select 1 from public.customer_scope_locations candidate where candidate.workspace_id=p_workspace
      and candidate.location_id=p_location and candidate.valid_from<=now() and (candidate.valid_until is null or candidate.valid_until>now()))
    and not exists(select 1 from crm_allowed),
  'loyaltyIncomplete',p_loyalty_scope is not null and not exists(select 1 from loyalty_scope),
  'loyaltyAvailable',exists(select 1 from loyalty_scope),
  'detailProjected',exists(select 1 from detail_projection),
  'manualAnchors',coalesce((select jsonb_agg(id order by id) from scoped_keyed where source='manual'),'[]'::jsonb),
  'total', (select count(*) from filtered),
  'uniqueAddresses', (select count(*) from filtered where grouping_key like 'email:%'),
  'sources', coalesce((select sum(source_count) from filtered), 0),
  'participations', coalesce((select sum(participations) from filtered), 0),
  'rows', coalesce((select jsonb_agg(jsonb_build_object(
    'id', representative_id, 'email', email, 'firstName', first_name,
    'sources',source_count,'sourceTypes',to_jsonb(sources)||case when exists(select 1 from linked_cards)
      then '["loyalty"]'::jsonb else '[]'::jsonb end,
    'loyaltyPrograms',(select jsonb_agg(public.contacts_loyalty_programs_b2(p_workspace,p_location,s.scope_id,c.contact_id)
      order by c.contact_id) from loyalty_scope s cross join linked_cards c),
    'marketing', marketing, 'prizeSources', prize_sources,
    'participations', participations, 'firstParticipationAt', first_participation,
    'lastParticipationAt', last_participation, 'firstSourceAt', first_at, 'lastSourceAt', last_at, 'crmCreatedAt', crm_created_at
  ) order by sort_rank) from page_rows), '[]'::jsonb),
  'historyTotal',(select count(*) from history_filtered),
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

revoke all on function public.contacts_history_detail_b2(text,text,text,integer,integer,boolean,text,text,uuid)
  from public,anon,authenticated,service_role;
grant execute on function public.contacts_history_detail_b2(text,text,text,integer,integer,boolean,text,text,uuid) to service_role;
commit;
