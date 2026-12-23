begin;
lock table public.wallet_checkout_contexts_1076 in access exclusive mode;
do $$ begin
 if exists(select 1 from public.wallet_checkout_contexts_1076) then raise exception 'Rollback refusé : des contextes Wallet existent'; end if;
end $$;
drop function public.wallet_checkout_apply_1076(uuid,text,text,text,text,uuid,uuid);
drop function public.wallet_checkout_begin_1076(uuid,text,text,uuid,uuid,text,text,integer);
drop function public.wallet_checkout_begin_verified_1076(uuid,text,text,uuid,uuid,text,text,text,integer);
drop table public.wallet_checkout_contexts_1076;
alter table public.wallet_cards_1076 drop constraint wallet_checkout_card_scope_1076;
commit;
