begin;
do $$ begin
  if exists (select 1 from public.crm_contacts where source is not null) then
    raise exception 'Rollback refusé : des sources de contacts sont enregistrées';
  end if;
end $$;
drop function public.list_crm_contacts_1044(text,text,text,uuid,text,text,text,integer,integer,boolean,uuid);
drop function public.create_crm_contact_1044(text,text,text,uuid,text);
alter table public.crm_contacts drop column source;
commit;
