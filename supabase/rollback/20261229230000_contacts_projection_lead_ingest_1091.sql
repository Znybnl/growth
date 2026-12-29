begin;
do $$ begin
  if exists(select 1 from public.contacts_projection_sources_1091 where source_kind='lead') then
    raise exception 'Reconcile and preserve projected lead sources before rollback';
  end if;
end $$;
drop function public.contacts_projection_ingest_lead_1091();
drop function public.contacts_projection_seed_leads_1091(text,text,integer);
alter table public.contacts_projection_sources_1091 drop column source_parent_id;
commit;
