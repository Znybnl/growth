select
 to_regclass('public.wallet_cards_1076') is not null as wallet_cards_present,
 to_regclass('public.apple_wallet_references_1076') is not null as references_present,
 to_regclass('public.wallet_sync_jobs_1076') is not null as sync_present,
 to_regprocedure('public.wallet_locked_projection_1076(text,uuid,uuid,text,text,uuid,boolean)') is not null as projection_present,
 to_regclass('public.apple_wallet_service_passes_1076') is null as service_table_absent,
 to_regclass('public.apple_wallet_registrations_1076') is null as registrations_absent,
 to_regclass('public.apple_wallet_update_clock_1076') is null as clock_absent;
