select to_regclass('public.loyalty_pilot_authorizations_1066') is not null as registry_present,
 to_regclass('public.loyalty_pilot_audit_1066') is null as audit_absent,
 to_regprocedure('public.loyalty_pilot_admin_set_1066(text,text,uuid,text,text)') is null as mutation_absent,
 to_regprocedure('public.loyalty_pilot_admin_list_1066()') is null as listing_absent;
