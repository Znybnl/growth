begin;
-- Disable Google issuance before removing this invariant.
lock table public.wallet_cards_1076 in access exclusive mode;
do $$ begin
 if exists(select 1 from public.wallet_cards_1076 where provider='google' and revoked_at is null) then
  raise exception 'Rollback refusé : cartes Google actives';
 end if;
end $$;
drop trigger google_wallet_material_required_1077 on public.google_wallet_material_1077;
drop trigger google_wallet_card_material_1077 on public.wallet_cards_1076;
drop function public.google_wallet_require_material_1077();
commit;
