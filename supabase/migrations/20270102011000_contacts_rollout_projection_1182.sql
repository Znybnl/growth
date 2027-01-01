begin;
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
commit;
