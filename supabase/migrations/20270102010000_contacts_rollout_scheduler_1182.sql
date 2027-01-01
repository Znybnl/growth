begin;
set local lock_timeout='4s';

-- Scheduling metadata only. The worker and reader must independently establish
-- source completeness, apply restrictions and authorize the selected site.
create table crm_source_recovery.contacts_rollout_control_1182 (
  singleton boolean primary key default true check(singleton),
  mode text not null default 'off' check(mode in ('off','batch','all')),
  cursor_location text,
  epoch uuid not null default pg_catalog.gen_random_uuid()
);
insert into crm_source_recovery.contacts_rollout_control_1182 default values;

create table crm_source_recovery.contacts_rollout_work_1182 (
  workspace_id text not null,
  location_id text not null,
  available_at timestamptz not null default clock_timestamp(),
  bootstrapped_at timestamptz,
  batch_selected boolean not null default false,
  lease_id uuid,
  lease_epoch uuid,
  primary key(workspace_id,location_id),
  check ((lease_id is null)=(lease_epoch is null))
);
create index contacts_rollout_due_1182
  on crm_source_recovery.contacts_rollout_work_1182 (available_at,workspace_id,location_id);
alter table crm_source_recovery.contacts_rollout_control_1182 enable row level security;
alter table crm_source_recovery.contacts_rollout_work_1182 enable row level security;
revoke all on crm_source_recovery.contacts_rollout_control_1182,crm_source_recovery.contacts_rollout_work_1182
  from public,anon,authenticated,service_role;

create function crm_source_recovery.contacts_rollout_rotate_epoch_1182()
returns trigger language plpgsql set search_path=pg_catalog as $$
begin
  if new.mode is distinct from old.mode then
    new.epoch:=pg_catalog.gen_random_uuid();
    new.cursor_location:=null;
  end if;
  return new;
end
$$;
revoke all on function crm_source_recovery.contacts_rollout_rotate_epoch_1182() from public,anon,authenticated,service_role;
create trigger contacts_rollout_epoch_1182 before update on crm_source_recovery.contacts_rollout_control_1182
  for each row execute function crm_source_recovery.contacts_rollout_rotate_epoch_1182();

-- Enrollment is technical only. Moving or deactivating a site invalidates
-- its old scheduling state and never transfers a previous workspace's work.
create function crm_source_recovery.contacts_rollout_enroll_site_1182()
returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin
  if tg_op='UPDATE' then
    if (new.workspace_id,new.id,new.location_status) is not distinct from
       (old.workspace_id,old.id,old.location_status) then return null; end if;
    delete from crm_source_recovery.contacts_rollout_work_1182
      where (workspace_id,location_id)=(old.workspace_id,old.id);
  end if;
  if new.workspace_id is not null and new.location_status='active'
    and exists(select 1 from crm_source_recovery.contacts_rollout_control_1182 where singleton and mode='all')
  then
    insert into crm_source_recovery.contacts_rollout_work_1182(workspace_id,location_id)
      values(new.workspace_id,new.id) on conflict do nothing;
  end if;
  return null;
end
$$;
revoke all on function crm_source_recovery.contacts_rollout_enroll_site_1182() from public,anon,authenticated,service_role;
create trigger contacts_rollout_enroll_site_1182 after insert or update of workspace_id,id,location_status on public.merchants
  for each row execute function crm_source_recovery.contacts_rollout_enroll_site_1182();

-- Batch admission is explicit, central, and has no implicit Fidélité grant.
create function public.contacts_rollout_select_sites_1182(p_sites text[])
returns integer language plpgsql volatile security definer set search_path=pg_catalog as $$
declare
  added integer;
begin
  if p_sites is null or cardinality(p_sites) not between 1 and 200 then return 0; end if;
  perform 1 from crm_source_recovery.contacts_rollout_control_1182
    where singleton and mode='batch' for share;
  if not found then return 0; end if;
  insert into crm_source_recovery.contacts_rollout_work_1182 as w(workspace_id,location_id,batch_selected)
    select m.workspace_id,m.id,true from public.merchants m where m.id=any(p_sites)
      and m.workspace_id is not null and m.location_status='active'
    on conflict(workspace_id,location_id) do update set batch_selected=true where not w.batch_selected;
  get diagnostics added=row_count;
  return added;
end
$$;

-- Repeated bounded scans also pick up sites that appeared behind the cursor.
-- The unique registry key makes retries safe after any committed page.
create function public.contacts_rollout_discover_1182(p_limit integer)
returns integer language plpgsql volatile security definer set search_path=pg_catalog as $$
declare
  cursor_id text;
  page_count integer;
  last_id text;
begin
  if p_limit is null or p_limit not between 1 and 200 then return 0; end if;
  select c.cursor_location into cursor_id from crm_source_recovery.contacts_rollout_control_1182 c
    where singleton and mode='all' for update skip locked;
  if not found then return 0; end if;
  with sites as materialized (
    select m.workspace_id,m.id from public.merchants m
      where (cursor_id is null or m.id>cursor_id) and m.workspace_id is not null and m.location_status='active'
      order by m.id limit p_limit
  ), registered as (
    insert into crm_source_recovery.contacts_rollout_work_1182(workspace_id,location_id)
      select workspace_id,id from sites on conflict do nothing
  )
  select count(*),max(id) into page_count,last_id from sites;
  update crm_source_recovery.contacts_rollout_control_1182
    set cursor_location=case when page_count=p_limit then last_id end where singleton;
  return page_count;
end
$$;

-- Workers receive no fact data. Each claim moves that site behind other
-- due sites, has a fixed expiry, and cannot be acknowledged after suspension.
create function public.contacts_rollout_claim_1182(p_limit integer)
returns table(workspace_id text,location_id text,lease_id uuid,bootstrap boolean)
language plpgsql volatile security definer set search_path=pg_catalog as $$
declare
  current_epoch uuid;
  current_mode text;
begin
  if p_limit is null or p_limit not between 1 and 20 then return; end if;
  select c.epoch,c.mode into current_epoch,current_mode from crm_source_recovery.contacts_rollout_control_1182 c
    where singleton and mode in ('batch','all') for share;
  if not found then return; end if;
  return query
    with picked as materialized (
      select w.workspace_id,w.location_id
      from crm_source_recovery.contacts_rollout_work_1182 w
      join public.merchants m on (m.workspace_id,m.id)=(w.workspace_id,w.location_id)
        and m.location_status='active'
      where (current_mode='all' or w.batch_selected) and w.available_at<=statement_timestamp()
      order by w.available_at,w.workspace_id,w.location_id
      for update of w skip locked limit p_limit
    )
    update crm_source_recovery.contacts_rollout_work_1182 w
      set lease_id=pg_catalog.gen_random_uuid(),lease_epoch=current_epoch,
          available_at=statement_timestamp()+interval '60 seconds'
      from picked p where (w.workspace_id,w.location_id)=(p.workspace_id,p.location_id)
      returning w.workspace_id,w.location_id,w.lease_id,w.bootstrapped_at is null;
end
$$;

-- The future consumer must apply the scoped slice and acknowledge it
-- in the same SQL transaction. Acknowledgment alone grants no read rights.
create function public.contacts_rollout_finish_1182(
  p_workspace text,p_location text,p_lease uuid,p_bootstrap_complete boolean,p_more boolean
) returns boolean language plpgsql volatile security definer set search_path=pg_catalog as $$
declare current_epoch uuid;
begin
  if p_lease is null or p_bootstrap_complete is null or p_more is null then return false; end if;
  select c.epoch into current_epoch from crm_source_recovery.contacts_rollout_control_1182 c
    where singleton and mode in ('batch','all') for share;
  if not found then return false; end if;
  update crm_source_recovery.contacts_rollout_work_1182 w
    set lease_id=null,lease_epoch=null,
        bootstrapped_at=case when p_bootstrap_complete then coalesce(w.bootstrapped_at,statement_timestamp())
          else w.bootstrapped_at end,
        available_at=statement_timestamp()+case when p_more then interval '1 second' else interval '5 minutes' end
    where (w.workspace_id,w.location_id,w.lease_id,w.lease_epoch)=(p_workspace,p_location,p_lease,current_epoch)
      and w.available_at>statement_timestamp()
      and exists(select 1 from public.merchants m where (m.workspace_id,m.id)=(p_workspace,p_location)
        and m.location_status='active');
  return found;
end
$$;

revoke all on function public.contacts_rollout_select_sites_1182(text[]),
  public.contacts_rollout_discover_1182(integer),public.contacts_rollout_claim_1182(integer),
  public.contacts_rollout_finish_1182(text,text,uuid,boolean,boolean) from public,anon,authenticated,service_role;
grant execute on function public.contacts_rollout_select_sites_1182(text[]),
  public.contacts_rollout_discover_1182(integer),public.contacts_rollout_claim_1182(integer),
  public.contacts_rollout_finish_1182(text,text,uuid,boolean,boolean) to service_role;
commit;
