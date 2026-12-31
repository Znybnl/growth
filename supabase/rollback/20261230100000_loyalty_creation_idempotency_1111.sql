begin;
set local search_path=pg_catalog,public;
do $$ begin
 if exists(select 1 from public.loyalty_creation_requests_1111) then raise exception 'Des demandes de création existent : préserver les reprises et préparer une correction'; end if;
end $$;
drop function public.loyalty_create_once_1111(text,text,text,uuid,uuid,integer,text,text,text[]);
drop table public.loyalty_creation_requests_1111;
commit;
