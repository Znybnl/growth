select to_regclass('public.google_wallet_material_1077') is not null as material_present,
 not exists(select 1 from public.wallet_cards_1076 w where w.provider='google' and w.revoked_at is null and not exists(select 1 from public.google_wallet_material_1077 m where m.card_id=w.id)) as no_incomplete_google_cards,
 to_regprocedure('public.google_wallet_require_material_1077()') is null as guard_absent;
