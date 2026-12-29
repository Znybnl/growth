begin;
set local search_path=pg_catalog,public;
-- Reuse the common association and the shared issuance limit; no new registry.
create function public.google_wallet_customer_material_1077(p_workspace text,p_scope uuid,p_session text,p_program uuid,p_digest text,p_version text,p_reference text,p_secret text)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare s public.loyalty_sessions%rowtype; w public.wallet_cards_1076%rowtype; m public.google_wallet_material_1077%rowtype; card uuid; attempts integer; projection jsonb;
begin
 if p_workspace is null or p_scope is null or p_program is null or p_session is null or p_session !~ '^[0-9a-f]{64}$' or p_digest is null or p_digest !~ '^[0-9a-f]{64}$' or p_version is null or p_version !~ '^[A-Za-z0-9_-]{1,32}$' or p_reference is null or p_reference !~ '^[A-Za-z0-9_-]{80}$' or p_secret is null or p_secret !~ '^[A-Za-z0-9_-]{80}$' then return null; end if;
 select * into s from public.loyalty_sessions where token_digest=p_session and workspace_id=p_workspace and scope_id=p_scope and revoked_at is null and expires_at>clock_timestamp() for share;
 if not found or not public.loyalty_pilot_public_scope_1066(p_scope,false) or public.loyalty_identity_restricted_1066(p_workspace,p_scope,s.identity_id) then return null; end if;
 insert into public.apple_wallet_issue_limits_1076(session_digest,started_at,attempts) values(p_session,clock_timestamp(),1)
 on conflict(session_digest) do update set started_at=case when apple_wallet_issue_limits_1076.started_at<=clock_timestamp()-interval '1 minute' then clock_timestamp() else apple_wallet_issue_limits_1076.started_at end, attempts=case when apple_wallet_issue_limits_1076.started_at<=clock_timestamp()-interval '1 minute' then 1 else least(apple_wallet_issue_limits_1076.attempts+1,7) end returning apple_wallet_issue_limits_1076.attempts into attempts;
 if attempts>6 then return null; end if;
 perform pg_advisory_xact_lock(hashtextextended(jsonb_build_array('google-wallet-issue',p_workspace,p_scope,s.identity_id,p_program)::text,0));
 begin
 select * into w from public.wallet_cards_1076 where workspace_id=p_workspace and scope_id=p_scope and identity_id=s.identity_id and program_id=p_program and provider='google' and revoked_at is null for update;
 if not found then
  card:=public.google_wallet_issue_1077(p_workspace,p_scope,p_session,p_program,p_digest,p_version,p_reference,p_secret);
  if card is null then return null; end if;
  select * into w from public.wallet_cards_1076 where id=card for update;
 end if;
 projection:=public.wallet_read_1076(p_workspace,p_scope,p_program,'google',w.reference_digest,p_session);
 if projection is null then raise exception 'unavailable'; end if;
 select * into m from public.google_wallet_material_1077 where card_id=w.id for share;
 if not found or s.expires_at<=clock_timestamp() then raise exception 'unavailable'; end if;
 return jsonb_build_object('cardId',w.id,'referenceDigest',w.reference_digest,'version',m.key_version,'encryptedReference',m.encrypted_reference,'encryptedSecret',m.encrypted_secret,'projection',projection);
 exception when others then return null; end;
end $$;
revoke all on function public.google_wallet_customer_material_1077(text,uuid,text,uuid,text,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.google_wallet_customer_material_1077(text,uuid,text,uuid,text,text,text,text) to service_role;
commit;
