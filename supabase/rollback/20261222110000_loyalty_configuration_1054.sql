begin;
-- Removing selection history after configuration has been used would lose
-- merchant intent. Resolve it with a separately approved data plan instead.
do $$ begin
  if exists (select 1 from public.loyalty_program_sites_1051 where not selected) then
    raise exception 'Rollback refusé : des sélections historiques existent';
  end if;
end $$;
drop function public.loyalty_save_1054(text,text,text,uuid,uuid,integer,text,text,text[]);
drop function public.loyalty_overview_1054(text,text,text,uuid);
drop function public.loyalty_config_access_1054(text,text,text,uuid);
alter table public.loyalty_program_sites_1051 drop column selected;
commit;
