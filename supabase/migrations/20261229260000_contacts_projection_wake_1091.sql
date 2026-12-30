begin;
set local search_path=pg_catalog,public;

-- Internal checkpoint, not a proof of erasure coverage or permission to read.
create table public.contacts_projection_bootstrap_1091 (
  workspace_id text not null,location_id text not null,cursor_id text,
  scan_complete boolean not null default false,updated_at timestamptz not null default clock_timestamp(),
  primary key(workspace_id,location_id)
);
alter table public.contacts_projection_bootstrap_1091 enable row level security;
revoke all on public.contacts_projection_bootstrap_1091 from public,anon,authenticated,service_role;
create or replace function public.contacts_projection_bootstrap_complete_1091(p_workspace text,p_location text)
returns boolean language sql stable set search_path=pg_catalog,public as $$
  select exists(select 1 from public.contacts_projection_bootstrap_1091 b
    where b.workspace_id=p_workspace and b.location_id=p_location and b.scan_complete)
$$;
revoke all on function public.contacts_projection_bootstrap_complete_1091(text,text) from public,anon,authenticated,service_role;
-- Fail-closed reader still checks sources. The subsequent reconciliation
-- migration replaces this private no-op with the bounded authoritative scan.
create function public.contacts_projection_reconcile_1091(p_location text,p_limit integer)
returns integer language sql stable set search_path=pg_catalog as $$ select 0 $$;
revoke all on function public.contacts_projection_reconcile_1091(text,integer) from public,anon,authenticated,service_role;

-- B1 installs the CRM worker after the existing game worker.
create function public.contacts_projection_tick_manual_1091(text,integer,integer)
returns jsonb language sql volatile set search_path=pg_catalog as $$ select '{"seeded":0,"processed":0}'::jsonb $$;
revoke all on function public.contacts_projection_tick_manual_1091(text,integer,integer) from public,anon,authenticated,service_role;
create function public.contacts_projection_manual_needs_work_1091(text,text)
returns boolean language sql stable set search_path=pg_catalog as $$ select false $$;
revoke all on function public.contacts_projection_manual_needs_work_1091(text,text) from public,anon,authenticated,service_role;

-- Service-only bounded wake. Its checkpoint and queue consumption commit in
-- one transaction; failed or interrupted attempts are safe to retry. It is
-- inert until capture is separately enabled and the existing barrier passes.
create function public.contacts_projection_tick_1091(p_location text,p_seed_limit integer,p_work_limit integer)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare v_workspace text; v_cursor text; v_complete boolean; v_page jsonb; v_seeded integer:=0; v_processed integer:=0; v_outcome text; v_manual jsonb;
begin
  if p_location is null or length(p_location)>200 or p_seed_limit not between 1 and 200
    or p_seed_limit is null or p_work_limit not between 1 and 50 or p_work_limit is null then raise exception 'Invalid projection wake'; end if;
  if public.contacts_history_erasure_unverified_1091() then return jsonb_build_object('status','blocked'); end if;
  if not coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false) then return jsonb_build_object('status','disabled'); end if;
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

-- Reuse an existing authenticated maintenance invocation; no scheduler is
-- created here. SKIP LOCKED avoids two maintenance workers sharing a cursor.
create function public.contacts_projection_recover_1091(p_seed_limit integer,p_work_limit integer)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare v_location text;
begin
  if p_seed_limit is null or p_seed_limit not between 1 and 200 or p_work_limit is null or p_work_limit not between 1 and 50 then raise exception 'Invalid projection recovery'; end if;
  if public.contacts_history_erasure_unverified_1091() then return jsonb_build_object('status','blocked'); end if;
  if not coalesce((select enabled from public.contacts_projection_capture_1091 where singleton),false) then return jsonb_build_object('status','disabled'); end if;
  select b.location_id into v_location from public.contacts_projection_bootstrap_1091 b
    join public.merchants m on m.id=b.location_id and m.workspace_id=b.workspace_id and m.location_status='active'
    where not b.scan_complete or exists(select 1 from public.contacts_projection_pending_1091)
      or public.contacts_projection_manual_needs_work_1091(b.workspace_id,b.location_id)
    order by b.scan_complete,b.updated_at,b.workspace_id,b.location_id for update of b skip locked limit 1;
  if not found then return jsonb_build_object('status','idle'); end if;
  return public.contacts_projection_tick_1091(v_location,p_seed_limit,p_work_limit);
end $$;
revoke all on function public.contacts_projection_tick_1091(text,integer,integer) from public,anon,authenticated,service_role;
grant execute on function public.contacts_projection_tick_1091(text,integer,integer) to service_role;
revoke all on function public.contacts_projection_recover_1091(integer,integer) from public,anon,authenticated,service_role;
grant execute on function public.contacts_projection_recover_1091(integer,integer) to service_role;
commit;
