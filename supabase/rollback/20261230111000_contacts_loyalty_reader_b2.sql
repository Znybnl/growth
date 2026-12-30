begin;
set local search_path=pg_catalog,public;

-- Only derived readers and indexes are removed. The loyalty ledger and
-- Contacts editor records remain available to their existing readers.
drop function public.contacts_history_detail_b2(text,text,text,integer,integer,boolean,text,text,uuid);
drop function public.contacts_projection_b2_list_1091(text,text,text,text,integer,integer,text,text,text,uuid);
drop function public.contacts_loyalty_card_b2(text,text,text,uuid,uuid,integer,integer);
drop function public.contacts_loyalty_activity_b2(text,text,uuid,uuid,timestamptz);
drop function public.contacts_loyalty_programs_b2(text,text,uuid,uuid);
drop function public.contacts_loyalty_facts_b2(text,text,uuid,uuid);
drop function public.contacts_loyalty_access_b2(text,text,text,uuid);
drop index public.contacts_crm_address_b2;
drop index public.contacts_leads_address_b2;
commit;
