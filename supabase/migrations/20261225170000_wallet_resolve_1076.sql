begin;
set local search_path=pg_catalog,public;
-- Internal only. Caller must hold the P1-13 scope lock and authorize the actor.
create function public.wallet_locked_projection_1076(p_workspace text,p_scope uuid,p_program uuid,p_provider text,p_digest text,p_identity uuid,p_require_active boolean)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare w public.wallet_cards_1076%rowtype; contact uuid; snapshot jsonb;
begin
 if p_workspace is null or p_scope is null or p_program is null or p_provider is null or p_provider not in ('apple','google') or p_digest is null or p_digest !~ '^[0-9a-f]{64}$' or p_require_active is null then return null; end if;
 select * into w from public.wallet_cards_1076 where workspace_id=p_workspace and scope_id=p_scope and program_id=p_program and provider=p_provider and reference_digest=p_digest and revoked_at is null for share;
 if not found or (p_identity is not null and w.identity_id<>p_identity) then return null; end if;
 if public.loyalty_identity_restricted_1066(p_workspace,p_scope,w.identity_id) then return null; end if;
 select contact_id into contact from public.loyalty_identity_contacts_1058 where workspace_id=p_workspace and scope_id=p_scope and identity_id=w.identity_id for share;
 if not found then return null; end if;
 perform 1 from public.loyalty_programs_1051 p where p.workspace_id=p_workspace and p.scope_id=p_scope and p.id=p_program
   and (p.active or (not p_require_active and exists(select 1 from public.loyalty_cycles_1051 c where c.workspace_id=p_workspace and c.scope_id=p_scope and c.program_id=p_program and c.contact_id=contact))) for share;
 if not found then return null; end if;
 snapshot:=public.wallet_projection_1076(w.id);
 if snapshot is null then return null; end if;
 return jsonb_build_object('cardId',w.id,'identityId',w.identity_id,'projection',snapshot);
end $$;
revoke all on function public.wallet_locked_projection_1076(text,uuid,uuid,text,text,uuid,boolean) from public,anon,authenticated,service_role;

-- Customer/provider read: the verified P1-07 session must belong to this card.
create function public.wallet_read_1076(p_workspace text,p_scope uuid,p_program uuid,p_provider text,p_digest text,p_session_digest text)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare s public.loyalty_sessions%rowtype; result jsonb;
begin
 if p_workspace is null or p_scope is null or p_session_digest is null or p_session_digest !~ '^[0-9a-f]{64}$' then return null; end if;
 select * into s from public.loyalty_sessions where workspace_id=p_workspace and scope_id=p_scope and token_digest=p_session_digest and revoked_at is null and expires_at>clock_timestamp() for share;
 if not found then return null; end if;
 if not public.loyalty_pilot_public_scope_1066(p_scope,true) then return null; end if;
 result:=public.wallet_locked_projection_1076(p_workspace,p_scope,p_program,p_provider,p_digest,s.identity_id,false);
 if s.expires_at<=clock_timestamp() or result is null then return null; end if;
 return result->'projection';
end $$;
revoke all on function public.wallet_read_1076(text,uuid,uuid,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.wallet_read_1076(text,uuid,uuid,text,text,text) to service_role;

-- Checkout: the server must first authenticate p_auth and validate the
-- provider-specific presentation proof; this RPC is not a TOTP validator.
create function public.wallet_resolve_checkout_1076(p_auth uuid,p_workspace text,p_location text,p_scope uuid,p_program uuid,p_provider text,p_digest text)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare meta jsonb; actor text; result jsonb;
begin
 if p_auth is null or p_workspace is null or p_location is null or p_scope is null or p_program is null then return null; end if;
 select raw_app_meta_data into meta from auth.users where id=p_auth for share;
 if not found then return null; end if;
 actor:=nullif(meta->>'merchant_user_id','');
 if actor is null then select merchant_user_id into actor from public.merchant_team_auth_links where auth_user_id=p_auth for share; if not found then return null; end if; end if;
 if not public.loyalty_checkout_access_1062(actor,p_workspace,p_location,p_scope) then return null; end if;
 perform 1 from public.loyalty_program_sites_1051 where workspace_id=p_workspace and scope_id=p_scope and program_id=p_program and location_id=p_location and active and selected for share;
 if not found then return null; end if;
 result:=public.wallet_locked_projection_1076(p_workspace,p_scope,p_program,p_provider,p_digest,null,true);
 if result is null or not public.loyalty_checkout_access_1062(actor,p_workspace,p_location,p_scope) then return null; end if;
 return result;
end $$;
revoke all on function public.wallet_resolve_checkout_1076(uuid,text,text,uuid,uuid,text,text) from public,anon,authenticated,service_role;
grant execute on function public.wallet_resolve_checkout_1076(uuid,text,text,uuid,uuid,text,text) to service_role;
commit;
