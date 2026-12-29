select to_regprocedure('public.wallet_checkout_scan_1076(uuid,text,text,uuid,text,text,integer)') is null as fonction_absente,
 to_regprocedure('public.wallet_checkout_begin_1076(uuid,text,text,uuid,uuid,text,text,integer)') is not null as contexte_present,
 to_regclass('public.wallet_cards_1076') is not null as cartes_presentes;
