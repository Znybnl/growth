-- Destructive: only after owner approval and an appropriate backup/export.
-- Rolling back invalidates all loyalty sessions and deletes loyalty identities.
begin;
drop function if exists public.consume_loyalty_challenge(uuid, uuid, text, text);
drop function if exists public.issue_loyalty_challenge(uuid, uuid, text, text);
drop table if exists public.loyalty_sessions;
drop table if exists public.loyalty_challenges;
drop table if exists public.loyalty_identities;
commit;
