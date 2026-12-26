begin;
set local search_path=pg_catalog,public;
-- Lecture uniquement : ne cree aucune association ni materiel fournisseur.
create function public.google_wallet_view_lookup(p_workspace text,p_scope uuid,p_session text,p_program uuid)
returns text language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare s public.loyalty_sessions%rowtype; digest text;
begin
 if p_workspace is null or p_scope is null or p_program is null or p_session is null or p_session !~ '^[0-9a-f]{64}$' then return null; end if;
 select * into s from public.loyalty_sessions where workspace_id=p_workspace and scope_id=p_scope and token_digest=p_session and revoked_at is null and expires_at>clock_timestamp() for share;
 if not found or not public.loyalty_pilot_public_scope_1066(p_scope,true) then return null; end if;
 select reference_digest into digest from public.wallet_cards_1076 where workspace_id=p_workspace and scope_id=p_scope and program_id=p_program and identity_id=s.identity_id and provider='google' and revoked_at is null for share;
 if not found or public.wallet_read_1076(p_workspace,p_scope,p_program,'google',digest,p_session) is null or s.expires_at<=clock_timestamp() then return null; end if;
 return digest;
end $$;
revoke all on function public.google_wallet_view_lookup(text,uuid,text,uuid) from public,anon,authenticated,service_role;
grant execute on function public.google_wallet_view_lookup(text,uuid,text,uuid) to service_role;
commit;
