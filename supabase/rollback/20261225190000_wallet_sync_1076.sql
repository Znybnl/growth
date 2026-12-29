begin;
lock table public.wallet_cards_1076,public.loyalty_stamps_1051,public.loyalty_rewards_1051,public.loyalty_reward_redemptions_1062,public.loyalty_programs_1051,public.loyalty_identity_restrictions_1066,public.wallet_sync_jobs_1076 in access exclusive mode;
do $$ begin
 if exists(select 1 from public.wallet_sync_jobs_1076) then raise exception 'Rollback refusé : des intentions Wallet existent'; end if;
end $$;
drop trigger wallet_sync_card_1076 on public.wallet_cards_1076;
drop trigger wallet_sync_stamp_1076 on public.loyalty_stamps_1051;
drop trigger wallet_sync_reward_1076 on public.loyalty_rewards_1051;
drop trigger wallet_sync_redemption_1076 on public.loyalty_reward_redemptions_1062;
drop trigger wallet_sync_program_1076 on public.loyalty_programs_1051;
drop trigger wallet_sync_restriction_1076 on public.loyalty_identity_restrictions_1066;
drop function public.wallet_sync_claim_1076(integer),public.wallet_sync_finish_1076(uuid,uuid,bigint,boolean,integer),public.wallet_sync_reconcile_1076(uuid,integer),public.wallet_sync_card_trigger_1076(),public.wallet_sync_ledger_trigger_1076(),public.wallet_sync_program_trigger_1076(),public.wallet_sync_restriction_trigger_1076(),public.wallet_enqueue_card_1076(uuid);
drop table public.wallet_sync_jobs_1076;
commit;
