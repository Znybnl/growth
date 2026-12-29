begin;
lock table public.apple_wallet_registrations_1076,public.apple_wallet_service_passes_1076 in access exclusive mode;
do $$ begin
 if exists(select 1 from public.apple_wallet_registrations_1076) or exists(select 1 from public.apple_wallet_service_passes_1076) then
  raise exception 'Rollback refusé : conserver les cartes et inscriptions Apple ; utiliser une migration corrective';
 end if;
end $$;
drop trigger apple_wallet_mark_update_1076 on public.wallet_sync_jobs_1076;
drop function public.apple_wallet_mark_update_1076();
drop function public.apple_wallet_changed_1076(text,bigint);
drop function public.apple_wallet_registration_1076(uuid,text,text,text,boolean);
drop function public.apple_wallet_service_read_1076(uuid);
drop function public.apple_wallet_service_ensure_1076(uuid,text);
drop function public.apple_wallet_next_revision_1076();
drop table public.apple_wallet_registrations_1076,public.apple_wallet_service_passes_1076,public.apple_wallet_update_clock_1076;
commit;
