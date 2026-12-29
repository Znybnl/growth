begin;
do $$ begin
 if current_setting('okado.pilot_rollback_confirmed',true) is distinct from 'flags_off_and_drained' then
  raise exception 'Rollback refused: confirm flags off and requests drained';
 end if;
end $$;
drop function public.loyalty_present_1062(text,uuid,text);
alter function public.loyalty_present_base_1066(text,uuid,text) rename to loyalty_present_1062;
grant execute on function public.loyalty_present_1062(text,uuid,text) to service_role;
commit;
