begin;
set local lock_timeout = '5s';

-- A choice follows the same retention and erasure as its originating fact.
alter table public.leads add column game_email_choice jsonb;
alter table public.archived_leads add column game_email_choice jsonb;

create function crm_source_recovery.record_game_email_choice(p_lead text, p_notice_version text, p_source text)
returns void language plpgsql set search_path = pg_catalog as $$
begin
  if p_notice_version is distinct from 'okado-game-email-2027-01'
    or p_source not in ('pre_game_form','draw_form') then
    raise exception 'Unsupported game marketing notice';
  end if;
  update public.leads l
  set game_email_choice=jsonb_build_object(
    'lead_id',l.id,'email',l.email,'campaign_id',l.campaign_id,'location_id',c.merchant_id,
    'workspace_id',m.workspace_id,'occurred_at',statement_timestamp(),
    'purpose','marketing','channel','email','action','opt_in','notice_version',p_notice_version,
    'text','J''accepte de recevoir des actualités et offres de la part de cet établissement (facultatif).',
    'source',p_source)
  from public.campaigns c join public.merchants m on m.id=c.merchant_id
  where l.id=p_lead and c.id=l.campaign_id and l.marketing_consent is true and l.game_email_choice is null;
end
$$;

create function public.capture_pre_game_choice_1091(
  p_campaign_id text, p_visit_id uuid, p_lead_id text, p_first_name text,
  p_email text, p_marketing_consent boolean, p_notice_version text)
returns void language plpgsql security definer set search_path=pg_catalog as $$
declare existing boolean;
begin
  perform 1 from public.campaigns where id=p_campaign_id for update;
  select exists(select 1 from public.leads where id=p_lead_id) into existing;
  perform public.capture_pre_game_contact(p_campaign_id,p_visit_id,p_lead_id,p_first_name,p_email,p_marketing_consent);
  if p_marketing_consent is true and not existing then
    perform crm_source_recovery.record_game_email_choice(p_lead_id,p_notice_version,'pre_game_form');
  end if;
end
$$;

create function public.finalize_draw_choice_1091(
  p_session_id text, p_lead_id text, p_first_name text, p_email text,
  p_marketing_consent boolean, p_notice_version text)
returns table (
  lead_id text, campaign_id text, first_name text, email text, marketing_consent boolean,
  consent_timestamp timestamptz, prize_id text, status text, created_at timestamptz,
  action_confirmed boolean, redemption_code text, reward_available_at timestamptz,
  reward_expires_at timestamptz, action_index integer
)
language plpgsql security definer set search_path=pg_catalog as $$
declare finished record;
begin
  select * into strict finished from public.finalize_draw_session_and_create_lead(
    p_session_id,p_lead_id,p_first_name,p_email,p_marketing_consent);
  -- A pre-game choice belongs to the initial submission, including a refusal.
  if p_marketing_consent is true and finished.lead_id=p_lead_id then
    perform crm_source_recovery.record_game_email_choice(p_lead_id,p_notice_version,'draw_form');
  end if;
  return query select finished.lead_id,finished.campaign_id,finished.first_name,finished.email,
    finished.marketing_consent,finished.consent_timestamp,finished.prize_id,finished.status,finished.created_at,
    finished.action_confirmed,finished.redemption_code,finished.reward_available_at,finished.reward_expires_at,finished.action_index;
end
$$;

create function crm_source_recovery.copy_game_email_choice()
returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin
  select l.game_email_choice into new.game_email_choice from public.leads l
  where (l.id,l.campaign_id,l.created_at)=(new.id,new.campaign_id,new.original_created_at) for share;
  return new;
end
$$;
create trigger crm_archive_game_email_choice_1091 before insert on public.archived_leads
  for each row execute function crm_source_recovery.copy_game_email_choice();

create function crm_source_recovery.protect_game_email_choice()
returns trigger language plpgsql set search_path=pg_catalog as $$
begin
  if tg_op='INSERT' then
    new.game_email_choice := null;
    return new;
  end if;
  if new.game_email_choice is distinct from old.game_email_choice then
    if old.game_email_choice is not null or tg_table_name='archived_leads' or current_user in ('anon','authenticated','service_role') then
      raise exception 'The recorded game email choice is immutable';
    end if;
  end if;
  return new;
end
$$;
create trigger crm_protect_game_email_choice_1091 before insert or update of game_email_choice on public.leads
  for each row execute function crm_source_recovery.protect_game_email_choice();
create trigger crm_protect_game_email_choice_1091 before update of game_email_choice on public.archived_leads
  for each row execute function crm_source_recovery.protect_game_email_choice();

-- Private operator registry. A future merchant reader must still verify the
-- recovery lease and the merchant's exact authorization before disclosure.
create view crm_source_recovery.game_email_choices_1091 with (security_invoker=true) as
  select l.id as source_id, l.game_email_choice as evidence,
    false as address_possession_verified, false as marketing_eligible
  from public.leads l join public.campaigns c on c.id=l.campaign_id
  join public.merchants m on m.id=c.merchant_id
  where l.game_email_choice->>'location_id'=m.id and l.game_email_choice->>'workspace_id'=m.workspace_id
    and not exists(select 1 from public.archived_leads a where a.id=l.id)
    and crm_source_recovery.source_tokens(l.id,l.created_at,l.pre_game_collected_at) is not null
    and not exists(select 1 from unnest(crm_source_recovery.source_tokens(l.id,l.created_at,l.pre_game_collected_at)) token
      where crm_source_recovery.source_erased(token) is distinct from false);

revoke all on crm_source_recovery.game_email_choices_1091 from public, anon, authenticated, service_role;
create view crm_source_recovery.marketing_email_register_1091 with (security_invoker=true) as
  select 'game_choice'::text as kind, g.source_id as reference, g.evidence
  from crm_source_recovery.game_email_choices_1091 g
  union all
  select 'crm_consent', e.id::text, to_jsonb(e) - 'event_sequence'
  from public.crm_consent_events e where e.purpose='marketing_email';
revoke all on crm_source_recovery.marketing_email_register_1091 from public,anon,authenticated,service_role;
revoke all on function crm_source_recovery.record_game_email_choice(text,text,text),
  crm_source_recovery.copy_game_email_choice(), crm_source_recovery.protect_game_email_choice(),
  public.capture_pre_game_choice_1091(text,uuid,text,text,text,boolean,text),
  public.finalize_draw_choice_1091(text,text,text,text,boolean,text) from public, anon, authenticated, service_role;
grant execute on function public.capture_pre_game_choice_1091(text,uuid,text,text,text,boolean,text),
  public.finalize_draw_choice_1091(text,text,text,text,boolean,text) to service_role;

commit;
