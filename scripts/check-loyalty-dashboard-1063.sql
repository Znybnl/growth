select to_regprocedure('public.loyalty_dashboard_1063(text,text,text,uuid,date,date,uuid,text,text)') is not null as tableau_present,
 not has_function_privilege('anon','public.loyalty_dashboard_1063(text,text,text,uuid,date,date,uuid,text,text)','execute') as anon_refuse,
 not has_function_privilege('authenticated','public.loyalty_dashboard_1063(text,text,text,uuid,date,date,uuid,text,text)','execute') as authenticated_refuse,
 has_function_privilege('service_role','public.loyalty_dashboard_1063(text,text,text,uuid,date,date,uuid,text,text)','execute') as service_autorise;
