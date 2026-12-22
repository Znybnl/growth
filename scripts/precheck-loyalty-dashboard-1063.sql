select to_regprocedure('public.loyalty_statistics_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[])') is not null as statistiques_presentes,
 to_regprocedure('public.loyalty_dashboard_1063(text,text,text,uuid,date,date,uuid,text,text)') is null as tableau_absent;
