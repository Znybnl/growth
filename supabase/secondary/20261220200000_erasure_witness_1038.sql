-- For a dedicated secondary project ONLY. Do not apply to the primary project.
begin;
create schema p103_erasure;
revoke all on schema p103_erasure from public, anon, authenticated;
grant usage on schema p103_erasure to service_role;
create table p103_erasure.head(singleton boolean primary key default true check(singleton),revision bigint not null default 0 check(revision>=0),tag text check(tag is null or tag ~ '^[0-9a-f]{64}$'));
insert into p103_erasure.head(singleton,revision,tag) values(true,0,null);
create table p103_erasure.events(revision bigint primary key check(revision>0),operation_id uuid unique not null,workspace_id text not null check(length(workspace_id) between 1 and 512),scope_id uuid not null,source_token text not null check(source_token ~ '^[0-9a-f]{64}$'),identity_token text not null check(identity_token ~ '^[0-9a-f]{64}$'));
alter table p103_erasure.head enable row level security;
alter table p103_erasure.events enable row level security;
revoke all on p103_erasure.head,p103_erasure.events from public,anon,authenticated,service_role;

create function p103_erasure.initialize(p_tag text) returns void language plpgsql security definer set search_path=pg_catalog,p103_erasure as $$
declare h p103_erasure.head%rowtype;
begin
  if p_tag is null or p_tag !~ '^[0-9a-f]{64}$' then raise exception 'Invalid head' using errcode='22023'; end if;
  select * into h from p103_erasure.head where singleton for update;
  if h.tag is null and h.revision=0 then update p103_erasure.head set tag=p_tag where singleton;
  elsif h.tag is distinct from p_tag or h.revision<>0 then raise exception 'Witness already initialized' using errcode='23505'; end if;
end $$;

create function p103_erasure.snapshot() returns jsonb language sql stable security definer set search_path=pg_catalog,p103_erasure as $$
  select jsonb_build_object('revision',h.revision,'tag',h.tag,'entries',coalesce(jsonb_agg(jsonb_build_object('revision',e.revision,'kind','erasure','operationId',e.operation_id::text,'workspaceId',e.workspace_id,'scopeId',e.scope_id::text,'sourceToken',e.source_token,'identityToken',e.identity_token) order by e.revision) filter(where e.revision is not null),'[]'::jsonb))
  from p103_erasure.head h left join p103_erasure.events e on true where h.singleton group by h.revision,h.tag
$$;

create function p103_erasure.append(p_expected bigint,p_previous_tag text,p_operation_id uuid,p_workspace_id text,p_scope_id uuid,p_source_token text,p_identity_token text,p_next_tag text) returns jsonb language plpgsql security definer set search_path=pg_catalog,p103_erasure as $$
declare h p103_erasure.head%rowtype; prior p103_erasure.events%rowtype;
begin
  select * into h from p103_erasure.head where singleton for update;
  if h.tag is null then raise exception 'Witness not initialized' using errcode='55000'; end if;
  select * into prior from p103_erasure.events where operation_id=p_operation_id;
  if found then
    if prior.workspace_id is distinct from p_workspace_id or prior.scope_id is distinct from p_scope_id or prior.source_token is distinct from p_source_token or prior.identity_token is distinct from p_identity_token then raise exception 'Operation conflict' using errcode='23505'; end if;
    return jsonb_build_object('eventRevision',prior.revision,'headRevision',h.revision,'headTag',h.tag,'replayed',true);
  end if;
  if p_expected is distinct from h.revision or p_previous_tag is distinct from h.tag then raise exception 'Witness version conflict' using errcode='40001'; end if;
  if p_operation_id is null or p_next_tag is null or p_next_tag !~ '^[0-9a-f]{64}$' then raise exception 'Invalid witness entry' using errcode='22023'; end if;
  insert into p103_erasure.events(revision,operation_id,workspace_id,scope_id,source_token,identity_token) values(h.revision+1,p_operation_id,p_workspace_id,p_scope_id,p_source_token,p_identity_token);
  update p103_erasure.head set revision=h.revision+1,tag=p_next_tag where singleton;
  return jsonb_build_object('eventRevision',h.revision+1,'headRevision',h.revision+1,'headTag',p_next_tag,'replayed',false);
end $$;
revoke all on function p103_erasure.initialize(text),p103_erasure.snapshot(),p103_erasure.append(bigint,text,uuid,text,uuid,text,text,text) from public,anon,authenticated,service_role;
grant execute on function p103_erasure.initialize(text),p103_erasure.snapshot(),p103_erasure.append(bigint,text,uuid,text,uuid,text,text,text) to service_role;
commit;
