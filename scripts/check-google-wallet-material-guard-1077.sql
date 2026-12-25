select to_regprocedure('public.google_wallet_require_material_1077()') is not null as guard_present,
 exists(select 1 from pg_trigger where tgname='google_wallet_card_material_1077' and not tgisinternal and tgdeferrable and tginitdeferred) as cards_guard,
 exists(select 1 from pg_trigger where tgname='google_wallet_material_required_1077' and not tgisinternal and tgdeferrable and tginitdeferred) as material_guard,
 not exists(select 1 from public.wallet_cards_1076 w where w.provider='google' and w.revoked_at is null and not exists(select 1 from public.google_wallet_material_1077 m where m.card_id=w.id)) as no_incomplete_google_cards;
