select to_regclass('public.wallet_cards_1076') is not null as cartes_presentes,
 to_regclass('public.loyalty_identity_contacts_1058') is not null as identites_presentes,
 to_regclass('public.customer_scopes') is not null as scopes_presents,
 to_regclass('public.loyalty_programs_1051') is not null as programmes_presents,
 to_regclass('public.loyalty_cycles_1051') is not null as cycles_presents,
 to_regclass('public.loyalty_stamps_1051') is not null as tampons_presents,
 to_regclass('public.loyalty_rewards_1051') is not null as recompenses_presentes,
 to_regclass('public.loyalty_reward_redemptions_1062') is not null as consommations_presentes,
 to_regprocedure('public.wallet_projection_1076(uuid)') is null as projection_absente;
