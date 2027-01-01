begin;
set local lock_timeout = '5s';

lock table public.leads, public.archived_leads in access exclusive mode;
do $$
begin
  perform 1 from crm_source_recovery.checkpoint where singleton and not armed and suspended for update;
  if not found then raise exception 'Installation requires a suspended, disarmed source journal'; end if;
end $$;

-- Only an observed pre-game transition populates this column. The date
-- used by the game and by retention keeps its existing meaning.
alter table public.leads add column pre_game_collected_at timestamptz;
alter table public.archived_leads add column pre_game_collected_at timestamptz;
alter table public.archived_leads alter column status drop not null;

create function crm_source_recovery.source_tokens(p_id text, p_date timestamptz, p_collected_at timestamptz)
returns text[] language sql immutable set search_path = pg_catalog as $$
  select case when crm_source_recovery.source_key(p_id, p_date) is not null then
    case when p_collected_at is null or p_collected_at=p_date
      then array[crm_source_recovery.source_key(p_id,p_date)]
      else array[crm_source_recovery.source_key(p_id,p_date),crm_source_recovery.source_key(p_id,p_collected_at)]
    end
  end
$$;

create function crm_source_recovery.preserve_pregame_provenance()
returns trigger language plpgsql security definer set search_path = pg_catalog as $$
begin
  if tg_op='INSERT' then
    new.pre_game_collected_at := null;
    if tg_table_name='archived_leads' then
      select l.pre_game_collected_at into new.pre_game_collected_at from public.leads l
      where (l.id,l.campaign_id,l.created_at)=(new.id,new.campaign_id,new.original_created_at) for share;
    end if;
    return new;
  end if;
  if new.pre_game_collected_at is distinct from old.pre_game_collected_at then
    raise exception 'Source provenance is immutable';
  end if;
  if tg_table_name='archived_leads' then
    if (new.id,new.original_created_at) is distinct from (old.id,old.original_created_at) then
      raise exception 'Source provenance is immutable';
    end if;
    return new;
  end if;
  if (new.id,new.created_at) is not distinct from (old.id,old.created_at) then return new; end if;

  -- The only date transition is the pre-game finalizer consuming the same
  -- visit. The original source key survives and its tombstone still applies.
  perform 1 from crm_source_recovery.checkpoint where singleton for share;
  if new.id is distinct from old.id or new.campaign_id is distinct from old.campaign_id
    or new.contact_visit_id is distinct from old.contact_visit_id
    or old.contact_pending is distinct from true or new.contact_pending is distinct from false
    or old.pre_game_collected_at is not null or new.status is null or new.status not in ('lost','claimed')
    or new.created_at is distinct from timezone('utc', transaction_timestamp())::timestamptz
    or crm_source_recovery.source_erased(crm_source_recovery.source_key(old.id,old.created_at)) is distinct from false
    or not exists (
      select 1 from public.draw_sessions d where d.campaign_id=old.campaign_id and d.visit_id=old.contact_visit_id
        and d.status='pending' and d.prize_id is not distinct from new.prize_id
    )
  then raise exception 'Source provenance is immutable'; end if;
  new.pre_game_collected_at := old.created_at;
  return new;
end
$$;

drop trigger crm_guard_lead_provenance on public.leads;
drop trigger crm_guard_archive_provenance on public.archived_leads;
create trigger crm_guard_lead_provenance before insert or update of id,created_at,pre_game_collected_at on public.leads
  for each row execute function crm_source_recovery.preserve_pregame_provenance();
create trigger crm_guard_archive_provenance before insert or update of id,original_created_at,pre_game_collected_at on public.archived_leads
  for each row execute function crm_source_recovery.preserve_pregame_provenance();

revoke all on function crm_source_recovery.source_tokens(text,timestamptz,timestamptz),
  crm_source_recovery.preserve_pregame_provenance() from public, anon, authenticated, service_role;

-- The permanent delete and restore checks below require every version of
-- a source key in the same intent. A projection can contain either date.
create function crm_source_recovery.plan_personal_data_purge()
returns text[] language sql stable set search_path = pg_catalog as $$
  with cutoff as (select timezone('utc', now())::timestamptz as at),
  expired as (
    select l.id, l.created_at as source_at, l.pre_game_collected_at
    from public.leads l cross join cutoff
    where l.created_at < cutoff.at - interval '3 years'
      and l.created_at + interval '5 years' <= cutoff.at
    union all
    select a.id, a.original_created_at, a.pre_game_collected_at
    from public.archived_leads a cross join cutoff
    where a.purge_after <= cutoff.at
  )
  select array(select distinct token from expired
    cross join lateral unnest(crm_source_recovery.source_tokens(id,source_at,pre_game_collected_at)) token
    order by token)
$$;
revoke all on function crm_source_recovery.plan_personal_data_purge() from public, anon, authenticated, service_role;

create or replace function crm_source_recovery.confirm_restored_absence(p_operation uuid)
returns bigint language plpgsql set search_path = pg_catalog as $$
declare
  v_count bigint;
begin
  if not exists (
    select 1 from crm_source_recovery.operation o
    join crm_source_recovery.checkpoint c on c.singleton and c.suspended and c.receipt = o.id
    where o.id = p_operation and o.writer = pg_current_xact_id_if_assigned()
  ) then raise exception 'Source erasure replay is not staged'; end if;
  lock table public.leads, public.archived_leads in share row exclusive mode;
  with present as materialized (
    select unnest(crm_source_recovery.source_tokens(id, created_at, pre_game_collected_at)) as token from public.leads
    union all
    select unnest(crm_source_recovery.source_tokens(id, original_created_at, pre_game_collected_at)) from public.archived_leads
  )
  update crm_source_recovery.erasure e set observed = true
    where e.operation_id = p_operation and not e.observed
      and not exists (select 1 from present p where p.token = e.source_token);
  get diagnostics v_count = row_count;
  return v_count;
end
$$;

create or replace function crm_source_recovery.guard_source()
returns trigger language plpgsql security definer set search_path = pg_catalog as $$
declare
  v_tokens text[];
  v_observed integer;
begin
  -- FOR SHARE prevents an operation which started while disarmed from
  -- committing an uncaptured delete after the protection is armed.
  if not coalesce((select armed from crm_source_recovery.checkpoint where singleton for share), true) then
    if tg_op = 'DELETE' then return old; end if;
    if tg_op = 'UPDATE' then return new; end if;
    return null;
  end if;
  if tg_op = 'TRUNCATE' then raise exception 'Source truncation is blocked'; end if;

  if tg_table_name = 'leads' then
    v_tokens := crm_source_recovery.source_tokens(old.id, old.created_at, old.pre_game_collected_at);
    if old.created_at < transaction_timestamp() - interval '3 years' and exists (
      select 1 from public.archived_leads a
      join public.campaigns c on c.id = old.campaign_id and c.merchant_id = a.merchant_id
      where a.id = old.id
        and a.pre_game_collected_at is not distinct from old.pre_game_collected_at
        and (a.campaign_id, a.original_created_at, a.first_name, a.email, a.phone,
             a.marketing_consent, a.consent_timestamp, a.prize_id, a.status,
             a.action_confirmed, a.redemption_code, a.reward_available_at,
             a.reward_expires_at, a.redeemed_at, a.purchase_verified)
          is not distinct from
            (old.campaign_id, old.created_at, old.first_name, old.email, old.phone,
             old.marketing_consent, old.consent_timestamp, old.prize_id, old.status,
             old.action_confirmed, old.redemption_code, old.reward_available_at,
             old.reward_expires_at, old.redeemed_at, old.purchase_verified)
      for share of a
    ) then return old; end if;
  else
    v_tokens := crm_source_recovery.source_tokens(old.id, old.original_created_at, old.pre_game_collected_at);
  end if;

  update crm_source_recovery.erasure e set observed = true
    from crm_source_recovery.operation o
    join crm_source_recovery.checkpoint c on c.singleton and c.suspended and c.receipt = o.id
    where o.writer = pg_current_xact_id()
      and e.operation_id = o.id and e.source_token = any(v_tokens);
  get diagnostics v_observed = row_count;
  if v_tokens is null or v_observed <> cardinality(v_tokens) then raise exception 'Source erasure requires a staged intent'; end if;
  return old;
end
$$;

commit;
