select to_regprocedure('public.loyalty_statistics_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[])') is not null as fonction_presente,
 to_regprocedure('public.loyalty_statistics_base_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[])') is not null as fonction_interne_presente,
 to_regclass('public.loyalty_stats_cycles_1063') is not null as index_cycles_present,
 to_regclass('public.loyalty_stats_cycles_completed_1063') is not null as index_cycles_termines_present,
 to_regclass('public.loyalty_stats_rewards_1063') is not null as index_recompenses_present,
 not has_function_privilege('anon','public.loyalty_statistics_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[])','execute') as anon_refuse,
 not has_function_privilege('authenticated','public.loyalty_statistics_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[])','execute') as authenticated_refuse,
 has_function_privilege('service_role','public.loyalty_statistics_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[])','execute') as service_autorise,
 not has_function_privilege('service_role','public.loyalty_statistics_base_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[])','execute') as fonction_interne_privee;
