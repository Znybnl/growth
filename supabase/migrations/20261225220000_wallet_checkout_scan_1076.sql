begin;
set local search_path=pg_catalog,public;
-- Discover the program only within the trusted server's active workspace and
-- scope. The existing begin function still rechecks the operator, site,
-- program, restriction and current card under transaction locks.
create function public.wallet_checkout_scan_1076(p_auth uuid,p_workspace text,p_location text,p_scope uuid,p_card_digest text,p_context_digest text,p_seconds integer)
returns boolean language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare v_program uuid;
begin
 if p_card_digest is null or p_card_digest !~ '^[0-9a-f]{64}$' then return false; end if;
 select program_id into v_program from public.wallet_cards_1076 where workspace_id=p_workspace and scope_id=p_scope and provider='apple' and reference_digest=p_card_digest and revoked_at is null;
 if not found then
  perform public.wallet_checkout_begin_1076(p_auth,p_workspace,p_location,p_scope,null,p_card_digest,p_context_digest,p_seconds);
  return false;
 end if;
 return public.wallet_checkout_begin_1076(p_auth,p_workspace,p_location,p_scope,v_program,p_card_digest,p_context_digest,p_seconds);
end $$;
revoke all on function public.wallet_checkout_scan_1076(uuid,text,text,uuid,text,text,integer) from public,anon,authenticated,service_role;
grant execute on function public.wallet_checkout_scan_1076(uuid,text,text,uuid,text,text,integer) to service_role;
commit;
