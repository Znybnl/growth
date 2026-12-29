select to_regclass('public.apple_wallet_registrations_1076') is not null as registrations_present,
 to_regclass('public.wallet_sync_jobs_1076') is not null as queue_present,
 to_regprocedure('public.apple_wallet_push_targets_1076(uuid,bigint)') is null as targets_absent,
 to_regprocedure('public.apple_wallet_push_remove_1076(uuid,text,text,text)') is null as removal_absent;
