begin;
set local search_path=pg_catalog,public;
create table public.wallet_reconcile_control_1076 (
 singleton boolean primary key default true check(singleton),
 cursor uuid,
 next_run_at timestamptz not null default clock_timestamp(),
 cycles bigint not null default 0 check(cycles>=0)
);
insert into public.wallet_reconcile_control_1076(singleton) values(true);
alter table public.wallet_reconcile_control_1076 enable row level security;
revoke all on public.wallet_reconcile_control_1076 from public,anon,authenticated,service_role;

-- Cursor advancement and enqueueing are one transaction. Competing scheduled
-- invocations skip the locked control row rather than duplicate a page.
create function public.wallet_reconcile_tick_1076(p_limit integer) returns text
language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare state public.wallet_reconcile_control_1076%rowtype; last_card uuid;
begin
 if p_limit is null or p_limit not between 1 and 200 then return 'invalid'; end if;
 select * into state from public.wallet_reconcile_control_1076 where singleton and next_run_at<=clock_timestamp() for update skip locked;
 if not found then return 'idle'; end if;
 last_card:=public.wallet_sync_reconcile_1076(state.cursor,p_limit);
 if last_card is null then
  update public.wallet_reconcile_control_1076 set cursor=null,next_run_at=clock_timestamp()+interval '1 day',cycles=cycles+1 where singleton;
  return 'complete';
 end if;
 update public.wallet_reconcile_control_1076 set cursor=last_card where singleton;
 return 'page';
end $$;

-- Aggregate operational data only: never return identities or provider tokens.
create function public.wallet_sync_stats_1076() returns jsonb
language sql stable security definer set search_path=pg_catalog,public as $$
 select jsonb_build_object('pending',count(*) filter(where version>completed_version),
  'retrying',count(*) filter(where version>completed_version and attempts>0),
  'leased',count(*) filter(where version>completed_version and lease_until>clock_timestamp()),
  'oldestDueSeconds',coalesce(greatest(0,extract(epoch from clock_timestamp()-min(next_attempt_at) filter(where version>completed_version)))::bigint,0))
 from public.wallet_sync_jobs_1076
$$;

-- Separate claims avoid starving one provider when the other is disabled or
-- failing. This uses the same durable queue and lease fencing as P1-15A.3.
create function public.wallet_sync_claim_provider_1076(p_lease_seconds integer,p_provider text) returns jsonb
language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare j public.wallet_sync_jobs_1076%rowtype; w public.wallet_cards_1076%rowtype; token uuid;
begin
 if p_lease_seconds is null or p_lease_seconds not between 10 and 300 or p_provider is null or p_provider not in ('apple','google') then return null; end if;
 select q.* into j from public.wallet_sync_jobs_1076 q join public.wallet_cards_1076 c on c.id=q.card_id
  where c.provider=p_provider and q.version>q.completed_version and q.next_attempt_at<=clock_timestamp() and (q.lease_until is null or q.lease_until<=clock_timestamp())
  order by q.next_attempt_at,q.card_id for update of q skip locked limit 1;
 if not found then return null; end if;
 select * into w from public.wallet_cards_1076 where id=j.card_id;
 if not found then return null; end if;
 token:=gen_random_uuid();
 update public.wallet_sync_jobs_1076 set lease_id=token,lease_until=clock_timestamp()+make_interval(secs=>p_lease_seconds),lease_version=j.version where card_id=j.card_id;
 return jsonb_build_object('cardId',w.id,'provider',w.provider,'version',j.version::text,'leaseId',token,
  'revoked',w.revoked_at is not null or public.loyalty_identity_restricted_1066(w.workspace_id,w.scope_id,w.identity_id),
  'projection',case when w.revoked_at is null and not public.loyalty_identity_restricted_1066(w.workspace_id,w.scope_id,w.identity_id) then public.wallet_projection_1076(w.id) else null end);
end $$;
revoke all on function public.wallet_reconcile_tick_1076(integer),public.wallet_sync_stats_1076(),public.wallet_sync_claim_provider_1076(integer,text) from public,anon,authenticated,service_role;
grant execute on function public.wallet_reconcile_tick_1076(integer),public.wallet_sync_stats_1076(),public.wallet_sync_claim_provider_1076(integer,text) to service_role;
commit;
