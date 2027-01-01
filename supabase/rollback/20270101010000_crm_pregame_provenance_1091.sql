begin;
set local lock_timeout = '5s';

lock table public.leads, public.archived_leads in access exclusive mode;
lock table crm_source_recovery.checkpoint in share row exclusive mode;
do $$
begin
  if coalesce((select armed or not suspended from crm_source_recovery.checkpoint where singleton), true)
    or exists(select 1 from public.leads where pre_game_collected_at is not null)
    or exists(select 1 from public.archived_leads where pre_game_collected_at is not null or status is null)
  then raise exception 'Rollback refused: preserve pre-game provenance and archive facts'; end if;
end $$;

drop trigger crm_guard_lead_provenance on public.leads;
drop trigger crm_guard_archive_provenance on public.archived_leads;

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
    select crm_source_recovery.source_key(id, created_at) as token from public.leads
    union all
    select crm_source_recovery.source_key(id, original_created_at) from public.archived_leads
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
  v_token text;
begin
  -- FOR SHARE prevents an operation which started while disarmed from
  -- committing an uncaptured delete after the protection is armed.
  if not coalesce((select armed from crm_source_recovery.checkpoint where singleton for share), true) then
    if tg_op = 'DELETE' then return old; end if;
    if tg_op = 'UPDATE' then return new; end if;
    return null;
  end if;
  if tg_op = 'TRUNCATE' then raise exception 'Source truncation is blocked'; end if;
  if tg_op = 'UPDATE' then raise exception 'Source provenance is immutable'; end if;

  if tg_table_name = 'leads' then
    v_token := crm_source_recovery.source_key(old.id, old.created_at);
    if old.created_at < transaction_timestamp() - interval '3 years' and exists (
      select 1 from public.archived_leads a
      join public.campaigns c on c.id = old.campaign_id and c.merchant_id = a.merchant_id
      where a.id = old.id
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
    v_token := crm_source_recovery.source_key(old.id, old.original_created_at);
  end if;

  update crm_source_recovery.erasure e set observed = true
    from crm_source_recovery.operation o
    join crm_source_recovery.checkpoint c on c.singleton and c.suspended and c.receipt = o.id
    where o.writer = pg_current_xact_id()
      and e.operation_id = o.id and e.source_token = v_token;
  if not found then raise exception 'Source erasure requires a staged intent'; end if;
  return old;
end
$$;

create trigger crm_guard_lead_provenance before update of id, created_at on public.leads
  for each row when ((old.id, old.created_at) is distinct from (new.id, new.created_at))
  execute function crm_source_recovery.guard_source();
create trigger crm_guard_archive_provenance before update of id, original_created_at on public.archived_leads
  for each row when ((old.id, old.original_created_at) is distinct from (new.id, new.original_created_at))
  execute function crm_source_recovery.guard_source();
drop function crm_source_recovery.preserve_pregame_provenance();
drop function crm_source_recovery.plan_personal_data_purge();
drop function crm_source_recovery.source_tokens(text,timestamptz,timestamptz);
alter table public.leads drop column pre_game_collected_at;
alter table public.archived_leads drop column pre_game_collected_at, alter column status set not null;

commit;
