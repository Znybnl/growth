begin;
drop trigger if exists pre_game_cooldown_1026 on public.leads;
drop trigger if exists contact_created_event_1026 on public.campaign_events;
drop trigger if exists attach_existing_lead_event_1026 on public.campaign_events;
drop function if exists public.check_pre_game_cooldown_1026();
drop function if exists public.contact_created_event_1026();
drop function if exists public.attach_existing_lead_event_1026();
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
      and e.event_type in ('review_clicked','social_clicked') and e.created_at>now()-interval '30 minutes';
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
