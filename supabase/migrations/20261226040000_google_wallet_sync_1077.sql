begin;
set local search_path=pg_catalog,public;
-- Server-only lookup of a live common lease; no second queue or ledger.
create function public.google_wallet_sync_state_1077(p_card uuid,p_version bigint)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare w public.wallet_cards_1076%rowtype; j public.wallet_sync_jobs_1076%rowtype; m public.google_wallet_material_1077%rowtype; brand jsonb; revoked boolean;
begin
 if p_card is null or p_version is null or p_version<1 then return null; end if;
 select * into w from public.wallet_cards_1076 where id=p_card and provider='google' for share;
 if not found then return null; end if;
 select * into j from public.wallet_sync_jobs_1076 where card_id=p_card and version=p_version and lease_version=p_version and lease_until>clock_timestamp() for share;
 if not found then return null; end if;
 revoked:=w.revoked_at is not null or public.loyalty_identity_restricted_1066(w.workspace_id,w.scope_id,w.identity_id);
 if revoked then return jsonb_build_object('cardId',w.id,'referenceDigest',w.reference_digest,'revoked',true); end if;
 select * into m from public.google_wallet_material_1077 where card_id=w.id for share;
 if not found then return null; end if;
 select jsonb_build_object('merchantId',min(merchant.id),'name',min(merchant.company_name),'logoUrl',min(merchant.logo_url)) into brand
 from public.loyalty_program_sites_1051 ps
 join public.merchants merchant on merchant.workspace_id=ps.workspace_id and merchant.id=ps.location_id and merchant.location_status='active'
 join public.customer_scope_locations sl on sl.workspace_id=ps.workspace_id and sl.scope_id=ps.scope_id and sl.location_id=ps.location_id and sl.valid_from<=clock_timestamp() and (sl.valid_until is null or sl.valid_until>clock_timestamp())
 where ps.workspace_id=w.workspace_id and ps.scope_id=w.scope_id and ps.program_id=w.program_id and ps.active and ps.selected
 having count(*)>0 and count(merchant.logo_url)=count(*) and count(merchant.company_name)=count(*) and count(distinct merchant.logo_url)=1 and count(distinct merchant.company_name)=1;
 return jsonb_build_object('cardId',w.id,'workspace',w.workspace_id,'scope',w.scope_id,'program',w.program_id,'referenceDigest',w.reference_digest,'revoked',false,
 'version',m.key_version,'encryptedReference',m.encrypted_reference,'encryptedSecret',m.encrypted_secret,'brand',brand,'projection',public.wallet_projection_1076(w.id));
end $$;
revoke all on function public.google_wallet_sync_state_1077(uuid,bigint) from public,anon,authenticated,service_role;
grant execute on function public.google_wallet_sync_state_1077(uuid,bigint) to service_role;
commit;
