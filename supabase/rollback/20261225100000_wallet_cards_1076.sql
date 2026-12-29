begin;
lock table public.wallet_cards_1076 in access exclusive mode;
do $$ begin
 if exists (select 1 from public.wallet_cards_1076) then
  raise exception 'Rollback refusé : des cartes Wallet existent';
 end if;
end $$;
drop table public.wallet_cards_1076;
commit;
