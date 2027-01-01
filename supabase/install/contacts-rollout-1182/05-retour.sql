-- Généré par scripts/build-contacts-rollout-install-sql.mjs. Copier le fichier entier.
begin;

set local lock_timeout='4s';

select pg_advisory_xact_lock(1182, 0);

set local lock_timeout='4s';
do $$
begin
  perform 1 from crm_source_recovery.contacts_rollout_control_1182 where singleton and mode='off' for update;
  if not found then raise exception 'Suspendre Contacts avant le retour'; end if;
end
$$;
drop function public.contacts_rollout_history_1182(text,text,text,jsonb,jsonb);
drop function crm_source_recovery.contacts_standard_history_1182(text,text,text,text,integer,integer,boolean,text,text,text,text);

set local lock_timeout='4s';
do $$
begin
  perform 1 from crm_source_recovery.contacts_rollout_control_1182 where singleton and mode='off' for update;
  if not found or exists(
    select 1 from crm_source_recovery.contacts_rollout_work_1182
    where lease_id is not null and available_at>clock_timestamp()
  ) then raise exception 'Suspendre Contacts et attendre la fin des baux'; end if;
  if exists(select 1 from crm_source_recovery.contacts_rollout_campaign_fence_1182) then
    raise exception 'Conserver les protections des périmètres déplacés et revenir en mode off';
  end if;
end
$$;
drop trigger contacts_rollout_scope_1182 on public.campaigns;
drop trigger contacts_rollout_scope_1182 on public.customer_scope_locations;
drop trigger contacts_rollout_scope_1182 on public.customer_scopes;
drop trigger contacts_rollout_scope_1182 on public.loyalty_identity_restrictions_1066;
drop trigger contacts_rollout_scope_1182 on public.loyalty_identity_contacts_1058;
drop trigger contacts_rollout_scope_1182 on public.crm_history_links_1038;
drop trigger contacts_rollout_capture_1182 on public.leads;
drop trigger contacts_rollout_capture_1182 on public.archived_leads;
drop trigger contacts_rollout_capture_1182 on public.campaign_events;
drop trigger contacts_rollout_capture_1182 on public.crm_contacts;
drop trigger contacts_rollout_capture_1182 on public.crm_contact_points;
drop function crm_source_recovery.lock_contacts_rollout_site_1182(text,text,text,jsonb);
drop function public.contacts_rollout_wake_1182(text,jsonb);
drop function public.contacts_rollout_apply_1182(text,text,uuid,jsonb,integer);
drop function crm_source_recovery.fence_contacts_rollout_1182();
drop function crm_source_recovery.capture_contacts_rollout_1182();
drop function crm_source_recovery.enqueue_contacts_rollout_1182(text,text,uuid,text,text);
drop table crm_source_recovery.contacts_rollout_pending_1182;
drop table crm_source_recovery.contacts_rollout_campaign_fence_1182;
alter table crm_source_recovery.contacts_rollout_work_1182
  drop column lead_cursor,drop column manual_cursor,drop column lead_seeded,
  drop column manual_seeded,drop column seed_generation,drop column seed_epoch;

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
