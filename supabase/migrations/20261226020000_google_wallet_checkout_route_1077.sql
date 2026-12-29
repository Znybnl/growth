begin;
set local search_path=pg_catalog,public;
-- Dedicated validator commits this existing per-operator counter separately
-- before proof verification so denied attempts survive validation rollback.
create function public.google_checkout_attempt_1077(p_auth uuid) returns boolean language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare v public.loyalty_checkout_limits_1062%rowtype;
begin
 if p_auth is null then return false; end if;
 insert into public.loyalty_checkout_limits_1062(auth_user_id,started_at,attempts) values(p_auth,clock_timestamp(),1)
 on conflict(auth_user_id) do update set
 started_at=case when loyalty_checkout_limits_1062.started_at<=clock_timestamp()-interval '1 minute' then clock_timestamp() else loyalty_checkout_limits_1062.started_at end,
 attempts=case when loyalty_checkout_limits_1062.started_at<=clock_timestamp()-interval '1 minute' then 1 else least(loyalty_checkout_limits_1062.attempts+1,61) end returning * into v;
 return v.attempts<=60;
end $$;
revoke all on function public.google_checkout_attempt_1077(uuid) from public,anon,authenticated,service_role,okado_google_validator_1077;
grant execute on function public.google_checkout_attempt_1077(uuid) to okado_google_validator_1077;

-- Contexts are provider-neutral on the wire. This server-only lookup applies
-- the common scoped authorization again before selecting the flag.
create function public.wallet_checkout_provider_1077(p_auth uuid,p_workspace text,p_site text,p_context text) returns text language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare c public.wallet_checkout_contexts_1076%rowtype; w public.wallet_cards_1076%rowtype;
begin
 select * into c from public.wallet_checkout_contexts_1076 where digest=p_context and auth_user_id=p_auth and workspace_id=p_workspace and location_id=p_site and expires_at>clock_timestamp(); if not found then return null; end if;
 select * into w from public.wallet_cards_1076 where id=c.card_id and revoked_at is null; if not found then return null; end if;
 if public.wallet_resolve_checkout_1076(p_auth,p_workspace,p_site,c.scope_id,c.program_id,w.provider,w.reference_digest) is null then return null; end if;
 perform 1 from public.wallet_checkout_contexts_1076 where digest=p_context and expires_at>clock_timestamp() for share; if not found then return null; end if;
 return w.provider;
end $$;
revoke all on function public.wallet_checkout_provider_1077(uuid,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.wallet_checkout_provider_1077(uuid,text,text,text) to service_role;
commit;
