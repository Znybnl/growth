-- Read only; every result must be true after migration 20261225121000.
select to_regprocedure('public.loyalty_pilot_site_allowed_1066(text,uuid,text,boolean)') is not null as guard_present,
 coalesce(has_function_privilege('service_role',to_regprocedure('public.loyalty_pilot_site_allowed_1066(text,uuid,text,boolean)'),'execute'),false) as server_allowed,
 not coalesce(has_function_privilege('anon',to_regprocedure('public.loyalty_pilot_site_allowed_1066(text,uuid,text,boolean)'),'execute'),true) as anon_denied,
 not coalesce(has_function_privilege('authenticated',to_regprocedure('public.loyalty_pilot_site_allowed_1066(text,uuid,text,boolean)'),'execute'),true) as authenticated_denied;
