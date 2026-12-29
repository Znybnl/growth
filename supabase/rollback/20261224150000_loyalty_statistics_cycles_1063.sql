begin;
set local search_path=pg_catalog,public;
drop function public.loyalty_statistics_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[]);
alter function public.loyalty_statistics_base_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[]) rename to loyalty_statistics_1063;
grant execute on function public.loyalty_statistics_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[]) to service_role;
drop index public.loyalty_stats_cycles_1063;
drop index public.loyalty_stats_cycles_completed_1063;
drop index public.loyalty_stats_rewards_1063;
commit;
