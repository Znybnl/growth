select to_regprocedure('public.loyalty_pilot_site_allowed_1066(text,uuid,text,boolean)') is not null as pilot_guard_present,
 to_regprocedure('public.loyalty_save_1054(text,text,text,uuid,uuid,integer,text,text,text[])') is not null as configuration_present,
 to_regprocedure('public.loyalty_checkout_access_1062(text,text,text,uuid)') is not null as checkout_present,
 to_regprocedure('public.loyalty_statistics_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[])') is not null as statistics_present,
 to_regprocedure('public.loyalty_pilot_scope_allowed_1066(text,uuid)') is null as aggregate_guard_absent;
