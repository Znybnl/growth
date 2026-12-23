begin;
lock table public.google_wallet_material_1077 in access exclusive mode;
do $$ begin if exists(select 1 from public.google_wallet_material_1077) then raise exception 'Rollback refusé : matériel Wallet existant'; end if; end $$;
drop function public.google_wallet_material_read_1077(text,uuid,text,uuid,text);
drop function public.google_wallet_replace_1077(text,uuid,text,uuid,text,text,text,text,text);
drop function public.google_wallet_issue_1077(text,uuid,text,uuid,text,text,text,text);
drop table public.google_wallet_material_1077;
alter table public.wallet_cards_1076 drop constraint wallet_google_material_scope_1077;
commit;
