-- Read only; every result must be true before migration 20261225121000.
select to_regclass('public.loyalty_pilot_authorizations_1066') is not null as registry_present,
 to_regclass('public.customer_scope_locations') is not null as scope_locations_present,
 to_regprocedure('public.loyalty_pilot_site_allowed_1066(text,uuid,text,boolean)') is null as guard_absent;
