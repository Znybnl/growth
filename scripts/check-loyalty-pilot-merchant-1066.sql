select to_regprocedure('public.loyalty_pilot_scope_allowed_1066(text,uuid)') is not null as aggregate_guard_present,
 not has_function_privilege('service_role','public.loyalty_pilot_scope_allowed_1066(text,uuid)','execute') as aggregate_guard_private,
 not has_function_privilege('service_role','public.loyalty_statistics_a2_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[])','execute') as statistics_internal_private,
 not has_function_privilege('service_role','public.loyalty_dashboard_b_1063(text,text,text,uuid,date,date,uuid,text,text)','execute') as dashboard_internal_private,
 not has_function_privilege('service_role','public.loyalty_stamp_1051(text,uuid,uuid,uuid,text,text)','execute') as ledger_internal_private,
 not has_function_privilege('service_role','public.loyalty_checkout_stamp_1062(text,text,text,uuid,uuid,uuid,uuid)','execute') as stamp_internal_private,
 not has_function_privilege('service_role','public.loyalty_checkout_redeem_1062(text,text,text,uuid,uuid,uuid,uuid,uuid)','execute') as redemption_internal_private,
 not has_table_privilege('service_role','public.loyalty_programs_1051','insert,update,delete') as program_direct_writes_denied,
 not has_table_privilege('service_role','public.loyalty_program_sites_1051','insert,update,delete') as site_direct_writes_denied;
