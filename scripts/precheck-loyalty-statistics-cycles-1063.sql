select to_regprocedure('public.loyalty_statistics_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[])') is not null as fonction_initiale_presente,
 to_regprocedure('public.loyalty_statistics_base_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[])') is null as fonction_interne_absente,
 to_regclass('public.loyalty_stats_cycles_1063') is null as index_cycles_absent,
 to_regclass('public.loyalty_stats_cycles_completed_1063') is null as index_cycles_termines_absent,
 to_regclass('public.loyalty_stats_rewards_1063') is null as index_recompenses_absent;
