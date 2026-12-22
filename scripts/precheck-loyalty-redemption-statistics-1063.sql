select to_regclass('public.loyalty_reward_redemptions_1062') is not null as registre_utilisations_present,
 (select count(*)=5 from information_schema.columns where table_schema='public' and table_name='loyalty_reward_redemptions_1062' and column_name in ('reward_id','workspace_id','scope_id','location_id','used_at')) as colonnes_requises_presentes,
 exists(select 1 from pg_constraint where conrelid=to_regclass('public.loyalty_reward_redemptions_1062') and contype='p' and pg_get_constraintdef(oid)='PRIMARY KEY (reward_id)') as une_validation_par_recompense,
 case when to_regclass('public.loyalty_reward_redemptions_1062') is null then false else has_table_privilege(current_user,to_regclass('public.loyalty_reward_redemptions_1062'),'select') end as operateur_peut_lire_registre,
 to_regprocedure('public.loyalty_statistics_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[])') is not null as statistiques_presentes,
 to_regprocedure('public.loyalty_dashboard_1063(text,text,text,uuid,date,date,uuid,text,text)') is not null as tableau_present,
 to_regprocedure('public.loyalty_statistics_a2_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[])') is null as fonction_interne_stat_absente,
 to_regprocedure('public.loyalty_dashboard_b_1063(text,text,text,uuid,date,date,uuid,text,text)') is null as fonction_interne_tableau_absente,
 to_regclass('public.loyalty_stats_redemptions_1063') is null as index_absent;
