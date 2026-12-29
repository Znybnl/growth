select to_regprocedure('public.loyalty_pilot_scope_allowed_1066(text,uuid)') is not null as aggregate_guard_present,
 to_regprocedure('public.issue_loyalty_challenge(uuid,uuid,text,text)') is not null as issue_present,
 to_regprocedure('public.consume_loyalty_challenge(uuid,uuid,text,text)') is not null as consume_present,
 to_regprocedure('public.loyalty_pilot_public_scope_1066(uuid,boolean)') is null as public_guard_absent;
