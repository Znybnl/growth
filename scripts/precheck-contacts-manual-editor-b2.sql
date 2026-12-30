-- Read-only. Every value must be true before applying the candidate.
select
  to_regclass('public.crm_contacts') is not null
    and to_regclass('public.crm_contact_points') is not null as crm_present,
  exists(select 1 from pg_constraint where conrelid=to_regclass('public.crm_contact_points')
    and conname='crm_contact_points_kind_check' and contype='c' and convalidated) as point_contract_present,
  to_regprocedure('public.contacts_history_list_1091(text,text,text,text,integer,integer,boolean,text,text,text,text)') is not null
    and to_regprocedure('public.contacts_projection_b1_list_1091(text,text,text,text,integer,integer,text,text,text)') is not null
    and to_regprocedure('public.contacts_projection_ingest_manual_1091()') is not null as projection_present,
  to_regclass('public.contacts_manual_receipts_b2') is null
    and not exists(select 1 from pg_attribute where attrelid=to_regclass('public.crm_contacts')
      and attname in ('manual_first_name','manual_last_name','manual_revision') and not attisdropped) as editor_absent;
