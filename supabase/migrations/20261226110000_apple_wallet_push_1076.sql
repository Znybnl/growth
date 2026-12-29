begin;
set local search_path=pg_catalog,public;

-- Service-only retrieval of encrypted notification material. The job version
-- is checked against the outbox; the claim acknowledgement remains fenced by
-- the common worker. A stale push is harmless and never changes the ledger.
create function public.apple_wallet_push_targets_1076(p_card uuid,p_version bigint) returns jsonb
language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare result jsonb;
begin
 if p_card is null or p_version is null or p_version<1 then return null; end if;
 perform 1 from public.wallet_cards_1076 w join public.wallet_sync_jobs_1076 j on j.card_id=w.id
  where w.id=p_card and w.provider='apple' and p_version<=j.version;
 if not found then return null; end if;
 select coalesce(jsonb_agg(jsonb_build_object('deviceDigest',r.device_digest,'keyVersion',r.push_key_version,'ciphertext',r.push_ciphertext) order by r.device_digest),'[]'::jsonb) into result
 from public.apple_wallet_registrations_1076 r where r.card_id=p_card;
 return result;
end $$;

-- A late APNs rejection must not delete an updated or re-registered token.
create function public.apple_wallet_push_remove_1076(p_card uuid,p_device text,p_version text,p_ciphertext text) returns boolean
language plpgsql volatile security definer set search_path=pg_catalog,public as $$
begin
 if p_card is null or p_device is null or p_device !~ '^[0-9a-f]{64}$' or p_version is null or p_ciphertext is null then return false; end if;
 delete from public.apple_wallet_registrations_1076 r using public.wallet_cards_1076 w
 where r.card_id=p_card and r.device_digest=p_device and r.push_key_version=p_version and r.push_ciphertext=p_ciphertext and w.id=r.card_id and w.provider='apple';
 return found;
end $$;
revoke all on function public.apple_wallet_push_targets_1076(uuid,bigint),public.apple_wallet_push_remove_1076(uuid,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.apple_wallet_push_targets_1076(uuid,bigint),public.apple_wallet_push_remove_1076(uuid,text,text,text) to service_role;
commit;
