begin read only;

-- Positive markers establish catalog presence, not a version-register entry.
with inventory(ordinal, version, object, kind) as (values
 (1,'20260831','public.purge_personal_data()','function'),
 (2,'20261220170000','public.crm_contacts','relation'),
 (3,'20261220180000','public.crm_consent_events','relation'),
 (4,'20261220190000','public.crm_erasure_journal','relation'),
 (5,'20261220210000','public.record_crm_erasure_idempotent_1038','name'),
 (6,'20261220220000','public.crm_lead_qualification','relation'),
 (7,'20261220230000','public.capture_crm_draw_provenance_1038()','function'),
 (8,'20261221000000','public.list_crm_contacts_1044','name'),
 (9,'20261229170000','public.crm_history_links_1038','relation'),
 (10,'20261229180000','public.crm_lead_qualification','grants'),
 (11,'20261229190000','public.contacts_history_list_1091(text,text,text,text,integer,integer,boolean,text,text,text,text)','function'),
 (12,'20261229200000','public.crm_contacts','crm_grants'),
 (13,'20261229210000','public.contacts_projection_pending_1091','relation'),
 (14,'20261229220000','public.contacts_projection_sources_1091','relation'),
 (15,'20261229230000','public.contacts_projection_ingest_lead_1091()','function'),
 (16,'20261229240000','public.contacts_projection_leads_current_1091(text,text)','function'),
 (17,'20261229250000','public.contacts_loyalty_summary_1091(uuid,text,text,uuid,uuid)','function'),
 (18,'20261229260000','public.contacts_projection_bootstrap_1091','relation'),
 (19,'20261229270000','public.contacts_projection_capture_archive_1091()','function'),
 (20,'20261229280000','public.contacts_projection_capture_transition_1091()','function'),
 (21,'20261229290000','public.contacts_projection_crm_pending_1091','relation'),
 (22,'20261230010000','public.contacts_projection_b1_list_1091(text,text,text,text,integer,integer,text,text,text)','function'),
 (23,'20261230110000','public.contacts_manual_receipts_b2','relation'),
 (24,'20261230111000','public.contacts_history_detail_b2(text,text,text,integer,integer,boolean,text,text,uuid)','function'),
 (25,'20261231120000','crm_source_recovery.checkpoint','relation'),
 (26,'20261231121000','public.contacts_with_recovery_1098(text,jsonb,jsonb)','function')
)
select version, object, case kind
 when 'function' then to_regprocedure(object) is not null
 when 'name' then exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
                          where n.nspname=split_part(object,'.',1) and p.proname=split_part(object,'.',2))
 when 'relation' then to_regclass(object) is not null
 when 'grants' then not has_table_privilege('service_role',to_regclass(object),'delete,truncate,references,trigger')
 when 'crm_grants' then not has_table_privilege('service_role',to_regclass(object),'truncate,references,trigger')
   and not has_table_privilege('service_role',to_regclass('public.crm_contact_points'),'truncate,references,trigger')
 end as marker_present
 from inventory order by ordinal;

select
  to_regclass('public.contacts_projection_source_erasure_1098') is not null as erasure_copy_index_present,
  exists(select 1 from pg_trigger where tgrelid=to_regclass('crm_source_recovery.erasure')
    and tgname='contacts_discard_erased_sources_1098' and tgenabled in ('O','A')) as copy_discard_trigger_present,
  has_function_privilege('service_role',
    to_regprocedure('public.contacts_with_recovery_1098(text,jsonb,jsonb)'),'execute') as service_can_call,
  has_function_privilege('anon',
    to_regprocedure('public.contacts_with_recovery_1098(text,jsonb,jsonb)'),'execute') as anon_can_call,
  has_function_privilege('authenticated',
    to_regprocedure('public.contacts_with_recovery_1098(text,jsonb,jsonb)'),'execute') as authenticated_can_call,
  has_table_privilege('service_role',to_regclass('crm_source_recovery.erasure'),'select,insert,update,delete') as journal_visible_or_writable,
  has_table_privilege('service_role',to_regclass('public.contacts_projection_sources_1091'),'select,insert,update,delete') as projection_visible_or_writable;

commit;
