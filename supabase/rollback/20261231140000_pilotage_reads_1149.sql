begin;
drop function if exists public.get_pilotage_last_sign_ins(text[]);
drop function if exists public.get_platform_pilotage_metrics();
notify pgrst, 'reload schema';
commit;
