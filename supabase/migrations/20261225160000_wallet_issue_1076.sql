begin;
set local search_path=pg_catalog,public;
-- Trusted server supplies a digest of a freshly generated opaque reference and
-- the digest of the authenticated P1-07 session. Never pass either raw secret.
-- Retries must reuse the same reference digest; a different digest conflicts.
create function public.wallet_issue_1076(p_workspace text,p_scope uuid,p_session_digest text,p_program uuid,p_provider text,p_reference_digest text)
returns uuid language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare s public.loyalty_sessions%rowtype; card uuid; existing_digest text;
begin
 if p_workspace is null or p_scope is null or p_program is null or p_provider is null or p_provider not in ('apple','google')
   or p_session_digest is null or p_session_digest !~ '^[0-9a-f]{64}$'
   or p_reference_digest is null or p_reference_digest !~ '^[0-9a-f]{64}$' or p_reference_digest=p_session_digest then return null; end if;
 -- Same order as P1-13: session, then scope/entitlements, then program.
 select * into s from public.loyalty_sessions where token_digest=p_session_digest and workspace_id=p_workspace and scope_id=p_scope
   and revoked_at is null and expires_at>clock_timestamp() for share;
 if not found then return null; end if;
 if not public.loyalty_pilot_public_scope_1066(p_scope,false) then return null; end if;
 if public.loyalty_identity_restricted_1066(p_workspace,p_scope,s.identity_id) then return null; end if;
 perform 1 from public.loyalty_identity_contacts_1058 where workspace_id=p_workspace and scope_id=p_scope and identity_id=s.identity_id for share;
 if not found then return null; end if;
 perform 1 from public.loyalty_programs_1051 where workspace_id=p_workspace and scope_id=p_scope and id=p_program and active for share;
 if not found or s.expires_at<=clock_timestamp() then return null; end if;
 select id,reference_digest into card,existing_digest from public.wallet_cards_1076
   where workspace_id=p_workspace and scope_id=p_scope and identity_id=s.identity_id and program_id=p_program and provider=p_provider and revoked_at is null;
 if found then
   if existing_digest=p_reference_digest then return card; end if;
   return null;
 end if;
 begin
   insert into public.wallet_cards_1076(workspace_id,scope_id,identity_id,program_id,provider,reference_digest)
   values(p_workspace,p_scope,s.identity_id,p_program,p_provider,p_reference_digest) returning id into card;
 exception when unique_violation then
   -- Never disclose another association or silently replace its reference.
   return null;
 end;
 return card;
end $$;
revoke all on function public.wallet_issue_1076(text,uuid,text,uuid,text,text) from public,anon,authenticated,service_role;
grant execute on function public.wallet_issue_1076(text,uuid,text,uuid,text,text) to service_role;
commit;
