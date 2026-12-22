select to_regprocedure('public.loyalty_pilot_card_1066(uuid,text,boolean)') is not null as card_present,
 has_function_privilege('service_role','public.loyalty_pilot_card_1066(uuid,text,boolean)','execute') as service_allowed,
 not has_function_privilege('anon','public.loyalty_pilot_card_1066(uuid,text,boolean)','execute') as anon_denied,
 not has_function_privilege('authenticated','public.loyalty_pilot_card_1066(uuid,text,boolean)','execute') as authenticated_denied;
