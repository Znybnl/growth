begin;
set local search_path=pg_catalog,public;
-- Provider material extends a common association; it never stores a balance.
alter table public.wallet_cards_1076 add constraint wallet_google_material_scope_1077 unique(id,workspace_id,scope_id,program_id,provider);
create table public.google_wallet_material_1077 (
 card_id uuid primary key, workspace_id text not null, scope_id uuid not null, program_id uuid not null,
 provider text not null default 'google' check(provider='google'),
 key_version text not null check(key_version ~ '^[A-Za-z0-9_-]{1,32}$'),
 encrypted_reference text not null check(encrypted_reference ~ '^[A-Za-z0-9_-]{80}$'),
 encrypted_secret text not null check(encrypted_secret ~ '^[A-Za-z0-9_-]{80}$'),
 foreign key(card_id,workspace_id,scope_id,program_id,provider) references public.wallet_cards_1076(id,workspace_id,scope_id,program_id,provider) on delete restrict
);
alter table public.google_wallet_material_1077 enable row level security;
revoke all on public.google_wallet_material_1077 from public,anon,authenticated,service_role;

-- Caller is a trusted server and must enforce feature flags. Existing material
-- always wins on retry; it is never overwritten by a repeated request.
create function public.google_wallet_issue_1077(p_workspace text,p_scope uuid,p_session_digest text,p_program uuid,p_digest text,p_key_version text,p_reference text,p_secret text)
returns uuid language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare card uuid;
begin
 if p_key_version is null or p_key_version !~ '^[A-Za-z0-9_-]{1,32}$' or p_reference is null or p_reference !~ '^[A-Za-z0-9_-]{80}$' or p_secret is null or p_secret !~ '^[A-Za-z0-9_-]{80}$' then return null; end if;
 card:=public.wallet_issue_1076(p_workspace,p_scope,p_session_digest,p_program,'google',p_digest);
 if card is null then return null; end if;
 insert into public.google_wallet_material_1077(card_id,workspace_id,scope_id,program_id,key_version,encrypted_reference,encrypted_secret)
 values(card,p_workspace,p_scope,p_program,p_key_version,p_reference,p_secret) on conflict(card_id) do nothing;
 return card;
end $$;
revoke all on function public.google_wallet_issue_1077(text,uuid,text,uuid,text,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.google_wallet_issue_1077(text,uuid,text,uuid,text,text,text,text) to service_role;

create function public.google_wallet_replace_1077(p_workspace text,p_scope uuid,p_session_digest text,p_program uuid,p_old_digest text,p_new_digest text,p_key_version text,p_reference text,p_secret text)
returns uuid language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare card uuid; old_card uuid;
begin
 if p_new_digest is not null and (p_key_version is null or p_key_version !~ '^[A-Za-z0-9_-]{1,32}$' or p_reference is null or p_reference !~ '^[A-Za-z0-9_-]{80}$' or p_secret is null or p_secret !~ '^[A-Za-z0-9_-]{80}$') then return null; end if;
 card:=public.wallet_replace_1076(p_workspace,p_scope,p_session_digest,p_program,'google',p_old_digest,p_new_digest);
 if card is null then return null; end if;
 select id into old_card from public.wallet_cards_1076 where workspace_id=p_workspace and scope_id=p_scope and program_id=p_program and provider='google' and reference_digest=p_old_digest;
 delete from public.google_wallet_material_1077 where card_id=old_card;
 if p_new_digest is not null then
  insert into public.google_wallet_material_1077(card_id,workspace_id,scope_id,program_id,key_version,encrypted_reference,encrypted_secret)
  values(card,p_workspace,p_scope,p_program,p_key_version,p_reference,p_secret) on conflict(card_id) do nothing;
 end if;
 return card;
end $$;
revoke all on function public.google_wallet_replace_1077(text,uuid,text,uuid,text,text,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.google_wallet_replace_1077(text,uuid,text,uuid,text,text,text,text,text) to service_role;
create function public.google_wallet_material_read_1077(p_workspace text,p_scope uuid,p_session_digest text,p_program uuid,p_digest text)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare result jsonb;
begin
 if public.wallet_read_1076(p_workspace,p_scope,p_program,'google',p_digest,p_session_digest) is null then return null; end if;
 select jsonb_build_object('version',m.key_version,'referenceDigest',w.reference_digest,'encryptedReference',m.encrypted_reference,'encryptedSecret',m.encrypted_secret) into result
 from public.wallet_cards_1076 w join public.google_wallet_material_1077 m on m.card_id=w.id
 where w.workspace_id=p_workspace and w.scope_id=p_scope and w.program_id=p_program and w.provider='google' and w.reference_digest=p_digest and w.revoked_at is null for share of w;
 return result;
end $$;
revoke all on function public.google_wallet_material_read_1077(text,uuid,text,uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.google_wallet_material_read_1077(text,uuid,text,uuid,text) to service_role;
commit;
