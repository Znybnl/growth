begin;
set local lock_timeout='5s';

alter table public.contacts_projection_capture_1091
  add column pilot_location text references public.merchants(id),
  add column pilot_current_sources boolean not null default false,
  add constraint contacts_projection_current_sources_requires_site_1091
    check (not pilot_current_sources or (pilot_location is not null and enabled));

-- This context is set by the bounded dispatcher while its configuration and
-- the disarmed journal are locked. The independent proof path remains intact.
create or replace function crm_source_recovery.contacts_covered(p_workspace text)
returns boolean language sql stable set search_path = pg_catalog as $$
  select exists (
    select 1 from jsonb_to_record(nullif(current_setting('okado.contacts_recovery_1098', true), '')::jsonb)
      as p(generation uuid, revision bigint, receipt uuid, "expiresAt" timestamptz, current_sources boolean)
    where (p.current_sources is true and p_workspace=current_setting('okado.contacts_workspace_1098', true))
      or crm_source_recovery.segment_state(p_workspace, 'leads', p.generation, p.revision, p.receipt, p."expiresAt") = 'ready'
  )
$$;

create function public.contacts_projection_pilot_location_1091()
returns text language sql stable set search_path=pg_catalog as $$
  select pilot_location from public.contacts_projection_capture_1091 where singleton
$$;

create function public.contacts_projection_confine_write_1091()
returns trigger language plpgsql security definer set search_path=pg_catalog as $$
declare target text;
begin
  if tg_table_name='contacts_projection_capture_1091' then
    if new.pilot_location is distinct from old.pilot_location and (
      old.enabled or new.enabled or exists(select 1 from public.contacts_projection_pending_1091)
      or exists(select 1 from public.contacts_projection_crm_pending_1091)
      or (new.pilot_location is not null and exists(
        select 1 from public.contacts_projection_sources_1091 where location_id<>new.pilot_location))
    ) then raise exception 'Changing pilot location requires a stopped, reconciled projection'; end if;
    return new;
  end if;

  select pilot_location into target from public.contacts_projection_capture_1091 where singleton for share;
  if target is null then return new; end if;
  if tg_table_name='contacts_projection_pending_1091' then
    if exists(select 1 from public.campaigns c where c.id=new.campaign_id and c.merchant_id=target)
      or exists(select 1 from public.contacts_projection_sources_1091 s where s.location_id=target
        and s.source_kind='lead' and s.source_id=new.lead_id and s.source_parent_id=new.campaign_id)
    then return new; end if;
  elsif tg_table_name='contacts_projection_crm_pending_1091' then
    if exists(select 1 from public.contacts_projection_manual_facts_1091(target,new.contact_id))
      or exists(select 1 from public.contacts_projection_sources_1091 s where s.location_id=target
        and s.source_kind='crm' and s.source_parent_id=new.contact_id::text)
    then return new; end if;
  else
    if new.location_id<>target then raise exception 'Projection outside pilot location'; end if;
    return new;
  end if;
  return null;
end
$$;

create trigger contacts_projection_pilot_config_1091 before update on public.contacts_projection_capture_1091
  for each row execute function public.contacts_projection_confine_write_1091();
create trigger contacts_projection_pilot_queue_1091 before insert or update on public.contacts_projection_pending_1091
  for each row execute function public.contacts_projection_confine_write_1091();
create trigger contacts_projection_pilot_queue_1091 before insert or update on public.contacts_projection_crm_pending_1091
  for each row execute function public.contacts_projection_confine_write_1091();
create trigger contacts_projection_pilot_scope_1091 before insert or update on public.contacts_projection_bootstrap_1091
  for each row execute function public.contacts_projection_confine_write_1091();
create trigger contacts_projection_pilot_scope_1091 before insert or update on public.contacts_projection_sources_1091
  for each row execute function public.contacts_projection_confine_write_1091();
create trigger contacts_projection_pilot_scope_1091 before insert or update on public.contacts_projection_groups_1091
  for each row execute function public.contacts_projection_confine_write_1091();

revoke all on function public.contacts_projection_pilot_location_1091(),public.contacts_projection_confine_write_1091()
  from public,anon,authenticated,service_role;

create or replace function public.contacts_projection_tick_1091(p_location text,p_seed_limit integer,p_work_limit integer)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare v_workspace text; v_cursor text; v_complete boolean; v_page jsonb; v_seeded integer:=0; v_processed integer:=0; v_outcome text; v_manual jsonb;
begin
  if p_location is null or length(p_location)>200 or p_seed_limit not between 1 and 200
    or p_seed_limit is null or p_work_limit not between 1 and 50 or p_work_limit is null then raise exception 'Invalid projection wake'; end if;
  if public.contacts_history_erasure_unverified_1091() then return jsonb_build_object('status','blocked'); end if;
  if not coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false) then return jsonb_build_object('status','disabled'); end if;
  if coalesce(public.contacts_projection_pilot_location_1091(),p_location)<>p_location then return jsonb_build_object('status','unavailable'); end if;
  select workspace_id into v_workspace from public.merchants where id=p_location and location_status='active' for share;
  if not found then return jsonb_build_object('status','unavailable'); end if;
  insert into public.contacts_projection_bootstrap_1091(workspace_id,location_id) values(v_workspace,p_location) on conflict do nothing;
  select cursor_id,scan_complete into v_cursor,v_complete from public.contacts_projection_bootstrap_1091
    where workspace_id=v_workspace and location_id=p_location for update;
  if not v_complete then
    v_page:=public.contacts_projection_seed_leads_1091(p_location,v_cursor,p_seed_limit);
    if v_page->>'status'<>'seeded' then return jsonb_build_object('status','blocked'); end if;
    v_seeded:=(v_page->>'count')::integer;
    update public.contacts_projection_bootstrap_1091 set cursor_id=v_page->>'cursor',
      scan_complete=v_seeded<p_seed_limit,updated_at=clock_timestamp()
      where workspace_id=v_workspace and location_id=p_location;
  end if;
  if v_complete or v_seeded<p_seed_limit then perform public.contacts_projection_reconcile_1091(p_location,p_seed_limit); end if;
  while v_processed<p_work_limit loop
    v_outcome:=public.contacts_projection_ingest_lead_1091();
    if v_outcome<>'processed' then exit; end if;
    v_processed:=v_processed+1;
  end loop;
  update public.contacts_projection_bootstrap_1091 set updated_at=clock_timestamp()
    where workspace_id=v_workspace and location_id=p_location;
  v_manual:=public.contacts_projection_tick_manual_1091(p_location,p_seed_limit,p_work_limit);
  return jsonb_build_object('status','progress','seeded',v_seeded+(v_manual->>'seeded')::integer,
    'processed',v_processed+(v_manual->>'processed')::integer);
end $$;
create or replace function public.contacts_projection_leads_current_1091(p_workspace text, p_location text)
returns boolean language sql stable set search_path = pg_catalog, public
set enable_nestloop = off set jit = off set work_mem = '24MB' as $$
  select crm_source_recovery.contacts_covered(p_workspace) and not exists (
    select 1 from crm_source_recovery.erasure e
    cross join lateral (
      select 1 from public.contacts_projection_sources_1091 s
      where s.workspace_id = p_workspace and s.location_id = p_location and s.source_kind = 'lead'
        and crm_source_recovery.source_key(s.source_id, s.source_at) = e.source_token
      limit 1
    ) blocked where e.observed
  ) and not exists (
    select 1 from public.contacts_projection_sources_1091 s
    left join public.leads l on l.id=s.source_id
    left join public.campaigns c on c.id=l.campaign_id and c.merchant_id=p_location
    left join public.archived_leads a on a.id=l.id
    where s.workspace_id=p_workspace and s.location_id=p_location and s.source_kind='lead'
      and (l.id is null or c.id is null or a.id is not null
        or l.campaign_id is distinct from s.source_parent_id
        or l.first_name is distinct from s.first_name or l.email is distinct from s.email
        or l.created_at is distinct from s.source_at or not isfinite(l.created_at) or btrim(l.id)='')
  )
$$;

create or replace function public.contacts_projection_refresh_lead_group_1091(p_workspace text,p_location text,p_group text)
returns void language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  delete from public.contacts_projection_groups_1091 where workspace_id=p_workspace and location_id=p_location and group_key=p_group;
  with visible as materialized (
    select 'legacy:'||s.source_id as source_id,s.source_at,coalesce(l.pre_game_collected_at,s.source_at) as collected_at,s.first_name,s.email,l.campaign_id,l.prize_id
    from public.contacts_projection_sources_1091 s
    join public.leads l on l.id::text=s.source_id and l.campaign_id::text=s.source_parent_id
    join public.campaigns c on c.id=l.campaign_id and c.merchant_id=p_location
    where s.workspace_id=p_workspace and s.location_id=p_location and s.group_key=p_group and s.source_kind='lead'
      and public.contacts_history_lead_visible_1091(p_workspace,l.id::text) is true
      and not exists(select 1 from public.archived_leads a where a.id=l.id)
    union all
    select 'crm:'||s.source_id as source_id,s.source_at,s.source_at,s.first_name,s.email,null::text as campaign_id,null::text as prize_id
    from public.contacts_projection_sources_1091 s
    where s.workspace_id=p_workspace and s.location_id=p_location and s.group_key=p_group and s.source_kind='crm'
      and s.source_parent_id is not null

  ), play_keys as materialized (
    select campaign_id,'lead:'||substr(source_id,8) as participation_id from visible
    union
    select v.campaign_id,'session:'||(e.metadata->>'sessionId')
    from visible v join public.campaign_events e on e.campaign_id=v.campaign_id and e.lead_id=substr(v.source_id,8)
    where e.event_type in ('lead_created','game_played') and nullif(e.metadata->>'sessionId','') is not null
  ), plays as materialized (
    select distinct cp.campaign_id,cp.participation_id,cp.created_at from play_keys k
    join public.campaign_participations cp using(campaign_id,participation_id)
  )
  insert into public.contacts_projection_groups_1091(workspace_id,location_id,group_key,email,first_name,
      first_source_at,last_source_at,source_count,participation_count,prize_count,representative_id,first_participation_at,last_participation_at)
    select p_workspace,p_location,p_group,
      (array_agg(email order by source_at desc,source_id desc))[1],
      (array_agg(btrim(first_name) order by (source_id like 'crm:%') desc,source_at desc,source_id desc) filter(where length(btrim(coalesce(first_name,'')))>0))[1],
      min(collected_at),max(source_at),count(*),(select count(*) from plays),count(*) filter(where prize_id is not null),
      (array_agg(source_id order by source_at desc,source_id desc))[1],
      (select min(created_at) from plays),(select max(created_at) from plays)
    from visible having count(*)>0;
end $$;

-- Only decorate already authorized direct rows while the dispatcher still
-- holds the same source permission. Projection lists carry the date in B1/B2.
create function crm_source_recovery.contacts_initial_collection_1091(p_location text, p_workspace text, p_result jsonb)
returns jsonb language sql stable set search_path = pg_catalog as $$
  select jsonb_set(p_result, '{rows}', coalesce(jsonb_agg(
    case when facts.collected_at < (r.item->>'firstSourceAt')::timestamptz then
      jsonb_set(r.item, '{firstSourceAt}', to_jsonb(facts.collected_at))
    else r.item end order by r.position), '[]'::jsonb))
  from jsonb_array_elements(p_result->'rows') with ordinality r(item, position)
  left join lateral (
    select min(l.pre_game_collected_at) as collected_at
    from public.leads l join public.campaigns c on c.id=l.campaign_id and c.merchant_id=p_location
    where r.item->'sourceTypes' ? 'game' and l.pre_game_collected_at is not null
      and (r.item->>'id'='legacy:'||l.id or
        public.contacts_history_email_1091(l.email)=public.contacts_history_email_1091(r.item->>'email'))
      and public.contacts_history_lead_visible_1091(p_workspace,l.id)
      and not exists(select 1 from public.archived_leads a where a.id=l.id)
  ) facts on true
$$;
revoke all on function crm_source_recovery.contacts_initial_collection_1091(text,text,jsonb) from public,anon,authenticated,service_role;

create or replace function public.contacts_with_recovery_1098(p_operation text, p_args jsonb, p_proof jsonb)
returns jsonb language plpgsql volatile security definer set search_path = pg_catalog as $$
declare
  a record;
  p record;
  v_workspace text;
  v_location text;
  v_result jsonb;
begin
  perform set_config('okado.contacts_recovery_1098', '', true);
  perform set_config('okado.contacts_workspace_1098', '', true);
  perform set_config('okado.contacts_reconcile_1098', '', true);
  select * into a from jsonb_to_record(p_args) as x(
    p_user text, p_workspace text, p_location text, p_query text, p_page integer, p_limit integer,
    p_crm_verified boolean, p_anchor text, p_source text, p_marketing text, p_sort text,
    p_event text, p_loyalty_scope uuid, p_seed_limit integer, p_work_limit integer);
  select * into p from jsonb_to_record(p_proof) as x(
    generation uuid, revision bigint, receipt uuid, "expiresAt" timestamptz);

  v_workspace := a.p_workspace;
  v_location := a.p_location;
  if p_operation = 'tick' or (p_operation='recover' and p_proof is null) then
    select m.workspace_id into v_workspace from public.merchants m
      where m.id = v_location and m.location_status = 'active' for share;
  elsif p_operation = 'recover' then
    perform 1 from crm_source_recovery.checkpoint where singleton for share;
    select b.workspace_id, b.location_id into v_workspace, v_location
    from public.contacts_projection_bootstrap_1091 b
    join public.merchants m on m.id = b.location_id and m.workspace_id = b.workspace_id and m.location_status = 'active'
    where b.location_id=coalesce(public.contacts_projection_pilot_location_1091(),b.location_id)
      and crm_source_recovery.segment_state(b.workspace_id,'leads',p.generation,p.revision,p.receipt,p."expiresAt") = 'ready'
    order by b.scan_complete and not public.contacts_projection_manual_needs_work_1091(b.workspace_id,b.location_id),
      b.updated_at,b.workspace_id,b.location_id
    for update of b skip locked limit 1;
    if not found then return jsonb_build_object('status','idle'); end if;
  end if;

  if p_proof is null and (p_operation in ('tick','recover')
    or (p_operation in ('loyalty_projection','detail') and a.p_limit between 1 and 100))
  then
    perform 1 from crm_source_recovery.checkpoint where singleton and not armed and suspended for share;
    if found then
      perform 1 from public.contacts_projection_capture_1091 c
      join public.merchants m on m.id=c.pilot_location
      where c.singleton and c.pilot_current_sources and c.enabled and c.pilot_location=v_location
        and m.workspace_id=v_workspace and m.location_status='active'
      for share of c,m;
      if found then
        perform set_config('okado.contacts_recovery_1098', '{"current_sources":true}', true);
        perform set_config('okado.contacts_workspace_1098', v_workspace, true);
        if p_operation = 'recover' then perform set_config('okado.contacts_reconcile_1098', 'on', true); end if;
      end if;
    end if;
  elsif crm_source_recovery.segment_state(v_workspace, 'leads', p.generation, p.revision, p.receipt, p."expiresAt") = 'ready' then
    if crm_source_recovery.lock_segment(v_workspace, 'leads', p.generation, p.revision, p.receipt, p."expiresAt") = 'ready' then
      perform set_config('okado.contacts_recovery_1098', (p_proof - 'current_sources')::text, true);
      perform set_config('okado.contacts_workspace_1098', v_workspace, true);
      if p_operation = 'recover' then perform set_config('okado.contacts_reconcile_1098', 'on', true); end if;
    end if;
  end if;

  case p_operation
    when 'history' then
      v_result := public.contacts_history_list_1091(a.p_user,a.p_workspace,a.p_location,a.p_query,a.p_page,a.p_limit,
        a.p_crm_verified,a.p_anchor,a.p_source,a.p_marketing,a.p_sort);
    when 'detail' then
      v_result := public.contacts_history_detail_b2(a.p_user,a.p_workspace,a.p_location,a.p_page,a.p_limit,
        a.p_crm_verified,a.p_anchor,a.p_event,a.p_loyalty_scope);
    when 'projection' then
      v_result := public.contacts_projection_b1_list_1091(a.p_user,a.p_workspace,a.p_location,a.p_query,a.p_page,a.p_limit,
        a.p_source,a.p_marketing,a.p_sort);
    when 'loyalty_projection' then
      v_result := public.contacts_projection_b2_list_1091(a.p_user,a.p_workspace,a.p_location,a.p_query,a.p_page,a.p_limit,
        a.p_source,a.p_marketing,a.p_sort,a.p_loyalty_scope);
    when 'tick', 'recover' then
      v_result := public.contacts_projection_tick_1091(v_location,a.p_seed_limit,a.p_work_limit);
    else raise exception 'Unknown contacts recovery operation';
  end case;

  if p_operation in ('history','detail') and v_result->'authorized'='true'::jsonb
    and v_result->'historicalIncomplete'='false'::jsonb
  then
    v_result:=crm_source_recovery.contacts_initial_collection_1091(v_location,v_workspace,v_result);
  end if;

  perform set_config('okado.contacts_recovery_1098', '', true);
  perform set_config('okado.contacts_workspace_1098', '', true);
  perform set_config('okado.contacts_reconcile_1098', '', true);
  if p_operation not in ('tick','recover') and p."expiresAt" <= clock_timestamp() then return null; end if;
  return v_result;
end
$$;
create or replace function public.contacts_projection_ingest_lead_1091()
returns text language plpgsql security definer set search_path=pg_catalog,public as $$
declare item public.contacts_projection_pending_1091%rowtype; fact record; canonical text; has_fact boolean;
  changed_groups jsonb; entry record;
  target constant text := public.contacts_projection_pilot_location_1091();
begin
  if public.contacts_history_erasure_unverified_1091() then return 'blocked'; end if;
  select q.* into item from public.contacts_projection_pending_1091 q
  where not exists (
    select 1 from public.campaigns c join public.merchants m on m.id=c.merchant_id
    where c.id=q.campaign_id and (target is null or c.merchant_id=target) and not crm_source_recovery.contacts_covered(m.workspace_id)
  ) and not exists (
    select 1 from public.contacts_projection_sources_1091 s
    where s.source_kind='lead' and s.source_id=q.lead_id
      and not crm_source_recovery.contacts_covered(s.workspace_id)
  )
  order by q.priority,q.queued_at,q.lead_id,q.campaign_id
    for update skip locked limit 1;
  if not found then return 'idle'; end if;
  perform pg_advisory_xact_lock(hashtextextended('contacts-lead:'||item.lead_id,0));
  select m.workspace_id::text as workspace_id,m.id::text as location_id,l.id::text as source_id,
    l.first_name,l.email,l.created_at
  into fact from public.leads l join public.campaigns c on c.id=l.campaign_id
  join public.merchants m on m.id=c.merchant_id and m.location_status='active'
  where l.id::text=item.lead_id and l.campaign_id::text=item.campaign_id
    and (target is null or m.id=target)
    and public.contacts_history_lead_visible_1091(m.workspace_id,l.id::text) is true
    and not exists(select 1 from public.archived_leads a where a.id=l.id);
  has_fact:=found;
  select coalesce(jsonb_agg(jsonb_build_object('workspace_id',s.workspace_id,'location_id',s.location_id,'group_key',s.group_key)),'[]'::jsonb)
    into changed_groups from public.contacts_projection_sources_1091 s where s.source_kind='lead' and s.source_id=item.lead_id and (target is null or s.location_id=target);
  if has_fact then
    canonical:=public.contacts_history_email_1091(fact.email);
    changed_groups:=changed_groups||jsonb_build_array(jsonb_build_object('workspace_id',fact.workspace_id,'location_id',fact.location_id,
      'group_key',case when canonical is null then 'source:legacy:'||fact.source_id else 'email:'||canonical end));
  end if;
  -- A deterministic order prevents cross-group moves from taking locks in
  -- opposite orders; no lock is taken on the customer game path.
  for entry in select distinct x.workspace_id,x.location_id,x.group_key
    from jsonb_to_recordset(changed_groups) as x(workspace_id text,location_id text,group_key text)
    order by x.workspace_id,x.location_id,x.group_key loop
    perform pg_advisory_xact_lock(hashtextextended(jsonb_build_array('contacts-group',entry.workspace_id,entry.location_id,entry.group_key)::text,0));
  end loop;
  if has_fact then
    delete from public.contacts_projection_sources_1091 s
      where s.source_kind='lead' and s.source_id=item.lead_id and (target is null or s.location_id=target)
        and (s.workspace_id,s.location_id) is distinct from (fact.workspace_id,fact.location_id);
    insert into public.contacts_projection_sources_1091
      (workspace_id,location_id,source_kind,source_id,group_key,source_revision,source_at,first_name,email,source_parent_id)
    values(fact.workspace_id,fact.location_id,'lead',fact.source_id,
      case when canonical is null then 'source:legacy:'||fact.source_id else 'email:'||canonical end,
      item.revision,fact.created_at,fact.first_name,fact.email,item.campaign_id)
    on conflict(workspace_id,location_id,source_kind,source_id) do update set
      group_key=excluded.group_key,source_revision=excluded.source_revision,source_at=excluded.source_at,
      first_name=excluded.first_name,email=excluded.email,source_parent_id=excluded.source_parent_id
      where public.contacts_projection_sources_1091.source_revision<excluded.source_revision;
  else
    delete from public.contacts_projection_sources_1091 s where s.source_kind='lead'
      and s.source_id=item.lead_id and s.source_parent_id=item.campaign_id
      and (target is null or s.location_id=target);
  end if;
  for entry in select distinct x.workspace_id,x.location_id,x.group_key
    from jsonb_to_recordset(changed_groups) as x(workspace_id text,location_id text,group_key text)
    order by x.workspace_id,x.location_id,x.group_key loop
    perform public.contacts_projection_refresh_lead_group_1091(entry.workspace_id,entry.location_id,entry.group_key);
  end loop;
  delete from public.contacts_projection_pending_1091 where lead_id=item.lead_id
    and campaign_id=item.campaign_id and revision=item.revision;
  return 'processed';
end $$;
create or replace function public.contacts_projection_ingest_manual_1091()
returns text language plpgsql security definer set search_path=pg_catalog,public as $$
declare item public.contacts_projection_crm_pending_1091%rowtype; changed jsonb; facts jsonb; entry record;
  target constant text := public.contacts_projection_pilot_location_1091();
begin
  if public.contacts_history_erasure_unverified_1091() then return 'blocked'; end if;
  select q.* into item from public.contacts_projection_crm_pending_1091 q
  where not exists (
    select 1 from public.crm_contacts c where c.id=q.contact_id
      and not crm_source_recovery.contacts_covered(c.workspace_id)
  ) and not exists (
    select 1 from public.contacts_projection_sources_1091 s
    where s.source_kind='crm' and s.source_parent_id=q.contact_id::text
      and not crm_source_recovery.contacts_covered(s.workspace_id)
  )
  order by q.priority,q.queued_at,q.contact_id for update skip locked limit 1;
  if not found then return 'idle'; end if;
  perform pg_advisory_xact_lock(hashtextextended('contacts-crm:'||item.contact_id::text,0));
  -- Use one copy of the authoritative rows for both group locking and writes.
  -- If an assignment changes concurrently, the reader fences the old copy
  -- until it is reconciled. A different group must never slip past the locks.
  select coalesce(jsonb_agg(to_jsonb(f)||jsonb_build_object('display_name',nullif(concat_ws(' ',c.manual_first_name,c.manual_last_name),''))),'[]'::jsonb) into facts
    from public.contacts_projection_manual_facts_1091(target,item.contact_id) f
    join public.crm_contacts c on c.id=f.contact_id and c.scope_id=f.scope_id and c.workspace_id=f.workspace_id;
  with affected as (
    select s.workspace_id,s.location_id,s.group_key from public.contacts_projection_sources_1091 s
      where s.source_kind='crm' and s.source_parent_id=item.contact_id::text and (target is null or s.location_id=target)
    union
    select f.workspace_id,f.location_id,f.group_key
      from jsonb_to_recordset(facts) as f(workspace_id text,location_id text,group_key text)
  ) select coalesce(jsonb_agg(to_jsonb(affected)),'[]'::jsonb) into changed from affected;
  for entry in select distinct x.workspace_id,x.location_id,x.group_key from jsonb_to_recordset(changed) as x(workspace_id text,location_id text,group_key text)
    order by x.workspace_id,x.location_id,x.group_key loop
    perform pg_advisory_xact_lock(hashtextextended(jsonb_build_array('contacts-group',entry.workspace_id,entry.location_id,entry.group_key)::text,0));
  end loop;
  delete from public.contacts_projection_sources_1091 where source_kind='crm' and source_parent_id=item.contact_id::text and (target is null or location_id=target);
  insert into public.contacts_projection_sources_1091(workspace_id,location_id,source_kind,source_id,group_key,source_revision,source_at,first_name,email,source_parent_id)
    select f.workspace_id,f.location_id,'crm',f.source_id,f.group_key,item.revision,f.source_at,f.display_name,f.email,f.contact_id::text
    from jsonb_to_recordset(facts) as f(workspace_id text,location_id text,source_id text,
      group_key text,source_at timestamptz,email text,contact_id uuid,display_name text);
  for entry in select distinct x.workspace_id,x.location_id,x.group_key from jsonb_to_recordset(changed) as x(workspace_id text,location_id text,group_key text)
    order by x.workspace_id,x.location_id,x.group_key loop
    perform public.contacts_projection_refresh_lead_group_1091(entry.workspace_id,entry.location_id,entry.group_key);
  end loop;
  delete from public.contacts_projection_crm_pending_1091 where contact_id=item.contact_id and revision=item.revision;
  return 'processed';
end $$;

create or replace function public.contacts_projection_capture_transition_1091()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  if new.enabled is distinct from old.enabled then
    update public.contacts_projection_bootstrap_1091 set cursor_id=null,scan_complete=false,updated_at=clock_timestamp()
      where location_id=coalesce(new.pilot_location,location_id);
  end if;
  return new;
end $$;
create or replace function public.contacts_projection_campaign_move_1091()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  if new.merchant_id is distinct from old.merchant_id and coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false) then
    update public.contacts_projection_bootstrap_1091 set cursor_id=null,scan_complete=false,updated_at=clock_timestamp()
      where location_id in (old.merchant_id::text,new.merchant_id::text)
        and location_id=coalesce(public.contacts_projection_pilot_location_1091(),location_id);
  end if;
  return new;
end $$;

create function public.contacts_projection_pilot_work_1091(p_location text, p_maintenance boolean, p_proof jsonb)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog as $$
begin
  if p_location is null or p_location is distinct from public.contacts_projection_pilot_location_1091() then
    return jsonb_build_object('status','unavailable');
  end if;
  return public.contacts_with_recovery_1098(
    case when p_maintenance then 'recover' else 'tick' end,
    jsonb_build_object('p_location',p_location,'p_seed_limit',100,'p_work_limit',20),p_proof);
end
$$;
revoke all on function public.contacts_projection_pilot_work_1091(text,boolean,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.contacts_projection_pilot_work_1091(text,boolean,jsonb) to service_role;

commit;
