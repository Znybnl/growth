select to_regclass('public.wallet_cards_1076') is not null as cartes_presentes,
 to_regprocedure('public.wallet_issue_1076(text,uuid,text,uuid,text,text)') is not null as emission_presente,
 to_regprocedure('public.wallet_resolve_checkout_1076(uuid,text,text,uuid,uuid,text,text)') is not null as resolution_presente,
 to_regprocedure('public.wallet_replace_1076(text,uuid,text,uuid,text,text,text)') is null as fonction_absente,
 not exists(select 1 from pg_attribute where attrelid=to_regclass('public.wallet_cards_1076') and attname='replaces_id' and not attisdropped) as colonne_absente;
