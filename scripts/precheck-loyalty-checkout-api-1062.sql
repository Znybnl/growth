-- Read-only preflight; every result must be true. Never replay existing migrations.
select to_regclass('public.loyalty_presentations_1062') is null as presentation_absente,
 to_regprocedure('public.loyalty_present_1062(text,uuid,text)') is null as emission_absente,
 to_regclass('public.loyalty_checkout_limits_1062') is null as limites_absentes,
 to_regprocedure('public.loyalty_checkout_context_1062(uuid,text,text,text)') is null as contexte_absent,
 to_regprocedure('public.loyalty_checkout_api_1062(uuid,text,text,text,text,uuid,uuid)') is null as api_absente,
 to_regclass('public.merchant_team_auth_links') is not null as liaison_equipe_presente,
 to_regprocedure('public.loyalty_checkout_redeem_1062(text,text,text,uuid,uuid,uuid,uuid,uuid)') is not null as mutations_presentes;
