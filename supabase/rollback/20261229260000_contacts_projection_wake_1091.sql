begin;
do $$ begin
  if exists(select 1 from public.contacts_projection_bootstrap_1091) then
    raise exception 'Preserve projection checkpoints before rollback';
  end if;
end $$;
drop function public.contacts_projection_recover_1091(integer,integer);
drop function public.contacts_projection_tick_1091(text,integer,integer);
drop function public.contacts_projection_tick_manual_1091(text,integer,integer);
drop function public.contacts_projection_manual_needs_work_1091(text,text);
drop function public.contacts_projection_reconcile_1091(text,integer);
create or replace function public.contacts_projection_bootstrap_complete_1091(p_workspace text,p_location text)
returns boolean language sql stable set search_path=pg_catalog as $$ select false $$;
drop table public.contacts_projection_bootstrap_1091;
commit;
