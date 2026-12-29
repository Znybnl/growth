begin;
-- Stop consumers first. The rollback removes only RPCs, never the outbox,
-- registration records, or previously acquired loyalty rights.
drop function public.apple_wallet_push_targets_1076(uuid,bigint);
drop function public.apple_wallet_push_remove_1076(uuid,text,text,text);
commit;
