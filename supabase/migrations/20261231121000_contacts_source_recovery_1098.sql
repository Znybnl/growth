begin;

-- Only the service RPC establishes this transaction-local context, after it
-- has compared the independently verified server proof with the SQL state.
create function crm_source_recovery.contacts_covered(p_workspace text)
returns boolean language sql stable set search_path = pg_catalog as $$
  select exists (
    select 1 from jsonb_to_record(nullif(current_setting('okado.contacts_recovery_1098', true), '')::jsonb)
      as p(generation uuid, revision bigint, receipt uuid, "expiresAt" timestamptz)
    where crm_source_recovery.segment_state(p_workspace, 'leads', p.generation, p.revision, p.receipt, p."expiresAt") = 'ready'
  )
$$;

create or replace function public.contacts_history_erasure_unverified_1091()
returns boolean language sql stable set search_path = pg_catalog as $$
  select not crm_source_recovery.contacts_covered(current_setting('okado.contacts_workspace_1098', true))
$$;

create or replace function public.contacts_history_lead_visible_1091(p_workspace text, p_lead text)
returns boolean language sql stable set search_path = pg_catalog as $$
  select crm_source_recovery.contacts_covered(p_workspace) and exists (
    select 1 from public.leads l where l.id = p_lead
      and crm_source_recovery.source_erased(crm_source_recovery.source_key(l.id, l.created_at)) is false
  )
$$;

create or replace function public.contacts_projection_readiness_1091(p_workspace text, p_location text)
returns boolean language sql stable set search_path = pg_catalog as $$
  select crm_source_recovery.contacts_covered(p_workspace)
$$;

-- Keep B2's consistency comparison, with a set-based anti-join for erasures
-- and the same null semantics. No remote call or per-fact lead lookup.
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
    where s.workspace_id = p_workspace and s.location_id = p_location and s.source_kind = 'lead'
    and not exists (
      select 1 from public.leads l join public.campaigns c on c.id = l.campaign_id and c.merchant_id = p_location
      where l.id = s.source_id and l.campaign_id = s.source_parent_id
        and l.first_name is not distinct from s.first_name and l.email is not distinct from s.email
        and l.created_at = s.source_at and isfinite(l.created_at) and btrim(l.id) <> ''
        and not exists (select 1 from public.archived_leads a where a.id = l.id)
    )
  )
$$;

-- Preserve the existing RPCs for callers without a proof. They can still
-- read their independent sources. Only this allowlisted dispatch can carry
-- the temporary proof into the existing statements and queue workers.
create function public.contacts_with_recovery_1098(p_operation text, p_args jsonb, p_proof jsonb)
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
  if p_operation = 'tick' then
    select m.workspace_id into v_workspace from public.merchants m
      where m.id = v_location and m.location_status = 'active' for share;
  elsif p_operation = 'recover' then
    perform 1 from crm_source_recovery.checkpoint where singleton for share;
    select b.workspace_id, b.location_id into v_workspace, v_location
    from public.contacts_projection_bootstrap_1091 b
    join public.merchants m on m.id = b.location_id and m.workspace_id = b.workspace_id and m.location_status = 'active'
    where crm_source_recovery.segment_state(b.workspace_id,'leads',p.generation,p.revision,p.receipt,p."expiresAt") = 'ready'
    order by b.scan_complete and not public.contacts_projection_manual_needs_work_1091(b.workspace_id,b.location_id),
      b.updated_at,b.workspace_id,b.location_id
    for update of b skip locked limit 1;
    if not found then return jsonb_build_object('status','idle'); end if;
  end if;

  if crm_source_recovery.segment_state(v_workspace, 'leads', p.generation, p.revision, p.receipt, p."expiresAt") = 'ready' then
    if crm_source_recovery.lock_segment(v_workspace, 'leads', p.generation, p.revision, p.receipt, p."expiresAt") = 'ready' then
      perform set_config('okado.contacts_recovery_1098', p_proof::text, true);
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

  perform set_config('okado.contacts_recovery_1098', '', true);
  perform set_config('okado.contacts_workspace_1098', '', true);
  perform set_config('okado.contacts_reconcile_1098', '', true);
  if p_operation not in ('tick','recover') and p."expiresAt" <= clock_timestamp() then return null; end if;
  return v_result;
end
$$;

revoke all on function crm_source_recovery.contacts_covered(text) from public, anon, authenticated, service_role;
revoke all on function public.contacts_with_recovery_1098(text, jsonb, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.contacts_with_recovery_1098(text, jsonb, jsonb) to service_role;

create or replace function public.contacts_history_is_projection_1091(p_contact uuid)
returns boolean language plpgsql stable set search_path = pg_catalog as $body$
declare found_projection boolean;
begin
  -- In a pilot detail, imports and legacy CRM records cannot join a manual
  -- contact by address. Card-only reads use their independent exact link.
  if current_setting('okado.contacts_pilot_manual_detail_1098', true) = 'on'
    and not exists(select 1 from public.crm_contacts where id=p_contact and source='manual') then return true; end if;
  if to_regclass('public.crm_history_links_1038') is null then return false; end if;
  execute 'select exists(select 1 from public.crm_history_links_1038 where contact_id = $1)'
    into found_projection using p_contact;
  return found_projection;
end $body$;
-- Isolated one-site pilot. Existing B2 RPCs recheck row and operation rights.
-- A pilot call never accepts or inherits evidence for historical participations.
create function public.contacts_pilot_1098(p_operation text, p_scope uuid, p_args jsonb)
returns jsonb language plpgsql volatile security definer set search_path = pg_catalog as $$
declare
  a record;
  v_result jsonb;
  v_previous_recovery text;
  v_previous_workspace text;
  v_previous_manual_detail text;
begin
  select * into a from jsonb_to_record(p_args) as x(
    p_user text, p_workspace text, p_location text, p_query text, p_page integer, p_limit integer,
    p_anchor text, p_source text, p_marketing text, p_sort text, p_event text, p_loyalty_scope uuid,
    p_request uuid, p_contact uuid, p_point uuid, p_revision integer, p_email text,
    p_first_name text, p_last_name text, p_confirm_split boolean);
  perform 1 from public.merchant_workspace_memberships m
    join public.merchants l on l.id=a.p_location and l.workspace_id=m.workspace_id and l.location_status='active'
    join public.merchant_membership_locations ml on ml.membership_id=m.id and ml.merchant_id=l.id
    where m.merchant_user_id=a.p_user and m.workspace_id=a.p_workspace and m.status='active'
      and m.role in ('owner','admin','manager') for share of m,l,ml;
  if not found then return null; end if;

  perform 1 from public.customer_scopes sc where sc.id=p_scope and sc.workspace_id=a.p_workspace
    and sc.status='active' for update;
  if not found then return null; end if;
  perform 1 from public.customer_scope_locations sl
    where sl.workspace_id=a.p_workspace and (sl.location_id=a.p_location or sl.scope_id=p_scope) for share;
  if not exists (
    select 1 from public.customer_scope_locations sl where sl.workspace_id=a.p_workspace and sl.scope_id=p_scope
      and sl.location_id=a.p_location and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now())
  ) or exists (
    select 1 from public.customer_scope_locations sl where sl.workspace_id=a.p_workspace and sl.scope_id=p_scope
      and sl.location_id<>a.p_location
  ) or (select count(*) from public.customer_scope_locations sl where sl.workspace_id=a.p_workspace
      and sl.location_id=a.p_location and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now()))<>1
  then return null; end if;
  if a.p_loyalty_scope is distinct from p_scope then a.p_loyalty_scope := null; end if;
  if p_operation='list' and a.p_limit not between 1 and 100 then return null; end if;
  if p_operation='detail' and not coalesce(starts_with(a.p_anchor,'crm:'), false) then return null; end if;

  -- The hosted SQL owner cannot store custom settings in CREATE FUNCTION.
  v_previous_recovery := current_setting('okado.contacts_recovery_1098', true);
  v_previous_workspace := current_setting('okado.contacts_workspace_1098', true);
  v_previous_manual_detail := current_setting('okado.contacts_pilot_manual_detail_1098', true);
  perform set_config('okado.contacts_recovery_1098', '', true);
  perform set_config('okado.contacts_workspace_1098', '', true);
  perform set_config('okado.contacts_pilot_manual_detail_1098', '', true);

  case p_operation
    when 'list' then
      v_result := public.contacts_projection_b2_list_1091(a.p_user,a.p_workspace,a.p_location,a.p_query,a.p_page,a.p_limit,
        case when a.p_source='import' then 'game' else a.p_source end,a.p_marketing,a.p_sort,a.p_loyalty_scope);
    when 'detail' then
      perform set_config('okado.contacts_pilot_manual_detail_1098', 'on', true);
      v_result := public.contacts_history_detail_b2(a.p_user,a.p_workspace,a.p_location,a.p_page,a.p_limit,
        true,a.p_anchor,a.p_event,a.p_loyalty_scope);
    when 'card' then
      v_result := public.contacts_loyalty_card_b2(a.p_user,a.p_workspace,a.p_location,p_scope,a.p_contact,a.p_page,a.p_limit);
    when 'editor' then
      v_result := public.contacts_manual_editor_b2(a.p_user,a.p_workspace,a.p_location,p_scope,a.p_contact,a.p_point);
    when 'save' then
      v_result := public.contacts_manual_save_b2(a.p_user,a.p_workspace,a.p_location,p_scope,a.p_request,
        a.p_contact,a.p_point,a.p_revision,a.p_email,a.p_first_name,a.p_last_name,a.p_confirm_split);
    else raise exception 'Unknown Contacts pilot operation';
  end case;
  perform set_config('okado.contacts_recovery_1098', v_previous_recovery, true);
  perform set_config('okado.contacts_workspace_1098', v_previous_workspace, true);
  perform set_config('okado.contacts_pilot_manual_detail_1098', v_previous_manual_detail, true);
  return v_result;
end
$$;
revoke all on function public.contacts_pilot_1098(text,uuid,jsonb) from public, anon, authenticated, service_role;
grant execute on function public.contacts_pilot_1098(text,uuid,jsonb) to service_role;

-- Used after a legacy read and before publication. The server captures the
-- proof before issuing the read and must reuse that proof for this check.
create function public.crm_legacy_history_available_1098(p_location text, p_configured boolean, p_proof jsonb)
returns boolean language sql stable security definer set search_path = pg_catalog as $$
  select case when p_configured is false and not c.armed then true
    else exists (
      select 1 from public.merchants m
      cross join jsonb_to_record(p_proof) as p(generation uuid, revision bigint, receipt uuid, "expiresAt" timestamptz)
      where m.id = p_location
        and crm_source_recovery.segment_state(m.workspace_id,'leads',p.generation,p.revision,p.receipt,p."expiresAt") = 'ready'
    ) end
  from crm_source_recovery.checkpoint c where c.singleton
$$;
revoke all on function public.crm_legacy_history_available_1098(text, boolean, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.crm_legacy_history_available_1098(text, boolean, jsonb) to service_role;

create or replace function public.contacts_projection_ingest_lead_1091()
returns text language plpgsql security definer set search_path=pg_catalog,public as $$
declare item public.contacts_projection_pending_1091%rowtype; fact record; canonical text; has_fact boolean;
  changed_groups jsonb; entry record;
begin
  if public.contacts_history_erasure_unverified_1091() then return 'blocked'; end if;
  select q.* into item from public.contacts_projection_pending_1091 q
  where not exists (
    select 1 from public.campaigns c join public.merchants m on m.id=c.merchant_id
    where c.id=q.campaign_id and not crm_source_recovery.contacts_covered(m.workspace_id)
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
    and public.contacts_history_lead_visible_1091(m.workspace_id,l.id::text) is true
    and not exists(select 1 from public.archived_leads a where a.id=l.id);
  has_fact:=found;
  select coalesce(jsonb_agg(jsonb_build_object('workspace_id',s.workspace_id,'location_id',s.location_id,'group_key',s.group_key)),'[]'::jsonb)
    into changed_groups from public.contacts_projection_sources_1091 s where s.source_kind='lead' and s.source_id=item.lead_id;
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
      where s.source_kind='lead' and s.source_id=item.lead_id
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
      and s.source_id=item.lead_id and s.source_parent_id=item.campaign_id;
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
    from public.contacts_projection_manual_facts_1091(null,item.contact_id) f
    join public.crm_contacts c on c.id=f.contact_id and c.scope_id=f.scope_id and c.workspace_id=f.workspace_id;
  with affected as (
    select s.workspace_id,s.location_id,s.group_key from public.contacts_projection_sources_1091 s
      where s.source_kind='crm' and s.source_parent_id=item.contact_id::text
    union
    select f.workspace_id,f.location_id,f.group_key
      from jsonb_to_recordset(facts) as f(workspace_id text,location_id text,group_key text)
  ) select coalesce(jsonb_agg(to_jsonb(affected)),'[]'::jsonb) into changed from affected;
  for entry in select distinct x.workspace_id,x.location_id,x.group_key from jsonb_to_recordset(changed) as x(workspace_id text,location_id text,group_key text)
    order by x.workspace_id,x.location_id,x.group_key loop
    perform pg_advisory_xact_lock(hashtextextended(jsonb_build_array('contacts-group',entry.workspace_id,entry.location_id,entry.group_key)::text,0));
  end loop;
  delete from public.contacts_projection_sources_1091 where source_kind='crm' and source_parent_id=item.contact_id::text;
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

-- Discard source copies and their summaries in the same commit as the
-- confirmed erasure. Invalidate the affected bootstrap before exposure.
create index contacts_projection_source_erasure_1098 on public.contacts_projection_sources_1091
  (crm_source_recovery.source_key(source_id, source_at)) where source_kind = 'lead';

create function crm_source_recovery.discard_projected_sources()
returns trigger language plpgsql security definer set search_path = pg_catalog as $$
begin
  with removed as (
    delete from public.contacts_projection_sources_1091 s using recorded r
    where r.observed and s.source_kind = 'lead'
      and crm_source_recovery.source_key(s.source_id, s.source_at) = r.source_token
    returning s.workspace_id, s.location_id, s.group_key
  ), invalidated as (
    update public.contacts_projection_bootstrap_1091 b
      set cursor_id = null, scan_complete = false
      where exists (select 1 from removed r where (r.workspace_id,r.location_id)=(b.workspace_id,b.location_id))
  )
  delete from public.contacts_projection_groups_1091 g using removed r
    where (g.workspace_id,g.location_id,g.group_key) = (r.workspace_id,r.location_id,r.group_key);
  return null;
end
$$;
revoke all on function crm_source_recovery.discard_projected_sources() from public, anon, authenticated, service_role;
create trigger contacts_discard_erased_sources_1098 after update on crm_source_recovery.erasure
  referencing new table as recorded for each statement execute function crm_source_recovery.discard_projected_sources();
create or replace function public.contacts_projection_reconcile_1091(p_location text,p_limit integer)
returns integer language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare v_count integer;
begin
  if p_location is null or p_limit is null or p_limit not between 1 and 200 then raise exception 'Invalid projection reconciliation'; end if;
  -- The synchronous projection gate still checks for discrepancies. Leave the
  -- reconciliation scan to existing maintenance, outside routine event wakes.
  if current_setting('okado.contacts_reconcile_1098', true) is distinct from 'on' then return 0; end if;
  if public.contacts_history_erasure_unverified_1091() or not coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false) then return 0; end if;
  insert into public.contacts_projection_pending_1091(lead_id,campaign_id,priority)
  select s.source_id,s.source_parent_id,1 from public.contacts_projection_sources_1091 s
  left join public.leads l on l.id::text=s.source_id
  left join public.campaigns c on c.id=l.campaign_id and c.merchant_id=p_location
  left join crm_source_recovery.erasure erased on erased.observed
    and erased.source_token = crm_source_recovery.source_key(s.source_id,s.source_at)
  where s.location_id=p_location and s.source_kind='lead' and s.source_parent_id is not null
    and (l.id is null or c.id is null or l.campaign_id::text is distinct from s.source_parent_id
      or l.first_name is distinct from s.first_name or l.email is distinct from s.email or l.created_at is distinct from s.source_at
      or erased.source_token is not null or not isfinite(l.created_at) or btrim(l.id) = ''
      or exists(select 1 from public.archived_leads a where a.id=l.id))
  order by s.workspace_id,s.source_id limit p_limit on conflict(lead_id,campaign_id) do nothing;
  get diagnostics v_count=row_count;
  return v_count;
end $$;

commit;
