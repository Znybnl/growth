select to_regclass('public.wallet_sync_jobs_1076') is not null as queue_present,
 to_regprocedure('public.wallet_sync_reconcile_1076(uuid,integer)') is not null as reconcile_present,
 to_regclass('public.wallet_reconcile_control_1076') is null as control_absent,
 to_regprocedure('public.wallet_reconcile_tick_1076(integer)') is null as tick_absent,
 to_regprocedure('public.wallet_sync_claim_provider_1076(integer,text)') is null as provider_claim_absent;
