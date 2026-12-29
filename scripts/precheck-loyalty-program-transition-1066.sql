select to_regprocedure('public.loyalty_config_access_1054(text,text,text,uuid)') is not null as config_present,
 to_regprocedure('public.loyalty_checkout_access_1062(text,text,text,uuid)') is not null as checkout_guard_present,
 to_regclass('public.loyalty_one_active_program_per_site_1051') is not null as unique_index_present,
 to_regprocedure('public.loyalty_program_transition_1066(text,text,text,uuid,uuid,boolean)') is null as transition_absent;
