begin;

-- Keep source events unchanged. Count one Google click per visit and action.
-- Earlier click events reused metadata.sessionId within one page visit.
create or replace view public.campaign_counted_marketing_clicks with (security_invoker = true) as
select distinct e.campaign_id, nullif(e.metadata->>'actionId', '') as action_id,
  case when nullif(e.metadata->>'visitId', '') is not null
    then 'visit:' || (e.metadata->>'visitId')
    when e.event_type = 'review_clicked' and nullif(e.metadata->>'sessionId', '') is not null
    then 'legacy-session:' || (e.metadata->>'sessionId')
    else 'event:' || e.id end as click_id
from public.campaign_events e
where e.event_type in ('review_clicked', 'social_clicked');
revoke all on public.campaign_counted_marketing_clicks from public, anon, authenticated;
grant select on public.campaign_counted_marketing_clicks to service_role;

-- New scan events carry visitId. Historical scan rows already passed the old
-- six-hour campaign cookie, so their event rows remain one count each.
create view public.campaign_counted_scans with (security_invoker = true) as
select e.campaign_id, e.scan_id, min(e.created_at) as created_at
from (
  select e.campaign_id,
    case when nullif(e.metadata->>'visitId', '') is not null
      then 'visit:' || (e.metadata->>'visitId') else 'event:' || e.id end as scan_id,
    e.created_at
  from public.campaign_events e where e.event_type = 'scan'
) e
group by e.campaign_id, e.scan_id;
revoke all on public.campaign_counted_scans from public, anon, authenticated;
grant select on public.campaign_counted_scans to service_role;

create or replace function public.get_campaign_metric_counts(p_campaign_ids text[])
returns table(campaign_id text, scans_count bigint, leads_count bigint, actions_count bigint,
 games_count bigint, wins_count bigint, redeemed_count bigint, estimated_spend numeric,
 opt_ins bigint, pending_count bigint, undated_redemptions bigint)
language sql security definer set search_path=public as $$
with target as (select id from public.campaigns where id=any(p_campaign_ids)),
ls as (select l.campaign_id,count(*) leads,
 count(*) filter(where l.prize_id is not null) wins,
 count(*) filter(where l.status='redeemed') redeemed,
 coalesce(sum(coalesce(p.estimated_unit_cost,0)) filter(where l.prize_id is not null),0) spend,
 count(*) filter(where l.marketing_consent) optins,
 count(*) filter(where l.prize_id is not null and l.status='claimed'
   and (l.reward_expires_at is null or l.reward_expires_at>=now())) pending
 from public.leads l join target t on t.id=l.campaign_id left join public.prizes p on p.id=l.prize_id group by l.campaign_id),
es as (select e.campaign_id,count(*) scans
 from public.campaign_counted_scans e join target t on t.id=e.campaign_id group by e.campaign_id),
cs as (select e.campaign_id,count(*) actions
 from public.campaign_counted_marketing_clicks e join target t on t.id=e.campaign_id group by e.campaign_id),
gs as (select cp.campaign_id,count(*) games from public.campaign_participations cp join target t on t.id=cp.campaign_id group by cp.campaign_id),
rs as (select r.campaign_id,count(*) filter(where r.redeemed_at is null) undated
 from public.campaign_effective_redemptions r join target t on t.id=r.campaign_id group by r.campaign_id)
select t.id,coalesce(es.scans,0),coalesce(ls.leads,0),coalesce(cs.actions,0),coalesce(gs.games,0),
 coalesce(ls.wins,0),coalesce(ls.redeemed,0),coalesce(ls.spend,0),coalesce(ls.optins,0),
 coalesce(ls.pending,0),coalesce(rs.undated,0)
from target t left join ls on ls.campaign_id=t.id left join es on es.campaign_id=t.id
 left join cs on cs.campaign_id=t.id left join gs on gs.campaign_id=t.id left join rs on rs.campaign_id=t.id;
$$;

create or replace function public.get_campaign_data_summary(p_campaign_id text)
returns table (
  scans_count bigint,
  leads_count bigint,
  actions_count bigint,
  games_count bigint,
  wins_count bigint,
  redeemed_count bigint,
  estimated_spend numeric,
  daily_stats jsonb,
  action_volumes jsonb
)
language sql
security definer
set search_path = public
as $$
  with
    metrics as (select * from public.get_campaign_metric_counts(array[p_campaign_id])),
    daily_participations as (
      select (l.created_at at time zone 'UTC')::date as day, count(*) as value
      from public.campaign_participations l
      where l.campaign_id = p_campaign_id
        and l.created_at >= ((now() at time zone 'UTC')::date - 6)::timestamp at time zone 'UTC'
      group by 1
    ),
    daily_redeemed as (
      select (r.redeemed_at at time zone 'UTC')::date as day,count(*) as value from public.campaign_effective_redemptions r
      where r.campaign_id=p_campaign_id
       and r.redeemed_at>=((now() at time zone 'UTC')::date-6)::timestamp at time zone 'UTC'
       and r.redeemed_at<((now() at time zone 'UTC')::date+1)::timestamp at time zone 'UTC'
      group by 1
    ),
    daily as (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'label', to_char(days.day, 'YYYY-MM-DD'),
            'participations', coalesce(dp.value, 0),
            'redeemed', coalesce(dr.value, 0)
          ) order by days.day
        ),
        '[]'::jsonb
      ) as value
      from generate_series(
        timezone('utc', now())::date - 6,
        timezone('utc', now())::date,
        interval '1 day'
      ) as days(day)
      left join daily_participations dp on dp.day = days.day::date
      left join daily_redeemed dr on dr.day = days.day::date
    ),
    action_volume_json as (
      select coalesce(jsonb_agg(jsonb_build_object('actionId',q.action_id,'actionIndex',coalesce(a.position,-1),'value',q.n)
       order by coalesce(a.position,-1),q.action_id),'[]'::jsonb) value
      from (select e.action_id,count(*) n
       from public.campaign_counted_marketing_clicks e where e.campaign_id=p_campaign_id
       group by 1) q
      left join public.campaign_actions a on a.id=q.action_id and a.campaign_id=p_campaign_id
    )
  select
    coalesce(ms.scans_count, 0),
    coalesce(ms.leads_count, 0),
    coalesce(ms.actions_count, 0),
    coalesce(ms.games_count, 0),
    coalesce(ms.wins_count, 0),
    coalesce(ms.redeemed_count, 0),
    coalesce(ms.estimated_spend, 0),
    daily.value,
    action_volume_json.value
  from metrics ms
  cross join daily
  cross join action_volume_json;
$$;

create or replace function public.get_merchant_participation_activity(p_merchant_id text)
returns table(label text, scans bigint, participations bigint)
language sql security definer set search_path = public as $$

  with days as (select generate_series((now() at time zone 'UTC')::date - 29,
    (now() at time zone 'UTC')::date, interval '1 day') as day),
  plays as (select (p.created_at at time zone 'UTC')::date as day, count(*) as value
    from public.campaign_participations p join public.campaigns c on c.id = p.campaign_id
    where c.merchant_id = p_merchant_id and p.created_at >=
      ((now() at time zone 'UTC')::date - 29)::timestamp at time zone 'UTC' group by 1),
  scans as (select (e.created_at at time zone 'UTC')::date as day, count(*) as value
    from public.campaign_counted_scans e join public.campaigns c on c.id = e.campaign_id
    where c.merchant_id = p_merchant_id and e.created_at >=
      ((now() at time zone 'UTC')::date - 29)::timestamp at time zone 'UTC' group by 1)
  select to_char(days.day, 'YYYY-MM-DD'), coalesce(scans.value,0), coalesce(plays.value,0)
    from days left join plays on plays.day = days.day::date
    left join scans on scans.day = days.day::date order by days.day;
$$;
revoke all on function public.get_merchant_participation_activity(text) from public, anon, authenticated;
grant execute on function public.get_merchant_participation_activity(text) to service_role;

commit;
