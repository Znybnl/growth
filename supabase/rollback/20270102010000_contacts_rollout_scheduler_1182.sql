begin;
set local lock_timeout='4s';
lock table crm_source_recovery.contacts_rollout_control_1182 in access exclusive mode;
do $$
begin
  if exists(select 1 from crm_source_recovery.contacts_rollout_control_1182 where mode<>'off')
     or exists(select 1 from crm_source_recovery.contacts_rollout_work_1182
       where lease_id is not null and available_at>statement_timestamp()) then
    raise exception 'Suspendre la planification et attendre la fin des baux';
  end if;
end
$$;
drop function public.contacts_rollout_finish_1182(text,text,uuid,boolean,boolean);
drop function public.contacts_rollout_claim_1182(integer);
drop function public.contacts_rollout_discover_1182(integer);
drop function public.contacts_rollout_select_sites_1182(text[]);
drop trigger contacts_rollout_enroll_site_1182 on public.merchants;
drop function crm_source_recovery.contacts_rollout_enroll_site_1182();
drop trigger contacts_rollout_epoch_1182 on crm_source_recovery.contacts_rollout_control_1182;
drop function crm_source_recovery.contacts_rollout_rotate_epoch_1182();
drop table crm_source_recovery.contacts_rollout_work_1182;
drop table crm_source_recovery.contacts_rollout_control_1182;
commit;
