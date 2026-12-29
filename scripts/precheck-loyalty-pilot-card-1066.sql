select to_regprocedure('public.loyalty_pilot_public_scope_1066(uuid,boolean)') is not null as public_guard_present,
 to_regprocedure('public.loyalty_pilot_card_1066(uuid,text,boolean)') is null as card_guard_absent;
