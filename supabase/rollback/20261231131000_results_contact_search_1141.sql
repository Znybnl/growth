begin;
drop function if exists public.lead_contact_search(public.leads);
notify pgrst, 'reload schema';
commit;
