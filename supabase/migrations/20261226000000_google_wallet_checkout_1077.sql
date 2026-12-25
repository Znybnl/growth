begin;
set local search_path=pg_catalog,public;
-- Only a separately provisioned server login may be granted membership later.
do $$ begin if exists(select 1 from pg_roles where rolname='okado_google_validator_1077') then raise exception 'Validator role already exists'; end if; end $$;
create role okado_google_validator_1077 nologin noinherit;
grant usage on schema public to okado_google_validator_1077;
-- Changing validation material requires a new association and revokes existing contexts.
create function public.google_wallet_material_immutable_1077() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 if new.key_version is distinct from old.key_version or new.encrypted_reference is distinct from old.encrypted_reference or new.encrypted_secret is distinct from old.encrypted_secret or new.card_id is distinct from old.card_id then
  raise exception 'Wallet material is immutable' using errcode='23514';
 end if;
 return new;
end $$;
revoke all on function public.google_wallet_material_immutable_1077() from public,anon,authenticated,service_role,okado_google_validator_1077;
create trigger google_wallet_material_immutable_1077 before update on public.google_wallet_material_1077 for each row execute function public.google_wallet_material_immutable_1077();
create table public.google_wallet_presentation_claims_1077 (
 card_id uuid not null references public.wallet_cards_1076(id) on delete restrict,
 step bigint not null check(step>=0), valid_until bigint not null, material_version text not null, auth_user_id uuid not null, location_id text not null,
 primary key(card_id,step)
);
create table public.google_wallet_context_claims_1077 (
 context_digest text primary key references public.wallet_checkout_contexts_1076(digest) on delete restrict,
 card_id uuid not null, step bigint not null,
 foreign key(card_id,step) references public.google_wallet_presentation_claims_1077(card_id,step) on delete restrict
);
alter table public.google_wallet_context_claims_1077 enable row level security;
revoke all on public.google_wallet_context_claims_1077 from public,anon,authenticated,service_role,okado_google_validator_1077;
alter table public.google_wallet_presentation_claims_1077 enable row level security;
revoke all on public.google_wallet_presentation_claims_1077 from public,anon,authenticated,service_role,okado_google_validator_1077;

-- Called only in the validator's transaction. No plaintext secret enters SQL.
create function public.google_checkout_lock_1077(p_auth uuid,p_workspace text,p_site text,p_scope uuid,p_digest text)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare w public.wallet_cards_1076%rowtype; m public.google_wallet_material_1077%rowtype;
begin
 if p_digest is null or p_digest !~ '^[0-9a-f]{64}$' then return null; end if;
 if p_auth is null then return null; end if;
 insert into public.loyalty_checkout_limits_1062(auth_user_id,started_at,attempts) values(p_auth,clock_timestamp(),1) on conflict(auth_user_id) do nothing;
 perform 1 from public.loyalty_checkout_limits_1062 where auth_user_id=p_auth for update;
 select * into w from public.wallet_cards_1076 where workspace_id=p_workspace and scope_id=p_scope and provider='google' and reference_digest=p_digest and revoked_at is null;
 if not found or public.wallet_resolve_checkout_1076(p_auth,p_workspace,p_site,p_scope,w.program_id,'google',p_digest) is null then return null; end if;
 select * into m from public.google_wallet_material_1077 where card_id=w.id for share;
 if not found then return null; end if;
 return jsonb_build_object('cardId',w.id,'program',w.program_id,'version',m.key_version,'referenceDigest',w.reference_digest,'encryptedReference',m.encrypted_reference,'encryptedSecret',m.encrypted_secret,'nowSeconds',floor(extract(epoch from clock_timestamp()))::bigint);
end $$;
revoke all on function public.google_checkout_lock_1077(uuid,text,text,uuid,text) from public,anon,authenticated,service_role,okado_google_validator_1077;
grant execute on function public.google_checkout_lock_1077(uuid,text,text,uuid,text) to okado_google_validator_1077;

-- The dedicated validator role is the trusted boundary: only its server code
-- may invoke this after decrypting and validating the code in this transaction.
create function public.google_checkout_claim_1077(p_auth uuid,p_workspace text,p_site text,p_scope uuid,p_program uuid,p_card uuid,p_digest text,p_version text,p_cipher text,p_step bigint,p_from bigint,p_until bigint,p_context text)
returns boolean language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare resolved jsonb; accepted boolean;
begin
 if p_step is null or p_step<0 or p_from is null or p_until is null or p_until<p_from or p_context is null or p_context !~ '^[0-9a-f]{64}$' or floor(extract(epoch from clock_timestamp()))::bigint not between p_from and p_until then return false; end if;
 if p_auth is null then return false; end if;
 insert into public.loyalty_checkout_limits_1062(auth_user_id,started_at,attempts) values(p_auth,clock_timestamp(),1) on conflict(auth_user_id) do nothing;
 perform 1 from public.loyalty_checkout_limits_1062 where auth_user_id=p_auth for update;
 resolved:=public.wallet_resolve_checkout_1076(p_auth,p_workspace,p_site,p_scope,p_program,'google',p_digest);
 if resolved is null or resolved->>'cardId'<>p_card::text then return false; end if;
 perform 1 from public.google_wallet_material_1077 where card_id=p_card and key_version=p_version and encrypted_secret=p_cipher for share; if not found then return false; end if;
 begin
  delete from public.google_wallet_presentation_claims_1077 q where q.card_id=p_card and q.valid_until<floor(extract(epoch from clock_timestamp()))::bigint and not exists(select 1 from public.google_wallet_context_claims_1077 l where l.card_id=q.card_id and l.step=q.step);
  insert into public.google_wallet_presentation_claims_1077(card_id,step,valid_until,material_version,auth_user_id,location_id) values(p_card,p_step,p_until,p_version,p_auth,p_site)
   on conflict(card_id,step) do update set valid_until=greatest(google_wallet_presentation_claims_1077.valid_until,excluded.valid_until) where google_wallet_presentation_claims_1077.auth_user_id=excluded.auth_user_id and google_wallet_presentation_claims_1077.location_id=excluded.location_id and google_wallet_presentation_claims_1077.material_version=excluded.material_version returning true into accepted;
  if not coalesce(accepted,false) then raise exception 'presentation denied'; end if;
  if not public.wallet_checkout_begin_verified_1076(p_auth,p_workspace,p_site,p_scope,p_program,'google',p_digest,p_context,300) then raise exception 'presentation denied'; end if;
  insert into public.google_wallet_context_claims_1077(context_digest,card_id,step) values(p_context,p_card,p_step) on conflict(context_digest) do nothing;
  if not exists(select 1 from public.google_wallet_context_claims_1077 where context_digest=p_context and card_id=p_card and step=p_step) then raise exception 'presentation denied'; end if;
 exception when raise_exception then return false; end;
 return true;
end $$;
revoke all on function public.google_checkout_claim_1077(uuid,text,text,uuid,uuid,uuid,text,text,text,bigint,bigint,bigint,text) from public,anon,authenticated,service_role,okado_google_validator_1077;
grant execute on function public.google_checkout_claim_1077(uuid,text,text,uuid,uuid,uuid,text,text,text,bigint,bigint,bigint,text) to okado_google_validator_1077;

-- Context-secret retry, scoped to the same authenticated operator and site.
create function public.google_checkout_resume_1077(p_auth uuid,p_workspace text,p_site text,p_scope uuid,p_digest text,p_context text)
returns boolean language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare c public.wallet_checkout_contexts_1076%rowtype; w public.wallet_cards_1076%rowtype;
begin
 if p_auth is null then return false; end if;
 insert into public.loyalty_checkout_limits_1062(auth_user_id,started_at,attempts) values(p_auth,clock_timestamp(),1) on conflict(auth_user_id) do nothing;
 perform 1 from public.loyalty_checkout_limits_1062 where auth_user_id=p_auth for update;
 select * into c from public.wallet_checkout_contexts_1076 where digest=p_context and auth_user_id=p_auth and workspace_id=p_workspace and location_id=p_site and scope_id=p_scope and expires_at>clock_timestamp(); if not found then return false; end if;
 select * into w from public.wallet_cards_1076 where id=c.card_id and provider='google' and reference_digest=p_digest and revoked_at is null; if not found then return false; end if;
 if not exists(select 1 from public.google_wallet_context_claims_1077 l join public.google_wallet_presentation_claims_1077 q on q.card_id=l.card_id and q.step=l.step join public.google_wallet_material_1077 m on m.card_id=q.card_id and m.key_version=q.material_version where l.context_digest=p_context and l.card_id=w.id and q.auth_user_id=p_auth and q.location_id=p_site) then return false; end if;
 if public.wallet_resolve_checkout_1076(p_auth,p_workspace,p_site,c.scope_id,c.program_id,'google',w.reference_digest) is null then return false; end if;
 perform 1 from public.wallet_checkout_contexts_1076 where digest=p_context and expires_at>clock_timestamp() for share;
 return found;
end $$;
revoke all on function public.google_checkout_resume_1077(uuid,text,text,uuid,text,text) from public,anon,authenticated,service_role,okado_google_validator_1077;
grant execute on function public.google_checkout_resume_1077(uuid,text,text,uuid,text,text) to okado_google_validator_1077;
-- PUBLIC grants are inherited by every role. Fail closed if they would make
-- this validator able to read or mutate unrelated tables or call another
-- privileged SECURITY DEFINER function. Never alter unrelated grants here.
do $$ begin
 if exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname not in ('pg_catalog','information_schema') and n.nspname not like 'pg_%' and has_schema_privilege('okado_google_validator_1077',n.oid,'USAGE') and c.relkind in ('r','p','v','m','f')
  and has_table_privilege('okado_google_validator_1077',c.oid,'SELECT,INSERT,UPDATE,DELETE')) then
  raise exception 'Validator inherits public table privileges';
 end if;
 if exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname not in ('pg_catalog','information_schema') and n.nspname not like 'pg_%' and has_schema_privilege('okado_google_validator_1077',n.oid,'USAGE') and p.prosecdef and not (n.nspname='public' and p.proname in ('google_checkout_lock_1077','google_checkout_claim_1077','google_checkout_resume_1077'))
  and has_function_privilege('okado_google_validator_1077',p.oid,'EXECUTE')) then
  raise exception 'Validator inherits privileged function access';
 end if;
end $$;
commit;
