begin;
do $$ begin
  if exists(select 1 from public.contacts_projection_bootstrap_1091) then
    raise exception 'Preserve projection checkpoints before rollback';
  end if;
end $$;
drop function public.contacts_projection_recover_1091(integer,integer);
drop function public.contacts_projection_tick_1091(text,integer,integer);
drop table public.contacts_projection_bootstrap_1091;
commit;
