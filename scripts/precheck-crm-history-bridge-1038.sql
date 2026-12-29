-- Read-only. Run in the intended SQL Editor, before any authorized application.
select
  to_regclass('public.crm_history_links_1038') is null as bridge_absent,
  to_regprocedure('public.lock_crm_history_scope_1038(text,text,text,uuid)') is null as scope_lock_absent,
  to_regprocedure('public.lock_crm_history_journal_1038()') is null as journal_lock_absent,
  to_regclass('public.crm_lead_qualification') is not null as qualification_present,
  coalesce(has_table_privilege('service_role',to_regclass('public.crm_lead_qualification'),'SELECT'),false)
    and coalesce(has_table_privilege('service_role',to_regclass('public.crm_lead_qualification'),'INSERT'),false)
    and coalesce(has_table_privilege('service_role',to_regclass('public.crm_lead_qualification'),'UPDATE'),false)
    as qualification_service_can_operate,
  to_regclass('public.crm_erasure_journal') is not null and
    to_regprocedure('public.record_crm_erasure_idempotent_1038(text,uuid,text,text)') is not null as journal_present,
  to_regprocedure('public.list_crm_contacts_1044(text,text,text,uuid,text,text,text,integer,integer,boolean,uuid)') is not null as contacts_present,
  to_regprocedure('public.loyalty_identity_restricted_1066(text,uuid,uuid)') is not null as restriction_present;
