begin;
set local search_path=pg_catalog,public;
create table public.loyalty_pilot_audit_1066 (
 id bigint generated always as identity primary key,
 workspace_id text not null, scope_id uuid not null, location_id text not null,
 actor_id text not null, previous_state text, new_state text not null,
 changed_at timestamptz not null default clock_timestamp(),
 foreign key(workspace_id,scope_id,location_id) references public.loyalty_pilot_authorizations_1066(workspace_id,scope_id,location_id) on delete restrict,
 check(previous_state is null or previous_state in ('active','suspended','revoked')),
 check(new_state in ('active','suspended','revoked'))
);
create index loyalty_pilot_audit_lookup_1066 on public.loyalty_pilot_audit_1066(workspace_id,scope_id,location_id,id desc);
alter table public.loyalty_pilot_audit_1066 enable row level security;
revoke all on public.loyalty_pilot_audit_1066 from public,anon,authenticated,service_role;

-- Service-only: the application authenticates an internal admin and supplies
-- the verified actor. The scope row lock matches merchant transaction order.
create function public.loyalty_pilot_admin_set_1066(p_actor text,p_workspace text,p_scope uuid,p_location text,p_state text)
returns boolean language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare previous text; scope_status text;
begin
 if p_actor is null or length(btrim(p_actor))=0 or length(p_actor)>200 or p_workspace is null or p_scope is null or p_location is null or p_state is null or p_state not in ('active','suspended','revoked') then return false; end if;
 select status into scope_status from public.customer_scopes where workspace_id=p_workspace and id=p_scope for update;
 if not found or (p_state='active' and scope_status <> 'active') then return false; end if;
 perform 1 from public.merchants where workspace_id=p_workspace and id=p_location for share;
 if not found then return false; end if;
 if p_state='active' then
  perform 1 from public.customer_scope_locations sl join public.merchants m on m.workspace_id=sl.workspace_id and m.id=sl.location_id
  where sl.workspace_id=p_workspace and sl.scope_id=p_scope and sl.location_id=p_location and m.location_status='active'
   and sl.valid_from<=clock_timestamp() and (sl.valid_until is null or sl.valid_until>clock_timestamp()) for share of sl,m;
  if not found then return false; end if;
 end if;
 select state into previous from public.loyalty_pilot_authorizations_1066 where workspace_id=p_workspace and scope_id=p_scope and location_id=p_location for update;
 if not found and p_state<>'active' then return false; end if;
 -- Revocation cannot be weakened to read-only suspension without an explicit reactivation.
 if previous='revoked' and p_state='suspended' then return false; end if;
 if previous=p_state then return true; end if;
 insert into public.loyalty_pilot_authorizations_1066(workspace_id,scope_id,location_id,state)
 values(p_workspace,p_scope,p_location,p_state)
 on conflict(workspace_id,scope_id,location_id) do update set state=excluded.state,updated_at=clock_timestamp();
 insert into public.loyalty_pilot_audit_1066(workspace_id,scope_id,location_id,actor_id,previous_state,new_state)
 values(p_workspace,p_scope,p_location,p_actor,previous,p_state);
 return true;
end $$;
revoke all on function public.loyalty_pilot_admin_set_1066(text,text,uuid,text,text) from public,anon,authenticated,service_role;
grant execute on function public.loyalty_pilot_admin_set_1066(text,text,uuid,text,text) to service_role;

create function public.loyalty_pilot_admin_list_1066()
returns jsonb language sql stable security definer set search_path=pg_catalog,public as $$
 select coalesce(jsonb_agg(jsonb_build_object('workspaceId',a.workspace_id,'scopeId',a.scope_id,'scopeName',s.display_name,
 'locationId',a.location_id,'locationName',m.company_name,'state',a.state,'changedAt',a.updated_at,
 'actorId',e.actor_id,'previousState',e.previous_state,'history',coalesce(h.events,'[]'::jsonb)) order by a.updated_at desc,a.workspace_id,a.scope_id,a.location_id),'[]'::jsonb)
 from (select * from public.loyalty_pilot_authorizations_1066 order by updated_at desc,workspace_id,scope_id,location_id limit 200) a
 join public.customer_scopes s on s.workspace_id=a.workspace_id and s.id=a.scope_id
 join public.merchants m on m.workspace_id=a.workspace_id and m.id=a.location_id
 left join lateral (select actor_id,previous_state from public.loyalty_pilot_audit_1066 e where e.workspace_id=a.workspace_id and e.scope_id=a.scope_id and e.location_id=a.location_id order by e.id desc limit 1) e on true
 left join lateral (
  select jsonb_agg(jsonb_build_object('actorId',x.actor_id,'previousState',x.previous_state,'newState',x.new_state,'changedAt',x.changed_at) order by x.id desc) events
  from (select id,actor_id,previous_state,new_state,changed_at from public.loyalty_pilot_audit_1066 history
   where history.workspace_id=a.workspace_id and history.scope_id=a.scope_id and history.location_id=a.location_id order by id desc limit 20) x
 ) h on true;
$$;
revoke all on function public.loyalty_pilot_admin_list_1066() from public,anon,authenticated,service_role;
grant execute on function public.loyalty_pilot_admin_list_1066() to service_role;
commit;
