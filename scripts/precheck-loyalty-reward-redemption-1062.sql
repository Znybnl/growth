-- Lecture seule, chaque résultat doit être vrai.
select to_regclass('public.loyalty_reward_redemptions_1062') is null as table_absente,
 to_regclass('public.loyalty_rewards_scope_id_1062') is null as index_absent,
 to_regprocedure('public.loyalty_checkout_redeem_1062(text,text,text,uuid,uuid,uuid,uuid,uuid)') is null as fonction_absente,
 to_regprocedure('public.loyalty_checkout_access_1062(text,text,text,uuid)') is not null as autorisation_presente,
 to_regclass('public.loyalty_rewards_1051') is not null as registre_present;
