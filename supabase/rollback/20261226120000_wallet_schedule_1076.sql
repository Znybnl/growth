begin;
lock table public.wallet_reconcile_control_1076 in access exclusive mode;
do $$ begin
 if exists(select 1 from public.wallet_reconcile_control_1076 where cursor is not null) then
  raise exception 'Rollback refusé : une réconciliation est en cours';
 end if;
end $$;
drop function public.wallet_reconcile_tick_1076(integer);
drop function public.wallet_sync_stats_1076();
drop function public.wallet_sync_claim_provider_1076(integer,text);
drop table public.wallet_reconcile_control_1076;
commit;
