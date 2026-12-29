begin;
do $$
begin
  if to_regclass('public.crm_history_links_1038') is not null then
    raise exception 'Remove the inactive bridge before reverting provenance capture';
  end if;
end $$;
drop trigger if exists crm_draw_provenance_1038 on public.draw_sessions;
drop function if exists public.capture_crm_draw_provenance_1038();
commit;
