begin;
set local search_path = pg_catalog, public;

-- Inactive staging infrastructure only. It neither reads nor exposes a
-- contact, runs a worker, nor supplies erasure or restoration evidence.
create table public.contacts_projection_capture_1091 (
  singleton boolean primary key default true check (singleton),
  enabled boolean not null default false
);
insert into public.contacts_projection_capture_1091(singleton,enabled) values (true,false);
-- A consumed queue row can be created again. A database sequence prevents its
-- revision from restarting at one and lets workers reject stale acknowledgments.
create sequence public.contacts_projection_revision_1091 as bigint;
revoke all on sequence public.contacts_projection_revision_1091 from public, anon, authenticated, service_role;
create table public.contacts_projection_pending_1091 (
  lead_id text not null,
  campaign_id text not null,
  revision bigint not null default nextval('public.contacts_projection_revision_1091') check (revision > 0),
  priority smallint not null default 0 check(priority in (0,1)),
  queued_at timestamptz not null default clock_timestamp(),
  primary key (lead_id,campaign_id)
);
create index contacts_projection_pending_order_1091 on public.contacts_projection_pending_1091(priority,queued_at,lead_id,campaign_id);
alter table public.contacts_projection_capture_1091 enable row level security;
alter table public.contacts_projection_pending_1091 enable row level security;
revoke all on public.contacts_projection_capture_1091, public.contacts_projection_pending_1091 from public, anon, authenticated, service_role;

-- Revision is advanced transactionally with the source change. No names,
-- addresses, consent, erasure inference, or credentials enter this queue.
-- Changes of source id/campaign enqueue both old and new provenance.
create function public.contacts_projection_enqueue_1091()
returns trigger language plpgsql security definer set search_path = pg_catalog as $body$
begin
  if not coalesce((select c.enabled from public.contacts_projection_capture_1091 c where c.singleton),false) then
    if tg_op = 'DELETE' then return old; else return new; end if;
  end if;
  if tg_op in ('UPDATE','DELETE') then
    insert into public.contacts_projection_pending_1091(lead_id,campaign_id)
      values(old.id::text,old.campaign_id::text)
      on conflict (lead_id,campaign_id) do update set
        revision=nextval('public.contacts_projection_revision_1091'),priority=0,queued_at=clock_timestamp();
  end if;
  if tg_op = 'INSERT' or (tg_op = 'UPDATE' and (new.id is distinct from old.id or new.campaign_id is distinct from old.campaign_id)) then
    insert into public.contacts_projection_pending_1091(lead_id,campaign_id)
      values(new.id::text,new.campaign_id::text)
      on conflict (lead_id,campaign_id) do update set
        revision=nextval('public.contacts_projection_revision_1091'),priority=0,queued_at=clock_timestamp();
  end if;
  if tg_op = 'DELETE' then return old; else return new; end if;
end $body$;
revoke all on function public.contacts_projection_enqueue_1091() from public, anon, authenticated, service_role;
create trigger contacts_projection_enqueue_1091 after insert or update or delete on public.leads
  for each row execute function public.contacts_projection_enqueue_1091();
commit;
