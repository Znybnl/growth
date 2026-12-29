-- Vérification locale/manuel : tous les booléens doivent être vrais.
select to_regclass('public.loyalty_stats_period_1063') is not null as index_periode_present,
 to_regclass('public.loyalty_stats_first_1063') is not null as index_premier_present,
 to_regprocedure('public.loyalty_statistics_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[])') is not null as fonction_presente,
 not has_function_privilege('anon','public.loyalty_statistics_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[])','execute') as anon_refuse,
 not has_function_privilege('authenticated','public.loyalty_statistics_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[])','execute') as authenticated_refuse,
 has_function_privilege('service_role','public.loyalty_statistics_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[])','execute') as service_autorise;
