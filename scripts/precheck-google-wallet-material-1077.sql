select to_regclass('public.wallet_cards_1076') is not null as cards_present,
 to_regprocedure('public.wallet_issue_1076(text,uuid,text,uuid,text,text)') is not null as issue_present,
 to_regprocedure('public.wallet_replace_1076(text,uuid,text,uuid,text,text,text)') is not null as replace_present,
 to_regprocedure('public.wallet_read_1076(text,uuid,uuid,text,text,text)') is not null as read_present,
 to_regclass('public.google_wallet_material_1077') is null as material_absent;
