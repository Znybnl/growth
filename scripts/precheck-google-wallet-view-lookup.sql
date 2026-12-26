select to_regprocedure('public.google_wallet_view_lookup(text,uuid,text,uuid)') is null as fonction_absente,
 to_regprocedure('public.wallet_read_1076(text,uuid,uuid,text,text,text)') is not null as lecture_commune_presente,
 to_regclass('public.wallet_cards_1076') is not null as registre_present;
