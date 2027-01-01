-- Généré par scripts/build-contacts-rollout-install-sql.mjs. Copier le fichier entier.
begin;

set local lock_timeout='4s';

select pg_advisory_xact_lock(1182, 0);

do $guard$
declare failure text;
begin
  select string_agg(key, ', ' order by key) into failure
  from (select
  to_regclass('crm_source_recovery.checkpoint') is not null
    and to_regclass('crm_source_recovery.coverage') is not null
    and to_regclass('public.contacts_projection_capture_1091') is not null
    and to_regclass('public.contacts_projection_sources_1091') is not null
    and to_regclass('public.contacts_projection_groups_1091') is not null
    and to_regclass('public.customer_scope_locations') is not null
    and to_regclass('public.crm_history_links_1038') is not null as objets_requis,
  to_regprocedure('crm_source_recovery.lock_segment(text,text,uuid,bigint,uuid,timestamp with time zone)') is not null
    and to_regprocedure('crm_source_recovery.source_tokens(text,timestamp with time zone,timestamp with time zone)') is not null
    and to_regprocedure('public.contacts_projection_refresh_lead_group_1091(text,text,text)') is not null
    and to_regprocedure('public.contacts_projection_manual_facts_1091(text,uuid)') is not null
    and to_regprocedure('public.contacts_history_list_1091(text,text,text,text,integer,integer,boolean,text,text,text,text)') is not null
    as lecteurs_et_protections_requis,
  exists(select 1 from crm_source_recovery.checkpoint where singleton and not armed and suspended)
    as journal_historique_inchange,
  exists(select 1 from public.contacts_projection_capture_1091 where singleton and (
    (pilot_location is null and not enabled) or pilot_location='merchant-f0059390'
  )) as capture_existante_compatible,
  not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='crm_source_recovery' and c.relname like 'contacts_rollout%1182')
    and not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
      where n.nspname in ('public','crm_source_recovery') and p.proname like '%rollout%1182')
    and not exists(select 1 from pg_trigger where tgname like 'contacts_rollout%1182')
    as aucune_installation_partielle) checks cross join lateral jsonb_each(to_jsonb(checks))
  where value is distinct from 'true'::jsonb;
  if failure is not null then raise exception 'Précontrôle en échec #1182 : %', failure; end if;
end
$guard$;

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

set local lock_timeout='4s';

alter table crm_source_recovery.contacts_rollout_work_1182
  add column lead_cursor text,
  add column manual_cursor uuid,
  add column lead_seeded boolean not null default false,
  add column manual_seeded boolean not null default false,
  add column seed_generation uuid,
  add column seed_epoch uuid;

-- Append-only capture avoids putting a game transaction behind a projection
-- worker that holds the previous revision of the same fact.
create table crm_source_recovery.contacts_rollout_pending_1182 (
  id bigint generated always as identity primary key,
  workspace_id text not null,
  location_id text not null,
  source_kind text not null check(source_kind in ('lead','crm')),
  source_id text not null
);
create index contacts_rollout_pending_site_1182
  on crm_source_recovery.contacts_rollout_pending_1182(workspace_id,location_id,id);
alter table crm_source_recovery.contacts_rollout_pending_1182 enable row level security;
revoke all on crm_source_recovery.contacts_rollout_pending_1182 from public,anon,authenticated,service_role;
create table crm_source_recovery.contacts_rollout_campaign_fence_1182 (
  campaign_id text primary key
);
alter table crm_source_recovery.contacts_rollout_campaign_fence_1182 enable row level security;
revoke all on crm_source_recovery.contacts_rollout_campaign_fence_1182 from public,anon,authenticated,service_role;

create function crm_source_recovery.enqueue_contacts_rollout_1182(
  p_campaign text,p_workspace text,p_scope uuid,p_kind text,p_source text
) returns void language sql volatile set search_path=pg_catalog as $$
  insert into crm_source_recovery.contacts_rollout_pending_1182(workspace_id,location_id,source_kind,source_id)
  select w.workspace_id,w.location_id,p_kind,p_source
  from (
    select m.workspace_id,m.id as location_id from public.campaigns g
      join public.merchants m on m.id=g.merchant_id
      where p_kind='lead' and g.id=p_campaign
    union
    select s.workspace_id,s.location_id from public.contacts_projection_sources_1091 s
      where p_kind='lead' and s.source_kind='lead' and s.source_id=p_source
    union
    select sl.workspace_id,sl.location_id from public.customer_scope_locations sl
      where p_kind='crm' and (sl.workspace_id,sl.scope_id)=(p_workspace,p_scope)
  ) sites
  join crm_source_recovery.contacts_rollout_work_1182 w using(workspace_id,location_id)
  join crm_source_recovery.contacts_rollout_control_1182 c on c.singleton
    and (c.mode='all' or (c.mode='batch' and w.batch_selected))
  where p_source is not null
$$;

create function crm_source_recovery.capture_contacts_rollout_1182()
returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin
  if not exists(select 1 from crm_source_recovery.contacts_rollout_control_1182 where singleton and mode<>'off')
    then return null; end if;
  if tg_table_name in ('leads','archived_leads') then
    if tg_op<>'INSERT' then
      perform crm_source_recovery.enqueue_contacts_rollout_1182(old.campaign_id,null,null,'lead',old.id);
    end if;
    if tg_op<>'DELETE' and (tg_op='INSERT' or (old.campaign_id,old.id) is distinct from (new.campaign_id,new.id)) then
      perform crm_source_recovery.enqueue_contacts_rollout_1182(new.campaign_id,null,null,'lead',new.id);
    end if;
  elsif tg_table_name='campaign_events' then
    if tg_op<>'INSERT' then
      perform crm_source_recovery.enqueue_contacts_rollout_1182(old.campaign_id,null,null,'lead',old.lead_id);
    end if;
    if tg_op<>'DELETE' and (tg_op='INSERT' or (old.campaign_id,old.lead_id) is distinct from (new.campaign_id,new.lead_id)) then
      perform crm_source_recovery.enqueue_contacts_rollout_1182(new.campaign_id,null,null,'lead',new.lead_id);
    end if;
  elsif tg_table_name='crm_contacts' then
    if tg_op<>'INSERT' then
      perform crm_source_recovery.enqueue_contacts_rollout_1182(null,old.workspace_id,old.scope_id,'crm',old.id::text);
    end if;
    if tg_op<>'DELETE' and (tg_op='INSERT' or (old.workspace_id,old.scope_id,old.id) is distinct from (new.workspace_id,new.scope_id,new.id)) then
      perform crm_source_recovery.enqueue_contacts_rollout_1182(null,new.workspace_id,new.scope_id,'crm',new.id::text);
    end if;
  else
    if tg_op<>'INSERT' then
      perform crm_source_recovery.enqueue_contacts_rollout_1182(null,old.workspace_id,old.scope_id,'crm',old.contact_id::text);
    end if;
    if tg_op<>'DELETE' and (tg_op='INSERT' or (old.workspace_id,old.scope_id,old.contact_id) is distinct from (new.workspace_id,new.scope_id,new.contact_id)) then
      perform crm_source_recovery.enqueue_contacts_rollout_1182(null,new.workspace_id,new.scope_id,'crm',new.contact_id::text);
    end if;
  end if;
  return null;
end
$$;

create trigger contacts_rollout_capture_1182 after insert or update or delete on public.leads
  for each row execute function crm_source_recovery.capture_contacts_rollout_1182();
create trigger contacts_rollout_capture_1182 after insert or update or delete on public.archived_leads
  for each row execute function crm_source_recovery.capture_contacts_rollout_1182();
create trigger contacts_rollout_capture_1182 after insert or update or delete on public.campaign_events
  for each row execute function crm_source_recovery.capture_contacts_rollout_1182();
create trigger contacts_rollout_capture_1182 after insert or update or delete on public.crm_contacts
  for each row execute function crm_source_recovery.capture_contacts_rollout_1182();
create trigger contacts_rollout_capture_1182 after insert or update or delete on public.crm_contact_points
  for each row execute function crm_source_recovery.capture_contacts_rollout_1182();

-- Ambiguous reassignment and live scope restrictions require a new scoped
-- scan. A campaign move can never authorize an existing site's history.
create function crm_source_recovery.fence_contacts_rollout_1182()
returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin
  if tg_table_name='campaigns' then
    insert into crm_source_recovery.contacts_rollout_campaign_fence_1182 values(new.id) on conflict do nothing;
  end if;
  if not exists(select 1 from crm_source_recovery.contacts_rollout_control_1182 where singleton and mode<>'off')
    then return null; end if;
  if tg_table_name='campaigns' then
    update crm_source_recovery.contacts_rollout_work_1182
      set seed_generation=null,lead_seeded=false,manual_seeded=false,bootstrapped_at=null,available_at=statement_timestamp()
      where location_id in (old.merchant_id,new.merchant_id);
  else
    update crm_source_recovery.contacts_rollout_work_1182
      set seed_generation=null,lead_seeded=false,manual_seeded=false,bootstrapped_at=null,available_at=statement_timestamp()
      where workspace_id in (case when tg_op<>'INSERT' then old.workspace_id end,
                             case when tg_op<>'DELETE' then new.workspace_id end);
  end if;
  return null;
end
$$;

create trigger contacts_rollout_scope_1182 after update of merchant_id on public.campaigns
  for each row when (old.merchant_id is distinct from new.merchant_id)
  execute function crm_source_recovery.fence_contacts_rollout_1182();
create trigger contacts_rollout_scope_1182 after insert or update or delete on public.customer_scope_locations
  for each row execute function crm_source_recovery.fence_contacts_rollout_1182();
create trigger contacts_rollout_scope_1182 after update or delete on public.customer_scopes
  for each row execute function crm_source_recovery.fence_contacts_rollout_1182();
create trigger contacts_rollout_scope_1182 after insert or update or delete on public.loyalty_identity_restrictions_1066
  for each row execute function crm_source_recovery.fence_contacts_rollout_1182();
create trigger contacts_rollout_scope_1182 after insert or update or delete on public.loyalty_identity_contacts_1058
  for each row execute function crm_source_recovery.fence_contacts_rollout_1182();
create trigger contacts_rollout_scope_1182 after insert or update or delete on public.crm_history_links_1038
  for each row execute function crm_source_recovery.fence_contacts_rollout_1182();

create function public.contacts_rollout_apply_1182(
  p_workspace text,p_location text,p_lease uuid,p_proof jsonb,p_limit integer
) returns text language plpgsql volatile security definer set search_path=pg_catalog
set lock_timeout='200ms'
set okado.contacts_recovery_1098=''
set okado.contacts_workspace_1098='' as $$
declare
  job crm_source_recovery.contacts_rollout_work_1182%rowtype;
  proof record;
  ids text[];
  prior_groups text[];
  kind text;
  pending_ids bigint[];
  group_id text;
  more boolean;
begin
  if p_limit is null or p_limit not between 1 and 200 or p_lease is null
    or jsonb_typeof(p_proof) is distinct from 'object' then return 'unavailable'; end if;
  perform 1 from public.merchants
    where (workspace_id,id)=(p_workspace,p_location) and location_status='active' for share;
  if not found then return 'unavailable'; end if;
  select * into proof from jsonb_to_record(p_proof) as p(generation uuid,revision bigint,receipt uuid,"expiresAt" timestamptz);
  if crm_source_recovery.lock_segment(p_workspace,'leads',proof.generation,proof.revision,proof.receipt,proof."expiresAt") is distinct from 'ready'
    then return 'unavailable'; end if;
  perform 1 from public.contacts_projection_capture_1091
    where singleton and not enabled and pilot_location is null for share;
  if not found then return 'unavailable'; end if;
  perform 1 from crm_source_recovery.contacts_rollout_control_1182
    where singleton and mode<>'off' for share;
  if not found then return 'unavailable'; end if;
  select w.* into job from crm_source_recovery.contacts_rollout_work_1182 w
  join crm_source_recovery.contacts_rollout_control_1182 c on c.singleton
    and (c.mode='all' or (c.mode='batch' and w.batch_selected))
  where (w.workspace_id,w.location_id,w.lease_id,w.lease_epoch)=(p_workspace,p_location,p_lease,c.epoch)
    and w.available_at>clock_timestamp() for update of w skip locked;
  if not found then return 'unavailable'; end if;

  perform set_config('okado.contacts_recovery_1098',(p_proof-'current_sources')::text,true);
  perform set_config('okado.contacts_workspace_1098',p_workspace,true);
  if (job.seed_generation,job.seed_epoch) is distinct from (proof.generation,job.lease_epoch) then
    job.seed_generation:=proof.generation;
    job.seed_epoch:=job.lease_epoch;
    job.lead_cursor:=null;
    job.manual_cursor:=null;
    job.lead_seeded:=false;
    job.manual_seeded:=false;
    job.bootstrapped_at:=null;
  end if;

  if not job.lead_seeded then
    kind:='lead';
    select array_agg(id order by id) into ids from (
      select id from (
        select l.id from public.leads l join public.campaigns c on c.id=l.campaign_id
          where c.merchant_id=p_location and (job.lead_cursor is null or l.id>job.lead_cursor)
        union
        select s.source_id from public.contacts_projection_sources_1091 s
          where (s.workspace_id,s.location_id,s.source_kind)=(p_workspace,p_location,'lead')
            and (job.lead_cursor is null or s.source_id>job.lead_cursor)
      ) candidates order by id limit p_limit
    ) slice;
    job.lead_cursor:=coalesce(ids[cardinality(ids)],job.lead_cursor);
    job.lead_seeded:=coalesce(cardinality(ids),0)<p_limit;
  elsif not job.manual_seeded then
    kind:='crm';
    select array_agg(id::text order by id) into ids from (
      select id from (
        select c.id from public.crm_contacts c join public.customer_scope_locations sl
          on (sl.workspace_id,sl.scope_id)=(c.workspace_id,c.scope_id)
          where (c.workspace_id,sl.location_id)=(p_workspace,p_location) and c.source='manual'
            and (job.manual_cursor is null or c.id>job.manual_cursor)
        union
        select s.source_parent_id::uuid from public.contacts_projection_sources_1091 s
          where (s.workspace_id,s.location_id,s.source_kind)=(p_workspace,p_location,'crm')
            and (job.manual_cursor is null or s.source_parent_id::uuid>job.manual_cursor)
      ) candidates order by id limit p_limit
    ) slice;
    job.manual_cursor:=coalesce(ids[cardinality(ids)]::uuid,job.manual_cursor);
    job.manual_seeded:=coalesce(cardinality(ids),0)<p_limit;
  else
    select q.source_kind into kind from crm_source_recovery.contacts_rollout_pending_1182 q
      where (q.workspace_id,q.location_id)=(p_workspace,p_location) order by q.id limit 1;
    select array_agg(distinct source_id),array_agg(id) into ids,pending_ids from (
      select q.id,q.source_id from crm_source_recovery.contacts_rollout_pending_1182 q
      where (q.workspace_id,q.location_id,q.source_kind)=(p_workspace,p_location,kind)
      order by q.id limit p_limit
    ) slice;
  end if;

  if ids is not null then
    with removed as (
      delete from public.contacts_projection_sources_1091 s
      where (s.workspace_id,s.location_id,s.source_kind)=(p_workspace,p_location,kind)
        and case when kind='crm' then s.source_parent_id else s.source_id end=any(ids)
      returning s.group_key
    )
    select array_agg(distinct group_key) into prior_groups from removed;
    if kind='lead' then
      insert into public.contacts_projection_sources_1091
        (workspace_id,location_id,source_kind,source_id,group_key,source_revision,source_at,first_name,email,source_parent_id)
      select p_workspace,p_location,'lead',l.id,
        coalesce('email:'||public.contacts_history_email_1091(l.email),'source:legacy:'||l.id),
        nextval('public.contacts_projection_revision_1091'),l.created_at,l.first_name,l.email,l.campaign_id
      from public.leads l join public.campaigns c on c.id=l.campaign_id and c.merchant_id=p_location
      where l.id=any(ids) and isfinite(l.created_at) and btrim(l.id)<>''
        and not exists(select 1 from public.archived_leads a where a.id=l.id)
        and not exists(select 1 from crm_source_recovery.contacts_rollout_campaign_fence_1182 f where f.campaign_id=l.campaign_id)
        and not exists (
          select 1 from unnest(crm_source_recovery.source_tokens(l.id,l.created_at,l.pre_game_collected_at)) t(token)
          where crm_source_recovery.source_erased(t.token) is distinct from false
        );
    else
      insert into public.contacts_projection_sources_1091
        (workspace_id,location_id,source_kind,source_id,group_key,source_revision,source_at,first_name,email,source_parent_id)
      select p_workspace,p_location,'crm',f.source_id,f.group_key,nextval('public.contacts_projection_revision_1091'),
        f.source_at,nullif(concat_ws(' ',c.manual_first_name,c.manual_last_name),''),f.email,f.contact_id
      from unnest(ids) i(id)
      cross join lateral public.contacts_projection_manual_facts_1091(p_location,i.id::uuid) f
      join public.crm_contacts c on (c.workspace_id,c.scope_id,c.id)=(f.workspace_id,f.scope_id,f.contact_id)
      where f.workspace_id=p_workspace and not exists(
        select 1 from public.customer_scope_locations sl where (sl.workspace_id,sl.scope_id)=(f.workspace_id,f.scope_id)
          and sl.location_id<>p_location);
    end if;
    for group_id in
      select distinct k from (
        select unnest(prior_groups) as k
        union all
        select s.group_key from public.contacts_projection_sources_1091 s
        where (s.workspace_id,s.location_id,s.source_kind)=(p_workspace,p_location,kind)
          and case when kind='crm' then s.source_parent_id else s.source_id end=any(ids)
      ) affected order by k
    loop
      perform public.contacts_projection_refresh_lead_group_1091(p_workspace,p_location,group_id);
    end loop;
    if pending_ids is not null then
      delete from crm_source_recovery.contacts_rollout_pending_1182 q
        where (q.workspace_id,q.location_id,q.source_kind)=(p_workspace,p_location,kind) and q.id=any(pending_ids);
    end if;
  end if;

  more:=not (job.lead_seeded and job.manual_seeded)
    or exists(select 1 from crm_source_recovery.contacts_rollout_pending_1182 q
      where (q.workspace_id,q.location_id)=(p_workspace,p_location));
  if proof."expiresAt"<=clock_timestamp() or job.available_at<=clock_timestamp()
    then raise exception 'Contacts proof or work lease expired'; end if;
  update crm_source_recovery.contacts_rollout_work_1182
    set seed_generation=job.seed_generation,seed_epoch=job.seed_epoch,lead_cursor=job.lead_cursor,manual_cursor=job.manual_cursor,
        lead_seeded=job.lead_seeded,manual_seeded=job.manual_seeded,bootstrapped_at=job.bootstrapped_at
    where (workspace_id,location_id)=(p_workspace,p_location);
  if not public.contacts_rollout_finish_1182(p_workspace,p_location,p_lease,not more,more)
    then raise exception 'Contacts work lease changed'; end if;
  return case when more then 'pending' else 'current' end;
end
$$;

-- A successful mutation can wake its own site without waiting for the
-- maintenance cadence or stealing a lease from another worker.
create function public.contacts_rollout_wake_1182(p_location text,p_proof jsonb)
returns text language plpgsql volatile security definer set search_path=pg_catalog
set lock_timeout='200ms' as $$
declare
  target_workspace text;
  chosen_lease uuid:=gen_random_uuid();
  outcome text;
  proof record;
begin
  if p_location is null or length(p_location)>200 or jsonb_typeof(p_proof) is distinct from 'object'
    then return 'unavailable'; end if;
  select workspace_id into target_workspace from public.merchants
    where id=p_location and location_status='active' for share;
  if not found then return 'unavailable'; end if;
  select * into proof from jsonb_to_record(p_proof) as p(generation uuid,revision bigint,receipt uuid,"expiresAt" timestamptz);
  if crm_source_recovery.lock_segment(target_workspace,'leads',proof.generation,proof.revision,proof.receipt,proof."expiresAt") is distinct from 'ready'
    then return 'unavailable'; end if;
  perform 1 from public.contacts_projection_capture_1091
    where singleton and not enabled and pilot_location is null for share;
  if not found then return 'unavailable'; end if;
  perform 1 from crm_source_recovery.contacts_rollout_control_1182 where singleton and mode<>'off' for share;
  if not found then return 'unavailable'; end if;
  with candidate as (
    select w.workspace_id,w.location_id,c.epoch from crm_source_recovery.contacts_rollout_work_1182 w
    join crm_source_recovery.contacts_rollout_control_1182 c on c.singleton
      and (c.mode='all' or (c.mode='batch' and w.batch_selected))
    where (w.workspace_id,w.location_id)=(target_workspace,p_location)
      and (w.lease_id is null or w.available_at<=statement_timestamp())
      and (w.bootstrapped_at is null or exists(select 1 from crm_source_recovery.contacts_rollout_pending_1182 q
        where (q.workspace_id,q.location_id)=(target_workspace,p_location)))
    for update of w skip locked
  )
  update crm_source_recovery.contacts_rollout_work_1182 w
    set lease_id=chosen_lease,lease_epoch=c.epoch,available_at=statement_timestamp()+interval '60 seconds'
    from candidate c where (w.workspace_id,w.location_id)=(c.workspace_id,c.location_id);
  if not found then return 'idle'; end if;

  outcome:=public.contacts_rollout_apply_1182(target_workspace,p_location,chosen_lease,p_proof,50);
  if outcome='unavailable' then
    perform public.contacts_rollout_finish_1182(target_workspace,p_location,chosen_lease,false,true);
  end if;
  return outcome;
end
$$;

-- A reader must take this lock in the same SQL transaction as the scoped
-- query. The work registry alone does not certify completeness or access.
create function crm_source_recovery.lock_contacts_rollout_site_1182(
  p_user text,p_workspace text,p_location text,p_proof jsonb
) returns boolean language plpgsql volatile security definer set search_path=pg_catalog
set lock_timeout='200ms' as $$
declare proof record;
begin
  if jsonb_typeof(p_proof) is distinct from 'object' then return false; end if;
  perform 1 from public.merchants m
  join public.merchant_workspace_memberships a on a.workspace_id=m.workspace_id
  join public.merchant_membership_locations ml on ml.membership_id=a.id and ml.merchant_id=m.id
  where (m.workspace_id,m.id)=(p_workspace,p_location) and m.location_status='active'
    and a.merchant_user_id=p_user and a.status='active' and a.role in ('owner','admin','manager')
  for share of m,a,ml;
  if not found then return false; end if;
  select * into proof from jsonb_to_record(p_proof) as p(generation uuid,revision bigint,receipt uuid,"expiresAt" timestamptz);
  if crm_source_recovery.lock_segment(p_workspace,'leads',proof.generation,proof.revision,proof.receipt,proof."expiresAt") is distinct from 'ready'
    then return false; end if;
  perform 1 from public.contacts_projection_capture_1091
    where singleton and not enabled and pilot_location is null for share;
  if not found then return false; end if;
  perform 1 from crm_source_recovery.contacts_rollout_control_1182 c
  join crm_source_recovery.contacts_rollout_work_1182 w on (w.workspace_id,w.location_id)=(p_workspace,p_location)
  where c.singleton and (c.mode='all' or (c.mode='batch' and w.batch_selected))
    and w.lead_seeded and w.manual_seeded and w.bootstrapped_at is not null
    and (w.seed_generation,w.seed_epoch)=(proof.generation,c.epoch)
    and not exists(select 1 from crm_source_recovery.contacts_rollout_pending_1182 p
      where (p.workspace_id,p.location_id)=(w.workspace_id,w.location_id))
  for share of c,w;
  return found and proof."expiresAt">clock_timestamp();
end
$$;

revoke all on function crm_source_recovery.enqueue_contacts_rollout_1182(text,text,uuid,text,text),
  crm_source_recovery.capture_contacts_rollout_1182(),crm_source_recovery.fence_contacts_rollout_1182(),
  crm_source_recovery.lock_contacts_rollout_site_1182(text,text,text,jsonb),
  public.contacts_rollout_apply_1182(text,text,uuid,jsonb,integer),public.contacts_rollout_wake_1182(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.contacts_rollout_apply_1182(text,text,uuid,jsonb,integer),
  public.contacts_rollout_wake_1182(text,jsonb) to service_role;

set local lock_timeout='4s';

-- Standard Contacts reuses the established list and history contract. Scope,
-- source and campaign restrictions are applied before grouping and counts.
create function crm_source_recovery.contacts_standard_history_1182(
  p_user text, p_workspace text, p_location text, p_query text, p_page integer, p_limit integer,
  p_crm_verified boolean, p_anchor text, p_source text, p_marketing text, p_sort text
) returns jsonb language sql volatile security definer set search_path = pg_catalog, public as $$
with permitted as materialized (
  select m.id as membership_id, m.role
  from public.merchant_workspace_memberships m
  join public.merchants l on l.id = p_location and l.workspace_id = m.workspace_id and l.location_status = 'active'
  join public.merchant_membership_locations ml on ml.membership_id = m.id and ml.merchant_id = l.id
  where m.merchant_user_id = p_user and m.workspace_id = p_workspace and m.status = 'active'
    and m.role in ('owner', 'admin', 'manager')
    and p_page between 1 and 99999 and p_limit between 1 and 100
    and length(coalesce(p_query, '')) <= 100 and length(coalesce(p_anchor, '')) <= 200
    and p_source in ('all','game','manual')
    and p_marketing in ('all','unknown','not_allowed','opposed','allowed','unreachable')
    and p_sort in ('recent','first','participations','gains','name')
  for share of m, l, ml
), crm_scope as materialized (
  select s.id as scope_id
  from permitted p
  join public.customer_scope_locations sl on sl.workspace_id=p_workspace and sl.location_id=p_location
    and sl.valid_from <= now() and (sl.valid_until is null or sl.valid_until > now())
  join public.customer_scopes s on s.workspace_id=p_workspace and s.id=sl.scope_id and s.status='active'
  where p_crm_verified is true and p.role in ('owner','admin','manager')
    and (select count(*) from public.customer_scope_locations candidate
      where candidate.workspace_id=p_workspace and candidate.location_id=p_location
        and candidate.valid_from<=now() and (candidate.valid_until is null or candidate.valid_until>now())) = 1
  for update of s for share of sl
), scope_locations as materialized (
  select historical.scope_id, historical.location_id
  from public.customer_scope_locations historical
  join crm_scope s on s.scope_id=historical.scope_id
  where historical.workspace_id=p_workspace
  for share of historical
), crm_allowed as materialized (
  select s.scope_id
  from crm_scope s cross join permitted p
  where not exists (
    select 1 from scope_locations historical
    where historical.scope_id=s.scope_id and (historical.location_id<>p_location or not exists (
      select 1 from public.merchant_membership_locations ml
      where ml.membership_id=p.membership_id and ml.merchant_id=historical.location_id for share
    ))
  )
), facts as materialized (
  select 'legacy:' || l.id as id, l.first_name, l.email, l.created_at, l.prize_id,
    'game'::text as source, public.contacts_history_email_1091(l.email) as canonical,
    l.id as legacy_id, l.campaign_id, c.title as campaign_title, l.contact_pending, l.status,
    coalesce(l.prize_label_snapshot, prize.label) as prize_label_snapshot, l.redeemed_at, l.marketing_consent, l.consent_timestamp,
    null::uuid as crm_contact_id, null::uuid as crm_point_id, null::uuid as crm_scope_id,
    'unknown'::text as marketing_state, l.created_at as activity_at,
    coalesce(l.pre_game_collected_at,l.created_at) as collected_at
  from public.leads l
  join public.campaigns c on c.id = l.campaign_id and c.merchant_id = p_location
  left join public.prizes prize on prize.id=l.prize_id and prize.campaign_id=c.id
  cross join permitted
  where not public.contacts_history_erasure_unverified_1091()
    and public.contacts_history_lead_visible_1091(p_workspace,l.id::text) is true
    and not exists (select 1 from public.archived_leads a where a.id=l.id)
    and not exists (select 1 from crm_source_recovery.contacts_rollout_campaign_fence_1182 f
      where f.campaign_id=l.campaign_id)
    and exists (select 1 from public.contacts_projection_sources_1091 s
      where (s.workspace_id,s.location_id,s.source_kind,s.source_id,s.source_parent_id)=
        (p_workspace,p_location,'lead',l.id,l.campaign_id))
  union all
  select 'crm:' || c.id::text || ':' || coalesce(cp.id::text, 'none'), nullif(concat_ws(' ',c.manual_first_name,c.manual_last_name),''), cp.value,
    c.created_at, null::text, coalesce(c.source, 'unknown'), public.contacts_history_email_1091(cp.value),
    null::text, null::text, null::text, null::boolean, null::text,
    null::text, null::timestamptz, null::boolean, null::timestamptz,
    c.id, cp.id, c.scope_id,
    case when exists(select 1 from public.crm_consent_events e where e.workspace_id=c.workspace_id
      and e.scope_id=c.scope_id and e.contact_id=c.id and e.purpose='marketing_email' and e.action='opposed') then 'opposed'
    when exists(select 1 from public.crm_consent_preferences pref where pref.workspace_id=c.workspace_id
      and pref.scope_id=c.scope_id and pref.contact_id=c.id and pref.contact_point_id=cp.id
      and pref.purpose='marketing_email' and pref.latest_action in ('refused','withdrawn')) then 'not_allowed'
    else 'unknown' end,
    greatest(c.created_at,coalesce((select max(e.occurred_at) from public.crm_consent_events e
      where e.workspace_id=c.workspace_id and e.scope_id=c.scope_id and e.contact_id=c.id
        and e.contact_point_id=cp.id),c.created_at)), c.created_at
  from public.crm_contacts c
  join crm_allowed s on s.scope_id=c.scope_id
  left join public.crm_contact_points cp on cp.workspace_id=c.workspace_id and cp.scope_id=c.scope_id
    and cp.contact_id=c.id and cp.kind='email'
  -- CRM origin alone does not establish a right to expose a loyalty source.
  -- Exclude it before grouping, search, counts, detail and export until a
  -- per-card link and authorization are available in the same snapshot.
  where c.workspace_id=p_workspace and c.source='manual'
    and (c.source is distinct from 'manual' or public.contacts_history_manual_visible_1091(c.workspace_id,c.scope_id,c.id))
    and not public.contacts_history_is_projection_1091(c.id)
), keyed as materialized (
  select *, (case when canonical is null then 'source:' || id else 'email:' || canonical end) collate "C" as grouping_key
  from facts
), anchor_group as materialized (
  -- The anchor is resolved only among already authorized, undeleted facts.
  select grouping_key from keyed where p_anchor is not null and id=p_anchor
), scoped_keyed as materialized (
  select * from keyed k
  where p_anchor is null or exists(select 1 from anchor_group a where a.grouping_key=k.grouping_key)
), authorized_plays as materialized (
  select cp.campaign_id, cp.participation_id, cp.created_at
  from public.campaign_participations cp
  join public.campaigns c on c.id=cp.campaign_id and c.merchant_id=p_location
  cross join permitted
), lead_play_keys as materialized (
  select grouping_key, campaign_id, 'lead:' || legacy_id as participation_id
  from scoped_keyed where legacy_id is not null
), session_play_keys as materialized (
  -- Resolve source/session links first. Otherwise a planner can join every
  -- contact to every play in the campaign before testing the event evidence.
  select k.grouping_key, k.campaign_id, 'session:' || (e.metadata->>'sessionId') as participation_id
  from public.campaign_events e
  join scoped_keyed k on k.campaign_id=e.campaign_id and k.legacy_id=e.lead_id
  where k.legacy_id is not null and e.event_type in ('lead_created','game_played')
    and nullif(e.metadata->>'sessionId','') is not null
), linked_participations as materialized (
  -- Only existing lead/session evidence links a play to a contact. The
  -- canonical view de-duplicates plays and excludes unfinished forms.
  select k.grouping_key, cp.campaign_id, cp.participation_id, cp.created_at
  from lead_play_keys k join authorized_plays cp using (campaign_id, participation_id)
  union
  select k.grouping_key, cp.campaign_id, cp.participation_id, cp.created_at
  from session_play_keys k join authorized_plays cp using (campaign_id, participation_id)
), participation_stats as materialized (
  select grouping_key, count(*) as participations, min(created_at) as first_participation,
    max(created_at) as last_participation
  from linked_participations group by grouping_key
), grouped as materialized (
  select grouping_key,
    (array_agg(id order by created_at desc, id desc))[1] as representative_id,
    (array_agg(email order by created_at desc, id desc))[1] as email,
    (array_agg(btrim(first_name) order by (crm_contact_id is not null) desc, created_at desc, id desc) filter (where length(btrim(coalesce(first_name, ''))) > 0))[1] as first_name,
    count(*) as source_count,
    count(*) filter (where prize_id is not null) as prize_sources,
    array_agg(distinct source order by source) as sources,
    case when bool_or(marketing_state='opposed') then 'opposed'
      when bool_or(marketing_state='not_allowed') then 'not_allowed' else 'unknown' end as marketing,
    min(collected_at) as first_at, max(activity_at) as last_at,
    min(created_at) filter(where crm_contact_id is not null) as crm_created_at,
    bool_or(coalesce(p_query, '') = '' or position(lower(p_query) in lower(coalesce(first_name, ''))) > 0
      or position(lower(p_query) in lower(coalesce(email, ''))) > 0) as matches
  from scoped_keyed group by grouping_key
), filtered as materialized (
  select g.*, coalesce(p.participations,0) as participations, p.first_participation, p.last_participation,
    greatest(g.last_at, coalesce(p.last_participation,g.last_at)) as last_activity
  from grouped g left join participation_stats p on p.grouping_key=g.grouping_key
  where g.matches and (p_source='all' or p_source=any(g.sources))
    and (p_marketing='all' or p_marketing=g.marketing)
),
page_rows as (
  select *, row_number() over (order by
    case when p_sort='name' then lower(coalesce(first_name,email,'')) end asc,
    case when p_sort='first' then first_participation end asc nulls last,
    case when p_sort='participations' then participations end desc,
    case when p_sort='gains' then prize_sources end desc,
    last_activity desc, representative_id desc) as sort_rank
  from filtered order by sort_rank
  limit p_limit offset case when p_anchor is null then (p_page - 1) * p_limit else 0 end
), selected_group as materialized (
  select grouping_key from keyed where p_anchor is not null and id=p_anchor
), history_items as materialized (
  select k.id, k.source, k.first_name, k.email, k.created_at, k.campaign_title, k.contact_pending, k.status,
    k.prize_label_snapshot, k.redeemed_at, k.marketing_consent, k.consent_timestamp,
    case when k.legacy_id is not null then 'legacy' else 'crm' end as kind,
    null::text as purpose, null::text as consent_action, null::text as notice_version,
    null::text as consent_source, null::timestamptz as recorded_at
  from scoped_keyed k join selected_group selected on selected.grouping_key=k.grouping_key
  union all
  select 'consent:' || e.id::text, 'consent'::text, null::text, null::text, e.occurred_at,
    null::text, null::boolean, null::text, null::text, null::timestamptz, null::boolean, null::timestamptz,
    'consent'::text, e.purpose, e.action, e.notice_version, e.source, e.recorded_at
  from public.crm_consent_events e
  join scoped_keyed k on k.crm_contact_id=e.contact_id and k.crm_point_id=e.contact_point_id
    and k.crm_scope_id=e.scope_id
  join selected_group selected on selected.grouping_key=k.grouping_key
  where e.workspace_id=p_workspace
  union all
  -- Only a recorded send time is evidence of an outgoing reward email. The
  -- recipient, provider identifier, subject and webhook payload stay private.
  select 'reward-email:' || d.id::text, 'email'::text, null::text, null::text, d.sent_at,
    k.campaign_title, null::boolean, 'sent'::text, null::text, null::timestamptz, null::boolean, null::timestamptz,
    'email'::text, null::text, null::text, null::text, null::text, null::timestamptz
  from scoped_keyed k join selected_group selected on selected.grouping_key=k.grouping_key
  join public.reward_email_deliveries d on d.lead_id=k.legacy_id and d.campaign_id=k.campaign_id
  where k.legacy_id is not null and d.sent_at is not null
), history_rows as (
  select * from history_items order by created_at desc, id desc limit p_limit offset (p_page - 1) * p_limit
)
select jsonb_build_object(
  'authorized', exists(select 1 from permitted),
  'historicalIncomplete', exists(select 1 from permitted) and public.contacts_history_erasure_unverified_1091(),
  'crmIncomplete', exists(select 1 from permitted)
    and exists(select 1 from public.customer_scope_locations candidate where candidate.workspace_id=p_workspace
      and candidate.location_id=p_location and candidate.valid_from<=now() and (candidate.valid_until is null or candidate.valid_until>now()))
    and not exists(select 1 from crm_allowed),
  'loyaltyIncomplete', exists(select 1 from public.crm_contacts c join crm_allowed a on a.scope_id=c.scope_id
    where c.workspace_id=p_workspace and c.source='loyalty'),
  'total', (select count(*) from filtered),
  'uniqueAddresses', (select count(*) from filtered where grouping_key like 'email:%'),
  'sources', coalesce((select sum(source_count) from filtered), 0),
  'participations', coalesce((select sum(participations) from filtered), 0),
  'rows', coalesce((select jsonb_agg(jsonb_build_object(
    'id', representative_id, 'email', email, 'firstName', first_name,
    'sources', source_count, 'sourceTypes', sources, 'marketing', marketing, 'prizeSources', prize_sources,
    'participations', participations, 'firstParticipationAt', first_participation,
    'lastParticipationAt', last_participation, 'firstSourceAt', first_at, 'lastSourceAt', last_at, 'crmCreatedAt', crm_created_at
  ) order by sort_rank) from page_rows), '[]'::jsonb),
  'historyTotal', (select count(*) from history_items),
  'history', coalesce((select jsonb_agg(jsonb_build_object(
    'id', id, 'kind', kind, 'source', source, 'firstName', first_name, 'email', email, 'createdAt', created_at,
    'campaignTitle', campaign_title, 'contactPending', contact_pending, 'status', status,
    'prizeLabel', prize_label_snapshot, 'redeemedAt', redeemed_at,
    'historicalMarketingChoice', marketing_consent, 'historicalChoiceAt', consent_timestamp,
    'purpose', purpose, 'consentAction', consent_action, 'noticeVersion', notice_version,
    'consentSource', consent_source, 'recordedAt', recorded_at
  ) order by created_at desc, id desc) from history_rows), '[]'::jsonb)
);
$$;

-- This server entry point keeps the access and restoration checks in the
-- transaction that reads customer data. It accepts no CRM, marketing or export grant.
create function public.contacts_rollout_history_1182(
  p_user text,p_workspace text,p_location text,p_args jsonb,p_proof jsonb
) returns jsonb language plpgsql volatile security definer set search_path=pg_catalog
set okado.contacts_recovery_1098=''
set okado.contacts_workspace_1098='' as $$
declare
  a record;
  result jsonb;
begin
  if jsonb_typeof(p_args) is distinct from 'object'
    or not crm_source_recovery.lock_contacts_rollout_site_1182(p_user,p_workspace,p_location,p_proof)
  then return null; end if;
  select * into a from jsonb_to_record(p_args) x(
    p_query text,p_page integer,p_limit integer,p_crm_verified boolean,p_anchor text,
    p_source text,p_marketing text,p_sort text);
  if a.p_anchor is not null and not (starts_with(a.p_anchor,'legacy:') or starts_with(a.p_anchor,'crm:'))
    then return null; end if;
  perform set_config('okado.contacts_recovery_1098',(p_proof-'current_sources')::text,true);
  perform set_config('okado.contacts_workspace_1098',p_workspace,true);
  result:=crm_source_recovery.contacts_standard_history_1182(
    p_user,p_workspace,p_location,a.p_query,a.p_page,a.p_limit,
    a.p_crm_verified,a.p_anchor,a.p_source,a.p_marketing,a.p_sort);
  if not crm_source_recovery.lock_contacts_rollout_site_1182(p_user,p_workspace,p_location,p_proof)
    or (p_proof->>'expiresAt')::timestamptz<=clock_timestamp()
    or result->>'authorized' is distinct from 'true'
    or result->>'historicalIncomplete' is distinct from 'false'
  then return null; end if;
  return result || jsonb_build_object('loyaltyIncomplete',false,'loyaltyAvailable',false);
end
$$;

revoke all on function crm_source_recovery.contacts_standard_history_1182(text,text,text,text,integer,integer,boolean,text,text,text,text),
  public.contacts_rollout_history_1182(text,text,text,jsonb,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.contacts_rollout_history_1182(text,text,text,jsonb,jsonb) to service_role;

do $guard$
declare failure text;
begin
  select string_agg(key, ', ' order by key) into failure
  from (with controls as (
  select c.oid,c.relrowsecurity from pg_class c join pg_namespace s on s.oid=c.relnamespace
  where s.nspname='crm_source_recovery' and c.relname in (
    'contacts_rollout_control_1182','contacts_rollout_work_1182',
    'contacts_rollout_pending_1182','contacts_rollout_campaign_fence_1182'
  )
), surface as (
  select p.oid from pg_proc p where p.oid in (
    'public.contacts_rollout_select_sites_1182(text[])'::regprocedure,
    'public.contacts_rollout_discover_1182(integer)'::regprocedure,
    'public.contacts_rollout_claim_1182(integer)'::regprocedure,
    'public.contacts_rollout_finish_1182(text,text,uuid,boolean,boolean)'::regprocedure,
    'public.contacts_rollout_apply_1182(text,text,uuid,jsonb,integer)'::regprocedure,
    'public.contacts_rollout_wake_1182(text,jsonb)'::regprocedure,
    'public.contacts_rollout_history_1182(text,text,text,jsonb,jsonb)'::regprocedure
  )
)
select
  (select count(*)=1 and bool_and(mode='off') from crm_source_recovery.contacts_rollout_control_1182)
    as ouverture_generale_fermee,
  not exists(select 1 from crm_source_recovery.contacts_rollout_work_1182)
    and not exists(select 1 from crm_source_recovery.contacts_rollout_pending_1182)
    as aucun_traitement_enclenche,
  (select count(*)=4 and bool_and(relrowsecurity
    and not has_table_privilege('service_role',oid,'select')
    and not has_table_privilege('anon',oid,'select,insert,update,delete')
    and not has_table_privilege('authenticated',oid,'select,insert,update,delete'))
    from controls) as tables_privees,
  (select count(*)=7 and bool_and(has_function_privilege('service_role',oid,'execute')
    and not has_function_privilege('anon',oid,'execute') and not has_function_privilege('authenticated',oid,'execute'))
    from surface) as rpc_reservees_au_serveur,
  not has_function_privilege('service_role',
    'crm_source_recovery.lock_contacts_rollout_site_1182(text,text,text,jsonb)','execute')
    and not has_function_privilege('service_role',
    'crm_source_recovery.contacts_standard_history_1182(text,text,text,text,integer,integer,boolean,text,text,text,text)','execute')
    as fonctions_internes_privees,
  exists(select 1 from crm_source_recovery.checkpoint where singleton and not armed and suspended)
    and exists(select 1 from public.contacts_projection_capture_1091 where singleton and (
      (pilot_location is null and not enabled) or pilot_location='merchant-f0059390'
    )) as pilote_et_historique_inchanges) checks cross join lateral jsonb_each(to_jsonb(checks))
  where value is distinct from 'true'::jsonb;
  if failure is not null then raise exception 'Postcontrôle en échec #1182 : %', failure; end if;
end
$guard$;

commit;
