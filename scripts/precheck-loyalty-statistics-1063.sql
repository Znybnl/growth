-- Vérification locale/manuel : tous les booléens doivent être vrais.
select to_regclass('public.loyalty_stamps_1051') is not null as registre_present,
 to_regclass('public.loyalty_stats_period_1063') is null as index_periode_absent,
 to_regclass('public.loyalty_stats_first_1063') is null as index_premier_absent,
 to_regprocedure('public.loyalty_statistics_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[])') is null as fonction_absente;
