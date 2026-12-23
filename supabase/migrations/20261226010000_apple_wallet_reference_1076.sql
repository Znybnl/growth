begin;
set local search_path=pg_catalog,public;
create table public.apple_wallet_references_1076 (
 card_id uuid primary key references public.wallet_cards_1076(id) on delete restrict,
 key_version text not null check(key_version ~ '^[A-Za-z0-9_-]{1,32}$'),
 ciphertext text not null check(ciphertext ~ '^[A-Za-z0-9_-]{95}$'),
 created_at timestamptz not null default clock_timestamp()
);
alter table public.apple_wallet_references_1076 enable row level security;
revoke all on public.apple_wallet_references_1076 from public,anon,authenticated,service_role;
create table public.apple_wallet_issue_limits_1076 (
 session_digest text primary key references public.loyalty_sessions(token_digest) on delete cascade,
 started_at timestamptz not null default clock_timestamp(),
 attempts integer not null check(attempts between 1 and 7)
);
alter table public.apple_wallet_issue_limits_1076 enable row level security;
revoke all on public.apple_wallet_issue_limits_1076 from public,anon,authenticated,service_role;

-- One transaction owns both association and encrypted material. The server
-- generates a candidate once per attempt; existing active material wins.
create function public.apple_wallet_material_1076(p_workspace text,p_scope uuid,p_session text,p_program uuid,p_digest text,p_version text,p_ciphertext text)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare s public.loyalty_sessions%rowtype; w public.wallet_cards_1076%rowtype; m public.apple_wallet_references_1076%rowtype; card uuid; projection jsonb; v_attempts integer;
begin
 if p_workspace is null or p_scope is null or p_program is null or p_session is null or p_session !~ '^[0-9a-f]{64}$'
  or p_digest is null or p_digest !~ '^[0-9a-f]{64}$' or p_version is null or p_version !~ '^[A-Za-z0-9_-]{1,32}$'
  or p_ciphertext is null or p_ciphertext !~ '^[A-Za-z0-9_-]{95}$' then return null; end if;
 select * into s from public.loyalty_sessions where token_digest=p_session and workspace_id=p_workspace and scope_id=p_scope and revoked_at is null and expires_at>clock_timestamp() for share;
 if not found or not public.loyalty_pilot_public_scope_1066(p_scope,false) then return null; end if;
 if public.loyalty_identity_restricted_1066(p_workspace,p_scope,s.identity_id) then return null; end if;
 insert into public.apple_wallet_issue_limits_1076(session_digest,started_at,attempts) values(p_session,clock_timestamp(),1)
 on conflict(session_digest) do update set
 started_at=case when apple_wallet_issue_limits_1076.started_at<=clock_timestamp()-interval '1 minute' then clock_timestamp() else apple_wallet_issue_limits_1076.started_at end,
 attempts=case when apple_wallet_issue_limits_1076.started_at<=clock_timestamp()-interval '1 minute' then 1 else least(apple_wallet_issue_limits_1076.attempts+1,7) end returning attempts into v_attempts;
 if v_attempts>6 then return null; end if;
 perform 1 from public.loyalty_identity_contacts_1058 where workspace_id=p_workspace and scope_id=p_scope and identity_id=s.identity_id for share;
 if not found then return null; end if;
 perform 1 from public.loyalty_programs_1051 where workspace_id=p_workspace and scope_id=p_scope and id=p_program and active for share;
 if not found then return null; end if;
 perform 1 from public.loyalty_program_sites_1051 where workspace_id=p_workspace and scope_id=p_scope and program_id=p_program and active and selected for share;
 if not found then return null; end if;
 begin
  select * into w from public.wallet_cards_1076 where workspace_id=p_workspace and scope_id=p_scope and identity_id=s.identity_id and program_id=p_program and provider='apple' and revoked_at is null for update;
  if not found then
   card:=public.wallet_issue_1076(p_workspace,p_scope,p_session,p_program,'apple',p_digest);
   if card is null then return null; end if;
   insert into public.apple_wallet_references_1076(card_id,key_version,ciphertext) values(card,p_version,p_ciphertext);
   select * into w from public.wallet_cards_1076 where id=card for update;
  end if;
  select * into m from public.apple_wallet_references_1076 where card_id=w.id for share;
  if not found or s.expires_at<=clock_timestamp() then raise exception 'unavailable'; end if;
  projection:=public.wallet_projection_1076(w.id);
  if projection is null then raise exception 'unavailable'; end if;
 exception when others then return null; end;
 return jsonb_build_object('cardId',w.id,'referenceDigest',w.reference_digest,'keyVersion',m.key_version,'ciphertext',m.ciphertext,'projection',projection);
end $$;
revoke all on function public.apple_wallet_material_1076(text,uuid,text,uuid,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.apple_wallet_material_1076(text,uuid,text,uuid,text,text,text) to service_role;

-- Reissuance and encrypted replacement material are committed together.
create function public.apple_wallet_reissue_1076(p_workspace text,p_scope uuid,p_session text,p_program uuid,p_old_digest text,p_new_digest text,p_version text,p_ciphertext text)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare card uuid; m public.apple_wallet_references_1076%rowtype;
begin
 if p_new_digest is null or p_new_digest !~ '^[0-9a-f]{64}$' or p_version is null or p_version !~ '^[A-Za-z0-9_-]{1,32}$' or p_ciphertext is null or p_ciphertext !~ '^[A-Za-z0-9_-]{95}$' then return null; end if;
 begin
  card:=public.wallet_replace_1076(p_workspace,p_scope,p_session,p_program,'apple',p_old_digest,p_new_digest);
  if card is null then return null; end if;
  insert into public.apple_wallet_references_1076(card_id,key_version,ciphertext) values(card,p_version,p_ciphertext) on conflict(card_id) do nothing;
  select * into m from public.apple_wallet_references_1076 where card_id=card for share;
  if not found then raise exception 'unavailable'; end if;
  return jsonb_build_object('cardId',card,'referenceDigest',p_new_digest,'keyVersion',m.key_version,'ciphertext',m.ciphertext);
 exception when others then return null; end;
end $$;
revoke all on function public.apple_wallet_reissue_1076(text,uuid,text,uuid,text,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.apple_wallet_reissue_1076(text,uuid,text,uuid,text,text,text,text) to service_role;

-- Server-only listing: resolve identity and scope from the verified P1-07
-- session. A shared program with different logos has no unambiguous brand.
create function public.apple_wallet_programs_1076(p_scope uuid,p_session text)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare s public.loyalty_sessions%rowtype; result jsonb;
begin
 if p_scope is null or p_session is null or p_session !~ '^[0-9a-f]{64}$' then return null; end if;
 select * into s from public.loyalty_sessions where token_digest=p_session and scope_id=p_scope and revoked_at is null and expires_at>clock_timestamp() for share;
 if not found or not public.loyalty_pilot_public_scope_1066(p_scope,false) then return null; end if;
 if public.loyalty_identity_restricted_1066(s.workspace_id,p_scope,s.identity_id) then return null; end if;
 perform 1 from public.loyalty_identity_contacts_1058 where workspace_id=s.workspace_id and scope_id=p_scope and identity_id=s.identity_id for share;
 if not found then return null; end if;
 select coalesce(jsonb_agg(jsonb_build_object('programId',p.id,'merchantId',b.merchant_id,'name',b.name,'logoUrl',b.logo_url) order by p.id),'[]'::jsonb) into result
 from public.loyalty_programs_1051 p
 join lateral (
   select min(m.id) merchant_id,min(m.company_name) name,min(m.logo_url) logo_url
   from public.loyalty_program_sites_1051 ps
   join public.merchants m on m.workspace_id=ps.workspace_id and m.id=ps.location_id and m.location_status='active'
   join public.customer_scope_locations sl on sl.workspace_id=ps.workspace_id and sl.scope_id=ps.scope_id and sl.location_id=ps.location_id
     and sl.valid_from<=clock_timestamp() and (sl.valid_until is null or sl.valid_until>clock_timestamp())
   where ps.workspace_id=p.workspace_id and ps.scope_id=p.scope_id and ps.program_id=p.id and ps.active and ps.selected
   having count(*)>0 and count(m.logo_url)=count(*) and count(m.company_name)=count(*) and count(distinct m.logo_url)=1 and count(distinct m.company_name)=1
 ) b on true
 where p.workspace_id=s.workspace_id and p.scope_id=p_scope and p.active;
 if s.expires_at<=clock_timestamp() then return null; end if;
 return result;
end $$;
revoke all on function public.apple_wallet_programs_1076(uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.apple_wallet_programs_1076(uuid,text) to service_role;
commit;
