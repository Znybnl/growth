begin;
set local search_path=pg_catalog,public;

-- Transactional coalescing outbox. The ledger remains authoritative.
create table public.wallet_sync_jobs_1076 (
 card_id uuid primary key references public.wallet_cards_1076(id) on delete restrict,
 version bigint not null default 1 check(version>0),
 completed_version bigint not null default 0 check(completed_version>=0 and completed_version<=version),
 lease_id uuid, lease_until timestamptz, lease_version bigint,
 attempts integer not null default 0 check(attempts>=0),
 next_attempt_at timestamptz not null default clock_timestamp(),
 check ((lease_id is null)=(lease_until is null) and (lease_id is null)=(lease_version is null))
);
alter table public.wallet_sync_jobs_1076 enable row level security;
revoke all on public.wallet_sync_jobs_1076 from public,anon,authenticated,service_role;

create function public.wallet_enqueue_card_1076(p_card uuid) returns void language sql volatile security definer set search_path=pg_catalog,public as $$
 insert into public.wallet_sync_jobs_1076(card_id) values(p_card)
 on conflict(card_id) do update set version=wallet_sync_jobs_1076.version+1, next_attempt_at=least(wallet_sync_jobs_1076.next_attempt_at,clock_timestamp());
$$;
revoke all on function public.wallet_enqueue_card_1076(uuid) from public,anon,authenticated,service_role;

create function public.wallet_sync_card_trigger_1076() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 if tg_op='INSERT' or new.revoked_at is distinct from old.revoked_at then perform public.wallet_enqueue_card_1076(new.id); end if;
 return new;
end $$;
revoke all on function public.wallet_sync_card_trigger_1076() from public,anon,authenticated,service_role;
create trigger wallet_sync_card_1076 after insert or update of revoked_at on public.wallet_cards_1076 for each row execute function public.wallet_sync_card_trigger_1076();

create function public.wallet_sync_ledger_trigger_1076() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
declare v_contact uuid; v_program uuid; v_card uuid;
begin
 if tg_table_name='loyalty_reward_redemptions_1062' then
  select contact_id,program_id into v_contact,v_program from public.loyalty_rewards_1051 where id=new.reward_id and workspace_id=new.workspace_id and scope_id=new.scope_id;
 else v_contact:=new.contact_id; v_program:=new.program_id; end if;
 for v_card in select w.id from public.wallet_cards_1076 w join public.loyalty_identity_contacts_1058 i on i.workspace_id=w.workspace_id and i.scope_id=w.scope_id and i.identity_id=w.identity_id
  where w.workspace_id=new.workspace_id and w.scope_id=new.scope_id and w.program_id=v_program and i.contact_id=v_contact and w.revoked_at is null order by w.id loop
  perform public.wallet_enqueue_card_1076(v_card);
 end loop;
 return new;
end $$;
revoke all on function public.wallet_sync_ledger_trigger_1076() from public,anon,authenticated,service_role;
create trigger wallet_sync_stamp_1076 after insert on public.loyalty_stamps_1051 for each row execute function public.wallet_sync_ledger_trigger_1076();
create trigger wallet_sync_reward_1076 after insert on public.loyalty_rewards_1051 for each row execute function public.wallet_sync_ledger_trigger_1076();
create trigger wallet_sync_redemption_1076 after insert on public.loyalty_reward_redemptions_1062 for each row execute function public.wallet_sync_ledger_trigger_1076();

create function public.wallet_sync_program_trigger_1076() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
declare v_card uuid;
begin
 if new.active is distinct from old.active or new.threshold is distinct from old.threshold or new.reward_terms is distinct from old.reward_terms then
  for v_card in select id from public.wallet_cards_1076 where workspace_id=new.workspace_id and scope_id=new.scope_id and program_id=new.id and revoked_at is null order by id loop
   perform public.wallet_enqueue_card_1076(v_card);
  end loop;
 end if;
 return new;
end $$;
revoke all on function public.wallet_sync_program_trigger_1076() from public,anon,authenticated,service_role;
create trigger wallet_sync_program_1076 after update of active,threshold,reward_terms on public.loyalty_programs_1051 for each row execute function public.wallet_sync_program_trigger_1076();

create function public.wallet_sync_restriction_trigger_1076() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
declare v_card uuid;
begin
 for v_card in select id from public.wallet_cards_1076 where workspace_id=new.workspace_id and scope_id=new.scope_id and identity_id=new.identity_id and revoked_at is null order by id loop
  perform public.wallet_enqueue_card_1076(v_card);
 end loop;
 return new;
end $$;
revoke all on function public.wallet_sync_restriction_trigger_1076() from public,anon,authenticated,service_role;
create trigger wallet_sync_restriction_1076 after insert on public.loyalty_identity_restrictions_1066 for each row execute function public.wallet_sync_restriction_trigger_1076();

insert into public.wallet_sync_jobs_1076(card_id) select id from public.wallet_cards_1076;

-- Claims are fenced by a fresh UUID. Completion of an expired or superseded
-- claim cannot acknowledge newer work.
create function public.wallet_sync_claim_1076(p_lease_seconds integer)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare j public.wallet_sync_jobs_1076%rowtype; w public.wallet_cards_1076%rowtype; token uuid;
begin
 if p_lease_seconds is null or p_lease_seconds not between 10 and 300 then return null; end if;
 select * into j from public.wallet_sync_jobs_1076 where version>completed_version and next_attempt_at<=clock_timestamp()
  and (lease_until is null or lease_until<=clock_timestamp()) order by next_attempt_at,card_id for update skip locked limit 1;
 if not found then return null; end if;
 select * into w from public.wallet_cards_1076 where id=j.card_id;
 if not found then return null; end if;
 token:=gen_random_uuid();
 update public.wallet_sync_jobs_1076 set lease_id=token,lease_until=clock_timestamp()+make_interval(secs=>p_lease_seconds),lease_version=j.version where card_id=j.card_id;
 return jsonb_build_object('cardId',w.id,'provider',w.provider,'version',j.version::text,'leaseId',token,
  'revoked',w.revoked_at is not null or public.loyalty_identity_restricted_1066(w.workspace_id,w.scope_id,w.identity_id),
  'projection',case when w.revoked_at is null and not public.loyalty_identity_restricted_1066(w.workspace_id,w.scope_id,w.identity_id) then public.wallet_projection_1076(w.id) else null end);
end $$;
revoke all on function public.wallet_sync_claim_1076(integer) from public,anon,authenticated,service_role;
grant execute on function public.wallet_sync_claim_1076(integer) to service_role;

create function public.wallet_sync_finish_1076(p_card uuid,p_lease uuid,p_version bigint,p_success boolean,p_retry_seconds integer)
returns boolean language plpgsql volatile security definer set search_path=pg_catalog,public as $$
begin
 if p_card is null or p_lease is null or p_version is null or p_version<1 or p_success is null or p_retry_seconds is null or p_retry_seconds not between 1 and 86400 then return false; end if;
 update public.wallet_sync_jobs_1076 set
  completed_version=case when p_success then greatest(completed_version,p_version) else completed_version end,
  attempts=case when p_success then 0 else least(attempts+1,1000000) end,
  next_attempt_at=case when p_success then clock_timestamp() else clock_timestamp()+make_interval(secs=>p_retry_seconds) end,
  lease_id=null,lease_until=null,lease_version=null
 where card_id=p_card and lease_id=p_lease and lease_until>clock_timestamp() and p_version=lease_version and p_version<=version and p_version>completed_version;
 return found;
end $$;
revoke all on function public.wallet_sync_finish_1076(uuid,uuid,bigint,boolean,integer) from public,anon,authenticated,service_role;
grant execute on function public.wallet_sync_finish_1076(uuid,uuid,bigint,boolean,integer) to service_role;

-- Cursor-based reconciliation must be run periodically, even with no backlog,
-- because an old provider request may complete after a newer one.
create function public.wallet_sync_reconcile_1076(p_after uuid,p_limit integer)
returns uuid language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare v_card uuid; v_last uuid;
begin
 if p_limit is null or p_limit not between 1 and 200 then return null; end if;
 for v_card in select id from public.wallet_cards_1076 where p_after is null or id>p_after order by id limit p_limit loop
  perform public.wallet_enqueue_card_1076(v_card); v_last:=v_card;
 end loop;
 return v_last;
end $$;
revoke all on function public.wallet_sync_reconcile_1076(uuid,integer) from public,anon,authenticated,service_role;
grant execute on function public.wallet_sync_reconcile_1076(uuid,integer) to service_role;
commit;
