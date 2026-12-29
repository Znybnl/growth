begin;
lock table public.wallet_cards_1076 in access exclusive mode;
do $$ begin
 if exists(select 1 from public.wallet_cards_1076 where replaces_id is not null) then
  raise exception 'Rollback refusé : des réémissions existent';
 end if;
end $$;
drop function public.wallet_replace_1076(text,uuid,text,uuid,text,text,text);
alter table public.wallet_cards_1076 drop constraint wallet_cards_replacement_fk_1076;
alter table public.wallet_cards_1076 drop column replaces_id;
alter table public.wallet_cards_1076 drop constraint wallet_cards_replacement_scope_1076;
commit;
