begin;
drop function if exists public.loyalty_statistics_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[]);
drop index if exists public.loyalty_stats_period_1063;
drop index if exists public.loyalty_stats_first_1063;
commit;
