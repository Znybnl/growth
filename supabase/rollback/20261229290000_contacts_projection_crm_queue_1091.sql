begin;
do $$ begin
  if exists(select 1 from public.contacts_projection_capture_1091 where enabled)
    or exists(select 1 from public.contacts_projection_crm_pending_1091)
    or exists(select 1 from public.contacts_projection_sources_1091 where source_kind='crm') then
    raise exception 'Stop capture and reconcile CRM changes before rollback';
  end if;
end $$;
drop trigger contacts_projection_reset_manual_1091 on public.contacts_projection_capture_1091;
drop function public.contacts_projection_reset_manual_1091();
create or replace function public.contacts_projection_tick_manual_1091(text,integer,integer)
returns jsonb language sql volatile set search_path=pg_catalog as $$ select '{"seeded":0,"processed":0}'::jsonb $$;
create or replace function public.contacts_projection_manual_needs_work_1091(text,text)
returns boolean language sql stable set search_path=pg_catalog as $$ select false $$;
alter table public.contacts_projection_bootstrap_1091 drop column manual_complete, drop column manual_cursor;
drop trigger contacts_projection_capture_crm_1091 on public.crm_contact_points;
drop trigger contacts_projection_capture_crm_1091 on public.crm_contacts;
drop function public.contacts_projection_capture_crm_1091();
drop function public.contacts_projection_seed_manual_1091(text,text,integer);
drop function public.contacts_projection_ingest_manual_1091();
drop function public.contacts_projection_manual_ready_1091(text,text,text);
drop function public.contacts_projection_queue_crm_id_1091(uuid);
drop function public.contacts_projection_manual_facts_1091(text,uuid);
drop index public.contacts_projection_crm_parent_1091;
drop table public.contacts_projection_crm_pending_1091;
commit;
