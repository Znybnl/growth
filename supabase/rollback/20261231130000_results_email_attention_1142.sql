begin;
drop function if exists public.get_campaign_attention_leads(text, text);
notify pgrst, 'reload schema';
commit;
