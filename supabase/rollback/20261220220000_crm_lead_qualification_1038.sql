begin;
do $$ begin
  if exists (select 1 from public.crm_lead_qualification) then
    raise exception 'Qualification evidence must be retained';
  end if;
end $$;
drop table public.crm_lead_qualification;
commit;
