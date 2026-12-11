begin;

alter table public.leads add column contact_visit_id uuid,
  add column contact_pending boolean not null default false;
alter table public.draw_sessions add column visit_id uuid;
create unique index leads_contact_visit_981 on public.leads(campaign_id, contact_visit_id)
  where contact_visit_id is not null;

alter table public.campaign_events drop constraint if exists campaign_events_event_type_check;
alter table public.campaign_events add constraint campaign_events_event_type_check check (
  event_type in (
    'scan', 'form_started', 'form_validated', 'lead_created', 'review_clicked', 'review_confirmed',
    'social_clicked', 'game_played', 'game_lost', 'prize_won', 'prize_redeemed',
    'prize_expired', 'prize_reset'
  )
);

create function public.capture_pre_game_contact(
  p_campaign_id text, p_visit_id uuid, p_lead_id text, p_first_name text,
  p_email text, p_marketing_consent boolean
) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  -- Same campaign lock as draw finalization. A retry leaves the original
  -- record and its consent evidence untouched.
  if p_visit_id is null or p_marketing_consent is distinct from true then
    raise exception 'Formulaire incomplet';
  end if;
  perform 1 from public.campaigns c where c.id = p_campaign_id and c.is_active and coalesce(
    (c.campaign_local_settings->>'emailCaptureEnabled')::boolean,
    c.goal_type = 'lead_capture' or exists (
      select 1 from public.campaign_actions a where a.campaign_id = c.id and a.kind = 'crm'
    )
  ) for update;
  if not found then raise exception 'Collecte avant jeu indisponible'; end if;

  insert into public.leads(id, campaign_id, first_name, email, marketing_consent,
    status, contact_visit_id, contact_pending)
  values(p_lead_id, p_campaign_id, trim(p_first_name), lower(trim(p_email)),
    p_marketing_consent, 'lost', p_visit_id, true)
  on conflict (campaign_id, contact_visit_id) where contact_visit_id is not null do nothing;

  if found then
    insert into public.campaign_events(id, campaign_id, lead_id, event_type, metadata)
    values('evt-' || md5(random()::text || clock_timestamp()::text), p_campaign_id,
      p_lead_id, 'form_validated', jsonb_build_object('visitId', p_visit_id));
  elsif not exists (
    select 1 from public.leads l where l.campaign_id = p_campaign_id and l.contact_visit_id = p_visit_id
      and l.contact_pending and l.email = lower(trim(p_email))
      and l.first_name = trim(p_first_name) and l.marketing_consent = p_marketing_consent
  ) then
    raise exception 'Un formulaire différent a déjà été enregistré pour cette visite';
  end if;
end;
$$;
revoke all on function public.capture_pre_game_contact(text, uuid, text, text, text, boolean) from public, anon, authenticated;
grant execute on function public.capture_pre_game_contact(text, uuid, text, text, text, boolean) to service_role;

create function public.record_marketing_click_with_visit(
  p_campaign_id text, p_event_id text, p_event_type text, p_action_id text,
  p_session_id text, p_visit_id uuid
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_event jsonb;
begin
  v_event := public.record_marketing_click(p_campaign_id, p_event_id, p_event_type, p_action_id, p_session_id);
  update public.campaign_events e set metadata = e.metadata || jsonb_build_object('visitId', p_visit_id)
    where e.id = v_event->>'id' and e.campaign_id = p_campaign_id
      and (e.metadata->>'visitId' is null or e.metadata->>'visitId' = p_visit_id::text)
    returning to_jsonb(e) into v_event;
  if not found then raise exception 'Événement incompatible'; end if;
  return v_event;
end;
$$;
revoke all on function public.record_marketing_click_with_visit(text, text, text, text, text, uuid) from public, anon, authenticated;
grant execute on function public.record_marketing_click_with_visit(text, text, text, text, text, uuid) to service_role;

create function public.create_draw_session_with_visit(
  p_campaign_id text, p_session_id text, p_click_event_id text, p_proposed_action_id text, p_visit_id uuid
) returns table(session_id text, campaign_id text, prize_id text, status text, created_at timestamptz, expires_at timestamptz)
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if exists (
    select 1 from public.campaigns c where c.id = p_campaign_id and coalesce(
      (c.campaign_local_settings->>'emailCaptureEnabled')::boolean,
      c.goal_type = 'lead_capture' or exists (
        select 1 from public.campaign_actions a where a.campaign_id = c.id and a.kind = 'crm'
      )
    )
  ) and not exists (
    select 1 from public.leads l where l.campaign_id = p_campaign_id
      and l.contact_visit_id = p_visit_id and l.contact_pending
  ) then raise exception 'Validez vos coordonnées avant de jouer'; end if;
  return query select * from public.create_draw_session_with_marketing(
    p_campaign_id, p_session_id, p_click_event_id, p_proposed_action_id);
  update public.draw_sessions s set visit_id = p_visit_id
    where s.id = p_session_id and s.campaign_id = p_campaign_id;
  -- A wheel records participation at preparation, before the visit is set.
  update public.campaign_events e set metadata = e.metadata || jsonb_build_object('visitId', p_visit_id)
    where e.campaign_id = p_campaign_id and e.event_type = 'game_played'
      and e.metadata->>'sessionId' = p_session_id;
end;
$$;
revoke all on function public.create_draw_session_with_visit(text, text, text, text, uuid) from public, anon, authenticated;
grant execute on function public.create_draw_session_with_visit(text, text, text, text, uuid) to service_role;

create function public.snapshot_event_visit_981()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare v_visit uuid;
begin
  if new.event_type in ('game_played', 'lead_created', 'prize_won') then
    select s.visit_id into v_visit from public.draw_sessions s
      where s.id = new.metadata->>'sessionId' and s.campaign_id = new.campaign_id;
    if v_visit is not null then new.metadata := new.metadata || jsonb_build_object('visitId', v_visit); end if;
  end if;
  return new;
end;
$$;
revoke all on function public.snapshot_event_visit_981() from public, anon, authenticated;
create trigger campaign_events_visit_981 before insert on public.campaign_events
  for each row execute function public.snapshot_event_visit_981();

-- Promotion of a collected contact must take the same snapshots and enqueue the
-- same gain notifications as creating a contact at the end of the game.
create trigger leads_snapshot_prize_981 before update of prize_id on public.leads
  for each row when (old.contact_pending and not new.contact_pending)
  execute function public.snapshot_lead_prize();
create trigger queue_merchant_gain_notification_981 after update of prize_id on public.leads
  for each row when (old.contact_pending and not new.contact_pending)
  execute function public.queue_merchant_gain_notification();

create or replace view public.campaign_participations with (security_invoker = true) as
with lead_sessions as not materialized (
  select campaign_id, lead_id, min(metadata ->> 'sessionId') as session_id
  from public.campaign_events
  where event_type in ('lead_created', 'game_played') and lead_id is not null
    and nullif(metadata ->> 'sessionId', '') is not null
  group by campaign_id, lead_id
), evidence as (
  select e.campaign_id,
    case when nullif(e.metadata ->> 'sessionId', '') is not null
      then 'session:' || (e.metadata ->> 'sessionId')
      when ls.session_id is not null then 'session:' || ls.session_id
      when e.lead_id is not null then 'lead:' || e.lead_id
      else 'event:' || e.id end as participation_id,
    e.created_at
  from public.campaign_events e
  left join lead_sessions ls on ls.campaign_id = e.campaign_id and ls.lead_id = e.lead_id
  where e.event_type = 'game_played'
  union all
  select l.campaign_id,
    case when ls.session_id is not null then 'session:' || ls.session_id
      else 'lead:' || l.id end, l.created_at
  from public.leads l
  left join lead_sessions ls on ls.campaign_id = l.campaign_id and ls.lead_id = l.id
  where not l.contact_pending
)
select campaign_id, participation_id, min(created_at) as created_at
from evidence group by campaign_id, participation_id;
revoke all on public.campaign_participations from public, anon, authenticated;
grant select on public.campaign_participations to service_role;

create or replace function public.record_draw_session_participation(p_campaign_id text, p_session_id text)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_session public.draw_sessions%rowtype;
begin
  select * into v_session from public.draw_sessions
    where id = p_session_id and campaign_id = p_campaign_id for update;
  if not found then return false; end if;
  -- Preserve the legacy fallback when no visit was recorded. New visits still
  -- need an actual first-touch event, even if finalization arrived first.
  if v_session.visit_id is null and v_session.status = 'completed' and exists(select 1 from public.leads
    where id = v_session.lead_id and campaign_id = p_campaign_id) then return true; end if;
  if exists(select 1 from public.campaign_events where campaign_id = p_campaign_id
      and event_type = 'game_played' and metadata ->> 'sessionId' = p_session_id) then
    return true;
  end if;
  if v_session.status not in ('pending', 'completed') or v_session.expires_at <= now() or not exists(
    select 1 from public.campaigns where id = p_campaign_id and is_active and game_type = 'scratch'
  ) then return false; end if;
  insert into public.campaign_events(id, campaign_id, event_type, metadata, created_at)
  values ('evt-' || md5(random()::text || clock_timestamp()::text), p_campaign_id, 'game_played',
    jsonb_build_object('sessionId', p_session_id, 'trigger', 'first_touch'), now());
  return true;
end;
$$;
create or replace function public.finalize_draw_session_and_create_lead(
  p_session_id text,
  p_lead_id text,
  p_first_name text,
  p_email text,
  p_marketing_consent boolean
)
returns table (
  lead_id text, campaign_id text, first_name text, email text, marketing_consent boolean,
  consent_timestamp timestamptz, prize_id text, status text, created_at timestamptz,
  action_confirmed boolean, redemption_code text, reward_available_at timestamptz,
  reward_expires_at timestamptz, action_index integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_session public.draw_sessions%rowtype;
  v_campaign public.campaigns%rowtype;
  v_contact public.leads%rowtype;
  v_now timestamptz := timezone('utc', now());
  v_email text := lower(trim(p_email));
  v_status text := 'lost';
  v_redemption_code text := null;
  v_available_at timestamptz := null;
  v_expires_at timestamptz := null;
  v_previous_participations integer := 0;
  v_interval_days integer := 1;
begin
  select * into v_session from public.draw_sessions where id = p_session_id for update;
  if not found then raise exception 'Session de jeu introuvable'; end if;
  if v_session.status <> 'pending' then raise exception 'Session de jeu deja utilisee ou expiree'; end if;

  if v_session.expires_at <= v_now then
    if v_session.prize_id is not null then
      update public.prizes set remaining_quantity = case when remaining_quantity is null then null else remaining_quantity + 1 end where id = v_session.prize_id;
    end if;
    update public.draw_sessions set status = 'expired' where id = v_session.id;
    raise exception 'Session de jeu expiree';
  end if;

  select * into v_campaign from public.campaigns where id = v_session.campaign_id and is_active = true for update;
  if not found then
    if v_session.prize_id is not null then
      update public.prizes set remaining_quantity = case when remaining_quantity is null then null else remaining_quantity + 1 end where id = v_session.prize_id;
    end if;
    update public.draw_sessions set status = 'expired' where id = v_session.id;
    raise exception 'Cette animation est momentanement indisponible';
  end if;

  if v_session.visit_id is not null then
    select l.* into v_contact from public.leads l
      where l.campaign_id = v_session.campaign_id
        and l.contact_visit_id = v_session.visit_id and l.contact_pending
      for update;
    if found then
      if v_contact.email is distinct from v_email then
        raise exception 'Coordonnées incompatibles avec cette session';
      end if;
      p_lead_id := v_contact.id;
      p_first_name := v_contact.first_name;
      p_marketing_consent := v_contact.marketing_consent;
    elsif exists (select 1 from public.leads l where l.campaign_id = v_session.campaign_id
        and l.contact_visit_id = v_session.visit_id) then
      raise exception 'Cette visite a déjà été utilisée';
    end if;
  end if;

  v_interval_days := case
    when coalesce(v_campaign.campaign_local_settings ->> 'participationIntervalDays', '') ~ '^[0-9]+$'
      then greatest(1, least(365, (v_campaign.campaign_local_settings ->> 'participationIntervalDays')::integer))
    else 1
  end;

  if exists (
    select 1
      from public.leads as leads
     where leads.campaign_id = v_session.campaign_id
       and not leads.contact_pending and lower(leads.email) = v_email
       and leads.created_at > v_now - make_interval(days => v_interval_days)
  ) then
    if v_session.prize_id is not null then
      update public.prizes
         set remaining_quantity = case when remaining_quantity is null then null else remaining_quantity + 1 end
       where id = v_session.prize_id;
    end if;
    update public.draw_sessions set status = 'expired' where id = v_session.id;
    raise exception 'Vous avez deja participe a cette animation. Vous pourrez rejouer dans % jour(s).', v_interval_days;
  end if;

  select count(*) into v_previous_participations
    from public.leads as leads
   where leads.campaign_id = v_session.campaign_id and not leads.contact_pending and lower(leads.email) = v_email;

  if v_session.prize_id is not null then
    v_available_at := v_now + make_interval(hours => v_campaign.available_after_hours);
    v_expires_at := v_available_at + make_interval(days => greatest(coalesce(v_campaign.availability_duration_days, 0), 1));
    v_status := 'claimed';
    loop
      v_redemption_code := concat('OK-', upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8)));
      exit when not exists (select 1 from public.leads as leads where leads.redemption_code = v_redemption_code);
    end loop;
  end if;

  if v_contact.id is not null then
    update public.leads l set
      contact_pending = false, prize_id = v_session.prize_id, status = v_status,
      created_at = v_now, redemption_code = v_redemption_code,
      reward_available_at = v_available_at, reward_expires_at = v_expires_at
    where l.id = p_lead_id;
  else
    insert into public.leads (
      id, campaign_id, first_name, email, phone, marketing_consent, consent_timestamp,
      prize_id, status, created_at, action_confirmed, redemption_code, reward_available_at, reward_expires_at
    ) values (
      p_lead_id, v_session.campaign_id, trim(p_first_name), v_email, null,
      coalesce(p_marketing_consent, false), v_now, v_session.prize_id, v_status, v_now,
      false, v_redemption_code, v_available_at, v_expires_at
    );
  end if;
  update public.draw_sessions set status = 'completed', completed_at = v_now, lead_id = p_lead_id where id = v_session.id;
  insert into public.campaign_events (id, campaign_id, lead_id, event_type, metadata, created_at)
  values (concat('evt-', substr(md5(random()::text || clock_timestamp()::text), 1, 8)), v_session.campaign_id,
    p_lead_id, 'lead_created', jsonb_build_object('sessionId', p_session_id), v_now);
  if v_session.prize_id is not null then
    insert into public.campaign_events (id, campaign_id, lead_id, event_type, metadata, created_at)
    values (concat('evt-', substr(md5(random()::text || clock_timestamp()::text), 1, 8)), v_session.campaign_id,
      p_lead_id, 'prize_won', jsonb_build_object('prizeId', v_session.prize_id, 'sessionId', p_session_id), v_now);
  end if;
  return query select p_lead_id, v_session.campaign_id, trim(p_first_name), v_email,
    coalesce(p_marketing_consent, false), case when v_contact.id is not null then v_contact.consent_timestamp else v_now end,
    v_session.prize_id, v_status, v_now,
    false, v_redemption_code, v_available_at, v_expires_at, v_previous_participations;
end;
$$;

-- Click receipts remain distinct so repeated clicks still work in the player
-- flow. The merchant counters count one Google click per visit and action.
create view public.campaign_counted_marketing_clicks with (security_invoker = true) as
select distinct e.campaign_id, nullif(e.metadata->>'actionId', '') as action_id,
  case when e.event_type = 'review_clicked' and nullif(e.metadata->>'visitId', '') is not null
    then 'visit:' || (e.metadata->>'visitId') else 'event:' || e.id end as click_id
from public.campaign_events e
where e.event_type in ('review_clicked', 'social_clicked');
revoke all on public.campaign_counted_marketing_clicks from public, anon, authenticated;
grant select on public.campaign_counted_marketing_clicks to service_role;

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
 from public.campaign_events e join target t on t.id=e.campaign_id
 where e.event_type='scan' group by e.campaign_id),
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

commit;
