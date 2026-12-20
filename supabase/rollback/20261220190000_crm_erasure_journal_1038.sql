begin;
do $$ begin
  if exists (select 1 from public.crm_erasure_journal) then
    raise exception 'Rollback refusé : journal d’effacement non vide';
  end if;
end $$;
drop function public.append_crm_erasure_1038(bigint,text,uuid,text,text);
drop table public.crm_erasure_journal;
drop table public.crm_erasure_journal_head;
commit;
