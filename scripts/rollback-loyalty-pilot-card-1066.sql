begin;
do $$ begin
 if current_setting('okado.pilot_rollback_confirmed',true) is distinct from 'flags_off_and_drained' then
  raise exception 'Rollback refused: confirm flags off and requests drained';
 end if;
end $$;
drop function public.loyalty_pilot_card_1066(uuid,text,boolean);
commit;
