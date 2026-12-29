begin;
do $$
begin
  if to_regclass('public.crm_history_links_1038') is not null then
    raise exception 'Remove the inactive bridge first; journal events must be retained';
  end if;
end $$;
drop function if exists public.record_crm_erasure_idempotent_1038(text,uuid,text,text);
commit;
