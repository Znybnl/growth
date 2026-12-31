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
 (26,'20261231121000','public.contacts_with_recovery_1098(text,jsonb,jsonb)','function'),
 (27,'20261231121000','public.contacts_pilot_1098(text,uuid,jsonb)','function'),
 (28,'20261225120000','public.loyalty_pilot_authorizations_1066','relation'),
 (29,'20261225121000','public.loyalty_pilot_site_allowed_1066(text,uuid,text,boolean)','function'),
 (30,'20261222100000','public.loyalty_programs_1051','relation'),
 (31,'20261231121000','public.crm_legacy_history_available_1098(text,boolean,jsonb)','function'),
 (32,'20261230110000','public.contacts_manual_save_b2(text,text,text,uuid,uuid,uuid,uuid,integer,text,text,text,boolean)','function'),
 (33,'20261230111000','public.contacts_loyalty_card_b2(text,text,text,uuid,uuid,integer,integer)','function')
), markers as (
 select ordinal, 'catalogue' as section, version, object as controle, case kind
  when 'function' then to_regprocedure(object) is not null
  when 'name' then exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
                          where n.nspname=split_part(object,'.',1) and p.proname=split_part(object,'.',2))
  when 'relation' then to_regclass(object) is not null
  when 'grants' then not has_table_privilege('service_role',to_regclass(object),'delete,truncate,references,trigger')
  when 'crm_grants' then not has_table_privilege('service_role',to_regclass(object),'truncate,references,trigger')
    and not has_table_privilege('service_role',to_regclass('public.crm_contact_points'),'truncate,references,trigger')
 end as valeur, null::jsonb as details
 from inventory
), acl as (
 select * from (values
 (101,'erasure_copy_index_present',to_regclass('public.contacts_projection_source_erasure_1098') is not null),
 (102,'copy_discard_trigger_present',exists(select 1 from pg_trigger where tgrelid=to_regclass('crm_source_recovery.erasure')
    and tgname='contacts_discard_erased_sources_1098' and tgenabled in ('O','A'))),
 (103,'service_can_call',has_function_privilege('service_role',
    to_regprocedure('public.contacts_with_recovery_1098(text,jsonb,jsonb)'),'execute')),
 (104,'anon_can_call',has_function_privilege('anon',
    to_regprocedure('public.contacts_with_recovery_1098(text,jsonb,jsonb)'),'execute')),
 (105,'authenticated_can_call',has_function_privilege('authenticated',
    to_regprocedure('public.contacts_with_recovery_1098(text,jsonb,jsonb)'),'execute')),
 (106,'journal_visible_or_writable',has_table_privilege('service_role',
    to_regclass('crm_source_recovery.erasure'),'select,insert,update,delete')),
 (107,'projection_visible_or_writable',has_table_privilege('service_role',
    to_regclass('public.contacts_projection_sources_1091'),'select,insert,update,delete')),
 (108,'pilot_service_can_call',has_function_privilege('service_role',
    to_regprocedure('public.contacts_pilot_1098(text,uuid,jsonb)'),'execute')),
 (109,'pilot_anon_can_call',has_function_privilege('anon',
    to_regprocedure('public.contacts_pilot_1098(text,uuid,jsonb)'),'execute')),
 (110,'pilot_authenticated_can_call',has_function_privilege('authenticated',
    to_regprocedure('public.contacts_pilot_1098(text,uuid,jsonb)'),'execute'))
 ) v(ordinal,controle,valeur)
), demo as (
 -- Query the exact site only, if the business tables exist. This SELECT
 -- invokes no business RPC or row locks, whether or not the pilot is armed.
 select x.info from xmltable('/table/row' passing case when
   to_regclass('public.merchants') is not null and to_regclass('public.customer_scopes') is not null
   and to_regclass('public.customer_scope_locations') is not null
   and to_regclass('public.loyalty_pilot_authorizations_1066') is not null
   and to_regclass('public.loyalty_programs_1051') is not null
   and to_regclass('public.loyalty_program_sites_1051') is not null
   then query_to_xml($site$
     select jsonb_build_object(
       'location_id',m.id,'workspace_id',m.workspace_id,'location_active',m.location_status='active',
       'scope_id',sc.id,'scope_active',sc.status='active',
       'scope_single_site',not exists(select 1 from public.customer_scope_locations s
          where s.workspace_id=m.workspace_id and s.scope_id=sc.id and s.location_id<>m.id),
       'loyalty_pilot_active',coalesce(a.state='active',false),
       'loyalty_active_programs',(select count(*) from public.loyalty_program_sites_1051 ps
         join public.loyalty_programs_1051 p on p.workspace_id=ps.workspace_id and p.scope_id=ps.scope_id and p.id=ps.program_id
         where ps.workspace_id=m.workspace_id and ps.scope_id=sc.id and ps.location_id=m.id
           and ps.active and coalesce((to_jsonb(ps)->>'selected')::boolean,false) and p.active)
     ) as info from public.merchants m
     left join public.customer_scope_locations sl on sl.workspace_id=m.workspace_id and sl.location_id=m.id
       and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now())
     left join public.customer_scopes sc on sc.id=sl.scope_id and sc.workspace_id=m.workspace_id
     left join public.loyalty_pilot_authorizations_1066 a on a.workspace_id=m.workspace_id
       and a.scope_id=sc.id and a.location_id=m.id
     where lower(btrim(coalesce(nullif(to_jsonb(m)->>'company_name',''), to_jsonb(m)->>'name')))='boutique démo'
   $site$,false,false,'')
   else '<table/>'::xml end
   columns info jsonb path 'info') x
), audit as (
 select * from markers
 union all select ordinal,'protection','20261231121000',controle,valeur,null::jsonb from acl
 union all select 201,'recette',null,'Boutique Démo',count(*)=1,coalesce(jsonb_agg(info),'[]'::jsonb) from demo
)
select section,version,controle,valeur,details from audit order by ordinal;
