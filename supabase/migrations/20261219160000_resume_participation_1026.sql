begin;
-- Capture and finalization already serialize on the campaign row. Reject a known
-- participating email before collecting another contact or starting a draw.
create function public.check_pre_game_cooldown_1026() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare days integer;
begin
  if new.contact_pending then
    select case when coalesce(c.campaign_local_settings->>'participationIntervalDays','') ~ '^[0-9]+$'
      then greatest(1, least(365,(c.campaign_local_settings->>'participationIntervalDays')::integer)) else 1 end
      into days from public.campaigns c where c.id = new.campaign_id;
    if exists(select 1 from public.leads l where l.campaign_id=new.campaign_id and not l.contact_pending
      and lower(l.email)=lower(new.email) and l.created_at > now()-make_interval(days=>days)) then
      raise exception 'OKADO_PARTICIPATION_COOLDOWN';
    end if;
  end if;
  return new;
end $$;
revoke all on function public.check_pre_game_cooldown_1026() from public, anon, authenticated;
create trigger pre_game_cooldown_1026 before insert on public.leads for each row execute function public.check_pre_game_cooldown_1026();

-- Keep one creation event at capture and attach its later session on finalization.
create function public.contact_created_event_1026() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.event_type='form_validated' and new.lead_id is not null then
    insert into public.campaign_events(id,campaign_id,lead_id,event_type,metadata,created_at)
      values ('evt-'||md5(random()::text||clock_timestamp()::text),new.campaign_id,new.lead_id,'lead_created',new.metadata,new.created_at);
  end if;
  return new;
end $$;
create trigger contact_created_event_1026 after insert on public.campaign_events for each row execute function public.contact_created_event_1026();
create function public.attach_existing_lead_event_1026() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.event_type='lead_created' and new.metadata ? 'sessionId' then
    update public.campaign_events e set metadata=e.metadata||new.metadata
      where e.campaign_id=new.campaign_id and e.lead_id=new.lead_id and e.event_type='lead_created';
    if found then return null; end if;
  end if;
  return new;
end $$;
create trigger attach_existing_lead_event_1026 before insert on public.campaign_events for each row execute function public.attach_existing_lead_event_1026();
revoke all on function public.contact_created_event_1026() from public, anon, authenticated;
revoke all on function public.attach_existing_lead_event_1026() from public, anon, authenticated;

-- A signed visit is valid for six hours; the server issues a short-lived click
-- capability only after finding its recorded Google click for the same action.
create or replace function public.create_draw_session_with_marketing(
  p_campaign_id text, p_session_id text, p_click_event_id text default null, p_proposed_action_id text default null
) returns table(session_id text,campaign_id text,prize_id text,status text,created_at timestamptz,expires_at timestamptz)
language plpgsql security definer set search_path=public as $$
declare v_click public.campaign_events%rowtype; v_context jsonb; v_action public.campaign_actions%rowtype;
begin
  if p_proposed_action_id is not null then
    select * into v_action from public.campaign_actions a where a.id=p_proposed_action_id and a.campaign_id=p_campaign_id;
    if not found then raise exception 'Action indisponible'; end if;
  end if;
  v_context:=jsonb_build_object('marketingActionClicked',false);
  if p_click_event_id is not null then
    select * into v_click from public.campaign_events e where e.id=p_click_event_id and e.campaign_id=p_campaign_id
      and e.event_type in ('review_clicked','social_clicked') and e.created_at>now()-interval '6 hours';
    if not found or v_click.metadata->>'actionId' is distinct from p_proposed_action_id
      or v_click.metadata->>'actionKind' is distinct from v_action.kind then raise exception 'Clic indisponible ou expiré'; end if;
    v_context:=jsonb_build_object('marketingActionClicked',true,'marketingActionKind',v_action.kind,
      'marketingActionId',v_action.id,'marketingClickEventId',v_click.id,'marketingClickedAt',v_click.created_at);
  end if;
  if v_action.kind='google' and not (v_context->>'marketingActionClicked')::boolean
    and exists(select 1 from public.campaigns c where c.id=p_campaign_id
      and coalesce((c.campaign_local_settings->>'googleClickRequired')::boolean,false)) then
    raise exception 'Cliquez sur Écrire un avis avant de jouer';
  end if;
  -- Preserve the existing draw/stock transaction and its result unchanged.
  return query select * from public.create_draw_session(p_campaign_id,p_session_id);
  update public.draw_sessions ds set marketing_click_context=v_context where ds.id=p_session_id and ds.campaign_id=p_campaign_id;
  -- Wheel participation is recorded inside create_draw_session, before this snapshot exists.
  update public.campaign_events e set metadata=e.metadata||v_context where e.campaign_id=p_campaign_id
    and e.event_type='game_played' and e.metadata->>'sessionId'=p_session_id;
end; $$;

commit;
