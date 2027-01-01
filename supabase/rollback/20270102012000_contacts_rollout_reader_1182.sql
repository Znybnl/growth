begin;
set local lock_timeout='4s';
do $$
begin
  perform 1 from crm_source_recovery.contacts_rollout_control_1182 where singleton and mode='off' for update;
  if not found then raise exception 'Suspendre Contacts avant le retour'; end if;
end
$$;
drop function public.contacts_rollout_history_1182(text,text,text,jsonb,jsonb);
drop function crm_source_recovery.contacts_standard_history_1182(text,text,text,text,integer,integer,boolean,text,text,text,text);
commit;
