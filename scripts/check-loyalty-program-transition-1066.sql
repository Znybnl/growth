select to_regprocedure('public.loyalty_program_transition_1066(text,text,text,uuid,uuid,boolean)') is not null as transition_present,
 has_function_privilege('service_role','public.loyalty_program_transition_1066(text,text,text,uuid,uuid,boolean)','execute') as service_allowed,
 not has_function_privilege('anon','public.loyalty_program_transition_1066(text,text,text,uuid,uuid,boolean)','execute') as anon_denied,
 not has_function_privilege('authenticated','public.loyalty_program_transition_1066(text,text,text,uuid,uuid,boolean)','execute') as authenticated_denied,
 not has_table_privilege('service_role','public.loyalty_programs_1051','insert,update,delete') as direct_program_write_denied,
 not has_table_privilege('service_role','public.loyalty_program_sites_1051','insert,update,delete') as direct_site_write_denied;
