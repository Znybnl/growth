begin;
do $$ begin
 if current_setting('okado.pilot_rollback_confirmed',true) is distinct from 'flags_off_and_drained' then
  raise exception 'Rollback refused: confirm flags off and requests drained';
 end if;
 if exists(select 1 from public.loyalty_pilot_audit_1066) then
  raise exception 'Rollback refused: pilot audit records exist';
 end if;
end $$;
drop function public.loyalty_pilot_admin_set_1066(text,text,uuid,text,text);
drop function public.loyalty_pilot_admin_list_1066();
drop table public.loyalty_pilot_audit_1066;
commit;
