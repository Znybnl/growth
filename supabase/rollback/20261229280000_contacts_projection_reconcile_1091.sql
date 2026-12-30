begin;
do $$ begin
  if coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false)
    or exists(select 1 from public.contacts_projection_pending_1091) then
    raise exception 'Stop capture and reconcile projection queue before rollback';
  end if;
end $$;
drop trigger contacts_projection_campaign_move_1091 on public.campaigns;
drop trigger contacts_projection_capture_transition_1091 on public.contacts_projection_capture_1091;
drop function public.contacts_projection_campaign_move_1091();
drop function public.contacts_projection_capture_transition_1091();
create or replace function public.contacts_projection_reconcile_1091(p_location text,p_limit integer)
returns integer language sql stable set search_path=pg_catalog as $$ select 0 $$;
commit;
