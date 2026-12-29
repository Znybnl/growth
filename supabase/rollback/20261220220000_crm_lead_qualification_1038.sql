begin;
lock table public.crm_lead_qualification in access exclusive mode;
do $$
begin
  if to_regclass('public.crm_history_links_1038') is not null
    or to_regprocedure('public.capture_crm_draw_provenance_1038()') is not null then
    raise exception 'Remove the inactive bridge and the provenance trigger first';
  end if;
end $$;
do $$ begin
  if exists (select 1 from public.crm_lead_qualification) then
    raise exception 'Qualification evidence must be retained';
  end if;
end $$;
drop table public.crm_lead_qualification;
commit;
