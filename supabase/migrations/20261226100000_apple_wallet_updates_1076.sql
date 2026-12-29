begin;
set local search_path=pg_catalog,public;

-- Service credentials are derived from a server-only key. The key version is
-- immutable for the life of a pass; neither the key nor the token is stored.
create table public.apple_wallet_service_passes_1076 (
 card_id uuid primary key references public.wallet_cards_1076(id) on delete restrict,
 key_version text not null check(key_version ~ '^[A-Za-z0-9_-]{1,32}$'),
 revision bigint not null check(revision > 0),
 updated_at timestamptz not null default clock_timestamp()
);
create table public.apple_wallet_update_clock_1076 (singleton boolean primary key default true check(singleton), revision bigint not null check(revision >= 0));
insert into public.apple_wallet_update_clock_1076 values(true,0);
-- Only keyed digests of device identifiers and encrypted APNs tokens are kept.
create table public.apple_wallet_registrations_1076 (
 card_id uuid not null references public.apple_wallet_service_passes_1076(card_id) on delete restrict,
 device_digest text not null check(device_digest ~ '^[0-9a-f]{64}$'),
 push_key_version text not null check(push_key_version ~ '^[A-Za-z0-9_-]{1,32}$'),
 push_ciphertext text not null check(length(push_ciphertext) between 40 and 2048 and push_ciphertext ~ '^[A-Za-z0-9_-]+$'),
 created_at timestamptz not null default clock_timestamp(),
 primary key(card_id,device_digest)
);
alter table public.apple_wallet_service_passes_1076 enable row level security;
alter table public.apple_wallet_update_clock_1076 enable row level security;
alter table public.apple_wallet_registrations_1076 enable row level security;
revoke all on public.apple_wallet_service_passes_1076,public.apple_wallet_update_clock_1076,public.apple_wallet_registrations_1076 from public,anon,authenticated,service_role;

-- Updating this single row serializes revision allocation until commit. A
-- sequence alone can expose out-of-order commits and lose an update cursor.
create function public.apple_wallet_next_revision_1076() returns bigint language sql volatile security definer set search_path=pg_catalog,public as $$
 update public.apple_wallet_update_clock_1076 set revision=revision+1 where singleton returning revision
$$;
revoke all on function public.apple_wallet_next_revision_1076() from public,anon,authenticated,service_role;

create function public.apple_wallet_mark_update_1076() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 if tg_op='INSERT' or new.version is distinct from old.version then
  update public.apple_wallet_service_passes_1076 set revision=public.apple_wallet_next_revision_1076(),updated_at=clock_timestamp() where card_id=new.card_id;
 end if;
 return new;
end $$;
revoke all on function public.apple_wallet_mark_update_1076() from public,anon,authenticated,service_role;
create trigger apple_wallet_mark_update_1076 after insert or update of version on public.wallet_sync_jobs_1076 for each row execute function public.apple_wallet_mark_update_1076();

create function public.apple_wallet_service_ensure_1076(p_card uuid,p_key_version text) returns text language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare v_version text; w public.wallet_cards_1076%rowtype;
begin
 if p_card is null or p_key_version is null or p_key_version !~ '^[A-Za-z0-9_-]{1,32}$' then return null; end if;
 select * into w from public.wallet_cards_1076 where id=p_card and provider='apple';
 if not found or not public.loyalty_pilot_public_scope_1066(w.scope_id,true) then return null; end if;
 select c.* into w from public.wallet_cards_1076 c join public.apple_wallet_references_1076 r on r.card_id=c.id
  where c.id=p_card and c.provider='apple' and c.revoked_at is null for share of c;
 if not found then return null; end if;
 if public.loyalty_identity_restricted_1066(w.workspace_id,w.scope_id,w.identity_id) then return null; end if;
 select key_version into v_version from public.apple_wallet_service_passes_1076 where card_id=p_card;
 if found then return v_version; end if;
 insert into public.apple_wallet_service_passes_1076(card_id,key_version,revision) values(p_card,p_key_version,public.apple_wallet_next_revision_1076())
 on conflict(card_id) do nothing;
 select key_version into v_version from public.apple_wallet_service_passes_1076 where card_id=p_card;
 return v_version;
end $$;

-- Called only by the trusted server, after verifying the ApplePass MAC. The
-- database rechecks live card state, pilot and P1-13 identity restriction.
create function public.apple_wallet_service_read_1076(p_card uuid) returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare w public.wallet_cards_1076%rowtype; a public.apple_wallet_service_passes_1076%rowtype; r public.apple_wallet_references_1076%rowtype; projection jsonb; brand record;
begin
 select * into w from public.wallet_cards_1076 where id=p_card and provider='apple';
 if not found or not public.loyalty_pilot_public_scope_1066(w.scope_id,true) then return null; end if;
 select * into w from public.wallet_cards_1076 where id=p_card and provider='apple' and revoked_at is null for share;
 if not found or public.loyalty_identity_restricted_1066(w.workspace_id,w.scope_id,w.identity_id) then return null; end if;
 select * into a from public.apple_wallet_service_passes_1076 where card_id=w.id for share;
 if not found then return null; end if;
 select * into r from public.apple_wallet_references_1076 where card_id=w.id for share;
 if not found then return null; end if;
 projection:=public.wallet_locked_projection_1076(w.workspace_id,w.scope_id,w.program_id,'apple',w.reference_digest,w.identity_id,false);
 if projection is null then return null; end if;
 select min(m.id) merchant_id,min(m.company_name) name,min(m.logo_url) logo_url into brand
 from public.loyalty_program_sites_1051 ps join public.merchants m on m.workspace_id=ps.workspace_id and m.id=ps.location_id and m.location_status='active'
 join public.customer_scope_locations sl on sl.workspace_id=ps.workspace_id and sl.scope_id=ps.scope_id and sl.location_id=ps.location_id and sl.valid_from<=clock_timestamp() and (sl.valid_until is null or sl.valid_until>clock_timestamp())
 where ps.workspace_id=w.workspace_id and ps.scope_id=w.scope_id and ps.program_id=w.program_id and ps.active and ps.selected
 having count(*)>0 and count(m.logo_url)=count(*) and count(m.company_name)=count(*) and count(distinct m.logo_url)=1 and count(distinct m.company_name)=1;
 if not found then return null; end if;
 return jsonb_build_object('cardId',w.id,'workspaceId',w.workspace_id,'scopeId',w.scope_id,'programId',w.program_id,'referenceDigest',w.reference_digest,'referenceKeyVersion',r.key_version,'referenceCiphertext',r.ciphertext,'serviceKeyVersion',a.key_version,'revision',a.revision::text,'updatedAt',a.updated_at,'projection',projection->'projection','merchantId',brand.merchant_id,'name',brand.name,'logoUrl',brand.logo_url);
end $$;

create function public.apple_wallet_registration_1076(p_card uuid,p_device text,p_version text,p_ciphertext text,p_delete boolean) returns integer language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare existed boolean;
begin
 if p_card is null or p_device is null or p_device !~ '^[0-9a-f]{64}$' or p_delete is null then return 0; end if;
 -- Unregistration remains possible after revocation, but only with the
 -- original card's verified service-key version. It cannot reactivate a card.
 if p_delete then
  if p_version is null or not exists(select 1 from public.apple_wallet_service_passes_1076 where card_id=p_card and key_version=p_version) then return 0; end if;
  delete from public.apple_wallet_registrations_1076 where card_id=p_card and device_digest=p_device; return 1;
 end if;
 if public.apple_wallet_service_read_1076(p_card) is null then return 0; end if;
 if p_version is null or p_version !~ '^[A-Za-z0-9_-]{1,32}$' or p_ciphertext is null or length(p_ciphertext) not between 40 and 2048 or p_ciphertext !~ '^[A-Za-z0-9_-]+$' then return 0; end if;
 perform 1 from public.apple_wallet_service_passes_1076 where card_id=p_card for update;
 select exists(select 1 from public.apple_wallet_registrations_1076 where card_id=p_card and device_digest=p_device) into existed;
 insert into public.apple_wallet_registrations_1076(card_id,device_digest,push_key_version,push_ciphertext) values(p_card,p_device,p_version,p_ciphertext)
 on conflict(card_id,device_digest) do update set push_key_version=excluded.push_key_version,push_ciphertext=excluded.push_ciphertext;
 if not existed then update public.apple_wallet_service_passes_1076 set revision=public.apple_wallet_next_revision_1076(),updated_at=clock_timestamp() where card_id=p_card; end if;
 return case when existed then 1 else 2 end;
end $$;

create function public.apple_wallet_changed_1076(p_device text,p_since bigint) returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare result jsonb; v_scope uuid;
begin
 if p_device is null or p_device !~ '^[0-9a-f]{64}$' or p_since is null or p_since<0 then return null; end if;
 -- One device may carry passes from several scopes. Acquire the P1-13 scope
 -- locks in deterministic order before checking their current restrictions.
 for v_scope in select distinct w.scope_id from public.apple_wallet_registrations_1076 r join public.wallet_cards_1076 w on w.id=r.card_id where r.device_digest=p_device order by w.scope_id loop
  perform public.loyalty_pilot_public_scope_1066(v_scope,true);
 end loop;
 select jsonb_build_object('serialNumbers',jsonb_agg(s.card_id order by s.card_id),'lastUpdated',max(s.revision)::text) into result
 from public.apple_wallet_registrations_1076 r join public.apple_wallet_service_passes_1076 s on s.card_id=r.card_id
 join public.wallet_cards_1076 w on w.id=s.card_id
 where r.device_digest=p_device and s.revision>p_since and w.provider='apple' and w.revoked_at is null and not public.loyalty_identity_restricted_1066(w.workspace_id,w.scope_id,w.identity_id) and public.loyalty_pilot_public_scope_1066(w.scope_id,true);
 if result->'serialNumbers'='null'::jsonb then return null; end if;
 return result;
end $$;

revoke all on function public.apple_wallet_service_ensure_1076(uuid,text),public.apple_wallet_service_read_1076(uuid),public.apple_wallet_registration_1076(uuid,text,text,text,boolean),public.apple_wallet_changed_1076(text,bigint) from public,anon,authenticated,service_role;
grant execute on function public.apple_wallet_service_ensure_1076(uuid,text),public.apple_wallet_service_read_1076(uuid),public.apple_wallet_registration_1076(uuid,text,text,text,boolean),public.apple_wallet_changed_1076(text,bigint) to service_role;
commit;
