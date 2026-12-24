select to_regclass('public.wallet_sync_jobs_1076') is null as file_absente,
 to_regclass('public.wallet_cards_1076') is not null as cartes_presentes,
 to_regclass('public.loyalty_stamps_1051') is not null as tampons_presents,
 to_regclass('public.loyalty_rewards_1051') is not null as recompenses_presentes,
 to_regclass('public.loyalty_reward_redemptions_1062') is not null as validations_presentes,
 to_regclass('public.loyalty_identity_restrictions_1066') is not null as restrictions_presentes,
 to_regprocedure('public.wallet_projection_1076(uuid)') is not null as projection_presente,
 to_regprocedure('public.loyalty_identity_restricted_1066(text,uuid,uuid)') is not null as controle_restriction_present;
