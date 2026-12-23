select to_regclass('public.loyalty_checkout_limits_1062') is not null as limits_present,
 to_regprocedure('public.wallet_resolve_checkout_1076(uuid,text,text,uuid,uuid,text,text)') is not null as resolver_present,
 exists(select 1 from pg_roles where rolname='okado_google_validator_1077') as validator_present,
 to_regprocedure('public.google_checkout_attempt_1077(uuid)') is null as attempt_absent,
 to_regprocedure('public.wallet_checkout_provider_1077(uuid,text,text,text)') is null as provider_absent;
