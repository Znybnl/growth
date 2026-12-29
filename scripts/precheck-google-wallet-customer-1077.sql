select to_regprocedure('public.google_wallet_customer_material_1077(text,uuid,text,uuid,text,text,text,text)') is null as fonction_absente,
 to_regprocedure('public.google_wallet_issue_1077(text,uuid,text,uuid,text,text,text,text)') is not null as emission_presente,
 to_regclass('public.apple_wallet_issue_limits_1076') is not null as limites_presentes;
