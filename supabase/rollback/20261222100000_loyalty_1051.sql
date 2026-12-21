begin;
do $$ begin
 if exists(select 1 from public.loyalty_programs_1051) or exists(select 1 from public.loyalty_program_sites_1051)
 or exists(select 1 from public.loyalty_cycles_1051) or exists(select 1 from public.loyalty_stamps_1051)
 or exists(select 1 from public.loyalty_rewards_1051) then
  raise exception 'Rollback refusé : données fidélité présentes ; préserver les droits et préparer une procédure spécifique';
 end if;
end $$;
drop function public.loyalty_stamp_1051(text,uuid,uuid,uuid,text,text);
drop table public.loyalty_rewards_1051,public.loyalty_stamps_1051,public.loyalty_cycles_1051,public.loyalty_program_sites_1051,public.loyalty_programs_1051;
commit;
