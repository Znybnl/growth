begin;
do $$ begin
  if exists (select 1 from public.crm_consent_events) then
    raise exception 'Rollback refusé : historique de consentement présent';
  end if;
end $$;
drop function public.record_crm_consent_1033(uuid,text,uuid,uuid,uuid,text,text,text,text,timestamptz);
drop trigger crm_contact_point_value_guard_1033 on public.crm_contact_points;
drop function public.protect_crm_contact_point_value_1033();
drop view public.crm_consent_preferences;
drop table public.crm_consent_events;
drop index public.crm_contact_points_tenant_id_1033_idx;
commit;
