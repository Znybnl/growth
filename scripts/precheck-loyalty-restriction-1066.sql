select to_regclass('public.loyalty_identities') is not null as identities_present,
 to_regclass('public.loyalty_identity_restrictions_1066') is null as restriction_absent,
 to_regprocedure('public.loyalty_pilot_card_1066(uuid,text,boolean)') is not null as card_present,
 to_regprocedure('public.loyalty_present_1062(text,uuid,text)') is not null as presentation_present,
 to_regprocedure('public.loyalty_checkout_context_1062(uuid,text,text,text)') is not null as checkout_guard_present;
