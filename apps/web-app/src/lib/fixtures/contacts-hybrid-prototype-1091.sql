-- Synthetic prototype only. This is not a migration or a production reader.
-- In particular, p_coverage is a test adapter, not an erasure witness.
create schema contacts_hybrid_fixture_1091;

create table contacts_hybrid_fixture_1091.sources (
  workspace_id text not null, location_id text not null, source_kind text not null, source_id text not null,
  revision bigint not null check (revision > 0), group_key text, first_name text, happened_at timestamptz,
  marketing_state text, erased boolean not null default false,
  primary key (workspace_id,location_id,source_kind,source_id)
);
create index on contacts_hybrid_fixture_1091.sources(workspace_id,location_id,group_key) where not erased;
create table contacts_hybrid_fixture_1091.groups (
  workspace_id text not null, location_id text not null, group_key text not null,
  first_name text, facts bigint not null, first_at timestamptz, last_at timestamptz, opposed boolean not null,
  primary key (workspace_id,location_id,group_key)
);
create index on contacts_hybrid_fixture_1091.groups(workspace_id,location_id,last_at desc,group_key);
create table contacts_hybrid_fixture_1091.events (
  workspace_id text not null, location_id text not null, event_id text not null,
  primary key (workspace_id,location_id,event_id)
);
-- Independent synthetic source and append-only work queue. Neither is
-- connected to real leads, game triggers, production schedulers or APIs.
create table contacts_hybrid_fixture_1091.synthetic_leads (
  workspace_id text not null, location_id text not null, source_id text not null,
  revision bigint not null check (revision>0), event_id text not null check (length(event_id)>0),
  first_name text, email text, happened_at timestamptz, marketing_state text, erased boolean not null default false,
  primary key(workspace_id,location_id,source_id)
);
create table contacts_hybrid_fixture_1091.pending (
  id bigint generated always as identity primary key,
  workspace_id text not null, location_id text not null, source_id text not null, event_id text not null,
  processed boolean not null default false,
  unique(workspace_id,location_id,event_id)
);
create index on contacts_hybrid_fixture_1091.pending(workspace_id,location_id,id) where not processed;
alter table contacts_hybrid_fixture_1091.sources enable row level security;
alter table contacts_hybrid_fixture_1091.groups enable row level security;
alter table contacts_hybrid_fixture_1091.events enable row level security;
alter table contacts_hybrid_fixture_1091.synthetic_leads enable row level security;
alter table contacts_hybrid_fixture_1091.pending enable row level security;
revoke all on schema contacts_hybrid_fixture_1091 from public, anon, authenticated, service_role;
revoke all on all tables in schema contacts_hybrid_fixture_1091 from public, anon, authenticated, service_role;

create function contacts_hybrid_fixture_1091.apply_fact(
  p_workspace text,p_site text,p_kind text,p_source text,p_event text,p_revision bigint,
  p_first text,p_email text,p_at timestamptz,p_marketing text,p_erased boolean,p_coverage boolean
) returns text language plpgsql set search_path=pg_catalog,public,contacts_hybrid_fixture_1091 as $$
declare old_row contacts_hybrid_fixture_1091.sources%rowtype; old_key text; new_key text; k text; canonical text;
begin
  if p_coverage is distinct from true then return 'hold_coverage'; end if;
  if coalesce(length(p_workspace),0)=0 or coalesce(length(p_site),0)=0 or coalesce(length(p_kind),0)=0
    or coalesce(length(p_source),0)=0 or coalesce(length(p_event),0)=0 or p_revision is null or p_revision<1
    or p_erased is null or (not p_erased and (p_at is null or p_marketing is null or p_marketing not in ('unknown','opposed','refused'))) then
    raise exception 'Invalid synthetic fact';
  end if;
  -- Source lock first, then both group locks in a stable order. Locks protect
  -- only the synthetic projection; game events are deliberately not wired.
  perform pg_advisory_xact_lock(hashtextextended(jsonb_build_array('source',p_workspace,p_site,p_kind,p_source)::text,0));
  select * into old_row from contacts_hybrid_fixture_1091.sources
    where workspace_id=p_workspace and location_id=p_site and source_kind=p_kind and source_id=p_source;
  if found and old_row.erased then return 'hold_erased'; end if;
  if found and p_revision<=old_row.revision then return 'stale'; end if;
  if exists(select 1 from contacts_hybrid_fixture_1091.events where workspace_id=p_workspace and location_id=p_site and event_id=p_event) then return 'duplicate'; end if;
  old_key:=old_row.group_key;
  if not p_erased then
    canonical:=public.contacts_history_email_1091(p_email);
    new_key:=case when canonical is null then 'source:'||p_kind||':'||p_source else 'email:'||canonical end;
  end if;
  for k in select distinct value from unnest(array[old_key,new_key]) value where value is not null order by value loop
    perform pg_advisory_xact_lock(hashtextextended(jsonb_build_array('group',p_workspace,p_site,k)::text,0));
  end loop;
  insert into contacts_hybrid_fixture_1091.events values(p_workspace,p_site,p_event);
  insert into contacts_hybrid_fixture_1091.sources(workspace_id,location_id,source_kind,source_id,revision,group_key,first_name,happened_at,marketing_state,erased)
    values(p_workspace,p_site,p_kind,p_source,p_revision,new_key,case when p_erased then null else p_first end,
      case when p_erased then null else p_at end,case when p_erased then null else p_marketing end,p_erased)
    on conflict(workspace_id,location_id,source_kind,source_id) do update set revision=excluded.revision,
      group_key=excluded.group_key,first_name=excluded.first_name,happened_at=excluded.happened_at,
      marketing_state=excluded.marketing_state,erased=excluded.erased;
  for k in select distinct value from unnest(array[old_key,new_key]) value where value is not null order by value loop
    delete from contacts_hybrid_fixture_1091.groups where workspace_id=p_workspace and location_id=p_site and group_key=k;
    insert into contacts_hybrid_fixture_1091.groups(workspace_id,location_id,group_key,first_name,facts,first_at,last_at,opposed)
      select p_workspace,p_site,k,
        (array_agg(btrim(first_name) order by happened_at desc,source_kind desc,source_id desc)
          filter(where length(btrim(coalesce(first_name,'')))>0))[1],
        count(*),min(happened_at),max(happened_at),bool_or(marketing_state='opposed')
      from contacts_hybrid_fixture_1091.sources where workspace_id=p_workspace and location_id=p_site and group_key=k and not erased
      having count(*)>0;
  end loop;
  return case when p_erased then 'erased' else 'applied' end;
end $$;
revoke all on function contacts_hybrid_fixture_1091.apply_fact(text,text,text,text,text,bigint,text,text,timestamptz,text,boolean,boolean) from public, anon, authenticated, service_role;

create function contacts_hybrid_fixture_1091.enqueue_synthetic()
returns trigger language plpgsql set search_path=pg_catalog,contacts_hybrid_fixture_1091 as $$
begin
  insert into contacts_hybrid_fixture_1091.pending(workspace_id,location_id,source_id,event_id)
    values(new.workspace_id,new.location_id,new.source_id,new.event_id);
  return new;
end $$;
revoke all on function contacts_hybrid_fixture_1091.enqueue_synthetic() from public, anon, authenticated, service_role;
create trigger synthetic_lead_queue after insert or update on contacts_hybrid_fixture_1091.synthetic_leads
  for each row execute function contacts_hybrid_fixture_1091.enqueue_synthetic();

create function contacts_hybrid_fixture_1091.guard_synthetic_source()
returns trigger language plpgsql set search_path=pg_catalog,contacts_hybrid_fixture_1091 as $$
begin
  if new.workspace_id is distinct from old.workspace_id or new.location_id is distinct from old.location_id
    or new.source_id is distinct from old.source_id then raise exception 'Synthetic source relocation requires a separate protocol'; end if;
  if new.revision<=old.revision then raise exception 'Synthetic source revision must advance'; end if;
  return new;
end $$;
revoke all on function contacts_hybrid_fixture_1091.guard_synthetic_source() from public, anon, authenticated, service_role;
create trigger synthetic_lead_guard before update on contacts_hybrid_fixture_1091.synthetic_leads
  for each row execute function contacts_hybrid_fixture_1091.guard_synthetic_source();

create function contacts_hybrid_fixture_1091.process_synthetic_next(p_workspace text,p_site text,p_coverage boolean)
returns text language plpgsql set search_path=pg_catalog,contacts_hybrid_fixture_1091 as $$
declare item contacts_hybrid_fixture_1091.pending%rowtype; fact contacts_hybrid_fixture_1091.synthetic_leads%rowtype; outcome text;
begin
  if p_coverage is distinct from true then return 'hold_coverage'; end if;
  select * into item from contacts_hybrid_fixture_1091.pending
    where workspace_id=p_workspace and location_id=p_site and not processed order by id
    for update skip locked limit 1;
  if not found then return 'idle'; end if;
  select * into fact from contacts_hybrid_fixture_1091.synthetic_leads
    where workspace_id=item.workspace_id and location_id=item.location_id and source_id=item.source_id;
  if not found then return 'hold_missing_source'; end if;
  outcome:=contacts_hybrid_fixture_1091.apply_fact(item.workspace_id,item.location_id,'game',item.source_id,item.event_id,
    fact.revision,fact.first_name,fact.email,fact.happened_at,fact.marketing_state,fact.erased,p_coverage);
  if outcome in ('applied','stale','duplicate','erased','hold_erased') then
    update contacts_hybrid_fixture_1091.pending set processed=true where id=item.id;
  end if;
  return outcome;
end $$;
revoke all on function contacts_hybrid_fixture_1091.process_synthetic_next(text,text,boolean) from public, anon, authenticated, service_role;

-- Test-only bounded initialization/reconciliation. Resuming consumes the same
-- queue and never treats the synthetic coverage switch as a production proof.
create function contacts_hybrid_fixture_1091.process_synthetic_batch(p_workspace text,p_site text,p_coverage boolean,p_limit integer)
returns jsonb language plpgsql set search_path=pg_catalog,contacts_hybrid_fixture_1091 as $$
declare outcome text; processed integer:=0;
begin
  if p_limit is null or p_limit<1 or p_limit>100 then raise exception 'Invalid synthetic batch size'; end if;
  if p_coverage is distinct from true then return jsonb_build_object('processed',0,'status','hold_coverage'); end if;
  while processed<p_limit loop
    outcome:=contacts_hybrid_fixture_1091.process_synthetic_next(p_workspace,p_site,p_coverage);
    if outcome in ('idle','hold_coverage','hold_missing_source') then
      return jsonb_build_object('processed',processed,'status',outcome);
    end if;
    processed:=processed+1;
  end loop;
  return jsonb_build_object('processed',processed,'status','limit');
end $$;
revoke all on function contacts_hybrid_fixture_1091.process_synthetic_batch(text,text,boolean,integer) from public, anon, authenticated, service_role;
