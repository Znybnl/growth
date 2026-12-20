begin;
drop trigger if exists crm_draw_provenance_1038 on public.draw_sessions;
drop function if exists public.capture_crm_draw_provenance_1038();
commit;
