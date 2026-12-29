begin;
lock table public.wallet_cards_1076,public.apple_wallet_references_1076,public.apple_wallet_issue_limits_1076 in access exclusive mode;
do $$ begin
 if exists(select 1 from public.apple_wallet_references_1076) or exists(select 1 from public.apple_wallet_issue_limits_1076) then raise exception 'Rollback refusé : des données Apple existent'; end if;
end $$;
drop function public.apple_wallet_material_1076(text,uuid,text,uuid,text,text,text);
drop function public.apple_wallet_reissue_1076(text,uuid,text,uuid,text,text,text,text);
drop function public.apple_wallet_programs_1076(uuid,text);
drop table public.apple_wallet_references_1076;
drop table public.apple_wallet_issue_limits_1076;
commit;
