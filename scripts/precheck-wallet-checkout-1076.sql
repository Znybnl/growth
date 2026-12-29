select to_regclass('public.wallet_checkout_contexts_1076') is null as table_absente,
 to_regprocedure('public.wallet_resolve_checkout_1076(uuid,text,text,uuid,uuid,text,text)') is not null as resolution_presente,
 to_regprocedure('public.loyalty_checkout_stamp_1062(text,text,text,uuid,uuid,uuid,uuid)') is not null as tampon_present,
 to_regprocedure('public.loyalty_checkout_redeem_1062(text,text,text,uuid,uuid,uuid,uuid,uuid)') is not null as validation_presente,
 to_regclass('public.loyalty_checkout_limits_1062') is not null as limites_presentes,
 to_regclass('public.wallet_sync_jobs_1076') is not null as synchronisation_presente,
 exists(select 1 from pg_trigger where tgname='wallet_sync_stamp_1076' and tgrelid=to_regclass('public.loyalty_stamps_1051') and not tgisinternal) as tampon_declencheur_present,
 exists(select 1 from pg_trigger where tgname='wallet_sync_redemption_1076' and tgrelid=to_regclass('public.loyalty_reward_redemptions_1062') and not tgisinternal) as validation_declencheur_present;
