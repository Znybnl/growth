begin;
drop function public.contacts_home_indicators_r10(text,text,text,uuid,uuid,boolean,jsonb,boolean,text,text);
drop function crm_source_recovery.contacts_home_evidence_r10(text,text,uuid,uuid,uuid,bigint,uuid);
drop index public.contacts_projection_manual_link_r10;
drop index public.contacts_projection_groups_first_r10;
commit;
