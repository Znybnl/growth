begin;
set local lock_timeout='5s';
lock table public.leads,public.archived_leads in access exclusive mode;
do $$
begin
  if exists(select 1 from public.leads where game_email_choice is not null)
     or exists(select 1 from public.archived_leads where game_email_choice is not null) then
    raise exception 'Rollback refused: preserve recorded game email choices';
  end if;
end
$$;
drop function public.capture_pre_game_choice_1091(text,uuid,text,text,text,boolean,text);
drop function public.finalize_draw_choice_1091(text,text,text,text,boolean,text);
drop view crm_source_recovery.marketing_email_register_1091;
drop view crm_source_recovery.game_email_choices_1091;
drop trigger crm_archive_game_email_choice_1091 on public.archived_leads;
drop trigger crm_protect_game_email_choice_1091 on public.leads;
drop trigger crm_protect_game_email_choice_1091 on public.archived_leads;
drop function crm_source_recovery.copy_game_email_choice();
drop function crm_source_recovery.protect_game_email_choice();
drop function crm_source_recovery.record_game_email_choice(text,text,text);
alter table public.leads drop column game_email_choice;
alter table public.archived_leads drop column game_email_choice;
commit;
