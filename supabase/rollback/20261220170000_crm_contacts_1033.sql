begin;
do $$
begin
  if exists (select 1 from public.crm_contacts) or exists (select 1 from public.crm_contact_points) then
    raise exception 'Rollback refusé : données CRM présentes ; sauvegarde et plan dédié requis';
  end if;
end $$;
drop table public.crm_contact_points;
drop table public.crm_contacts;
commit;
