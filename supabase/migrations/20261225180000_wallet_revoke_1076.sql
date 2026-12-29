begin;
set local search_path=pg_catalog,public;
alter table public.wallet_cards_1076 add constraint wallet_cards_replacement_scope_1076 unique(workspace_id,scope_id,identity_id,program_id,provider,id);
alter table public.wallet_cards_1076 add column replaces_id uuid unique;
alter table public.wallet_cards_1076 add constraint wallet_cards_replacement_fk_1076 foreign key(workspace_id,scope_id,identity_id,program_id,provider,replaces_id)
 references public.wallet_cards_1076(workspace_id,scope_id,identity_id,program_id,provider,id) on delete restrict;
-- Trusted server supplies only digests, after imposing application flags.
-- A null replacement revokes; otherwise revoke and reissue atomically.
create function public.wallet_replace_1076(p_workspace text,p_scope uuid,p_session_digest text,p_program uuid,p_provider text,p_old_digest text,p_new_digest text)
returns uuid language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare s public.loyalty_sessions%rowtype; old_card public.wallet_cards_1076%rowtype; replacement uuid;
begin
 if p_workspace is null or p_scope is null or p_program is null or p_provider is null or p_provider not in ('apple','google')
  or p_session_digest is null or p_session_digest !~ '^[0-9a-f]{64}$' or p_old_digest is null or p_old_digest !~ '^[0-9a-f]{64}$'
  or (p_new_digest is not null and (p_new_digest !~ '^[0-9a-f]{64}$' or p_new_digest=p_old_digest or p_new_digest=p_session_digest)) then return null; end if;
 select * into s from public.loyalty_sessions where token_digest=p_session_digest and workspace_id=p_workspace and scope_id=p_scope and revoked_at is null and expires_at>clock_timestamp() for share;
 if not found or not public.loyalty_pilot_public_scope_1066(p_scope,false) then return null; end if;
 if public.loyalty_identity_restricted_1066(p_workspace,p_scope,s.identity_id) then return null; end if;
 perform 1 from public.loyalty_identity_contacts_1058 where workspace_id=p_workspace and scope_id=p_scope and identity_id=s.identity_id for share;
 if not found then return null; end if;
 perform 1 from public.loyalty_programs_1051 where workspace_id=p_workspace and scope_id=p_scope and id=p_program and (p_new_digest is null or active) for share;
 if not found then return null; end if;
 select * into old_card from public.wallet_cards_1076 where workspace_id=p_workspace and scope_id=p_scope and identity_id=s.identity_id and program_id=p_program and provider=p_provider and reference_digest=p_old_digest for update;
 if not found or s.expires_at<=clock_timestamp() then return null; end if;
 if old_card.revoked_at is not null then
  if p_new_digest is null then return old_card.id; end if;
  select id into replacement from public.wallet_cards_1076 where workspace_id=p_workspace and scope_id=p_scope and identity_id=s.identity_id and program_id=p_program and provider=p_provider and reference_digest=p_new_digest and replaces_id=old_card.id and revoked_at is null;
  if found then return replacement; end if;
 end if;
 begin
  if old_card.revoked_at is null then update public.wallet_cards_1076 set revoked_at=clock_timestamp() where id=old_card.id; end if;
  if p_new_digest is not null then
   insert into public.wallet_cards_1076(workspace_id,scope_id,identity_id,program_id,provider,reference_digest,replaces_id)
    values(p_workspace,p_scope,s.identity_id,p_program,p_provider,p_new_digest,old_card.id) returning id into replacement;
  else replacement:=old_card.id; end if;
  if s.expires_at<=clock_timestamp() then raise exception 'session expired'; end if;
 exception when unique_violation or raise_exception then return null;
 end;
 return replacement;
end $$;
revoke all on function public.wallet_replace_1076(text,uuid,text,uuid,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.wallet_replace_1076(text,uuid,text,uuid,text,text,text) to service_role;
commit;
