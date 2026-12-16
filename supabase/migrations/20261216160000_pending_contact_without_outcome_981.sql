begin;

-- A pre-game contact is not yet a game result. Keep the existing enum values for
-- real outcomes, while allowing NULL only as the no-outcome state.
alter table public.leads alter column status drop not null;
comment on column public.leads.status is
  'Game outcome status; NULL means a pre-game contact was captured before a result exists.';

create or replace function public.capture_pre_game_contact(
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
    p_marketing_consent, null, p_visit_id, true)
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

-- Backfill only contacts that never became a game result. Finalized outcomes,
-- including real losses, are deliberately excluded.
update public.leads
set status = null
where contact_pending = true and status = 'lost' and prize_id is null;

commit;
