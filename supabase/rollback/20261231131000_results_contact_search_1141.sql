begin;
drop index if exists public.leads_contact_search_trgm_1141_idx;
drop function if exists public.lead_contact_search(public.leads);
drop function if exists public.normalize_lead_contact_search(text, text, text);
notify pgrst, 'reload schema';
commit;
