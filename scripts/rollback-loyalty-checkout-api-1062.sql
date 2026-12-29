-- Run only with routes and flags disabled. Do not discard live credentials or counters.
begin;
lock table public.loyalty_presentations_1062, public.loyalty_checkout_limits_1062 in access exclusive mode;
do $$ begin
 if exists(select 1 from public.loyalty_presentations_1062) or exists(select 1 from public.loyalty_checkout_limits_1062) then
  raise exception 'Rollback refused: presentation credentials or counters exist';
 end if;
end $$;
drop function public.loyalty_checkout_api_1062(uuid,text,text,text,text,uuid,uuid);
drop function public.loyalty_checkout_context_1062(uuid,text,text,text);
drop function public.loyalty_present_1062(text,uuid,text);
drop table public.loyalty_checkout_limits_1062;
drop table public.loyalty_presentations_1062;
grant execute on function public.loyalty_checkout_stamp_1062(text,text,text,uuid,uuid,uuid,uuid) to service_role;
grant execute on function public.loyalty_checkout_redeem_1062(text,text,text,uuid,uuid,uuid,uuid,uuid) to service_role;
commit;
