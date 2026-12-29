begin;
set local search_path=pg_catalog,public;

-- A request key identifies one creation, not the program's business identity.
create table public.loyalty_creation_requests_1111 (
 workspace_id text not null,
 scope_id uuid not null,
 request_id uuid not null,
 merchant_user_id text not null,
 location_id text not null,
 request_payload jsonb not null,
 program_id uuid not null,
 created_at timestamptz not null default now(),
 primary key(workspace_id,scope_id,request_id),
 foreign key(workspace_id,scope_id,program_id) references public.loyalty_programs_1051(workspace_id,scope_id,id) on delete restrict
);
alter table public.loyalty_creation_requests_1111 enable row level security;
revoke all on public.loyalty_creation_requests_1111 from public,anon,authenticated,service_role;

create function public.loyalty_create_once_1111(p_user text,p_workspace text,p_location text,p_scope uuid,p_request uuid,p_threshold integer,p_reward text,p_conditions text,p_sites text[])
returns uuid language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare existing public.loyalty_creation_requests_1111%rowtype; payload jsonb; result_id uuid; site text;
begin
 if p_user is null or p_workspace is null or p_location is null or p_scope is null or p_request is null or p_threshold is null or p_reward is null or p_conditions is null or p_sites is null then return null; end if;
 -- This existing guard locks the scope and serializes competing creations.
 if not public.loyalty_config_access_1054(p_user,p_workspace,p_location,p_scope) then return null; end if;
 if cardinality(p_sites) not between 1 and 100 or not(p_location=any(p_sites)) or (select count(distinct x) from unnest(p_sites) x)<>cardinality(p_sites) then raise exception 'invalid sites'; end if;
 for site in select distinct x from unnest(p_sites) x order by x loop
  if not public.loyalty_pilot_site_allowed_1066(p_workspace,p_scope,site,false) then return null; end if;
 end loop;
 payload:=jsonb_build_object('threshold',p_threshold,'reward',btrim(p_reward),'conditions',btrim(p_conditions),'sites',(select jsonb_agg(x order by x) from unnest(p_sites) x));
 select * into existing from public.loyalty_creation_requests_1111 where workspace_id=p_workspace and scope_id=p_scope and request_id=p_request;
 if found then
  if existing.merchant_user_id<>p_user or existing.location_id<>p_location or existing.request_payload<>payload then raise exception 'creation request mismatch'; end if;
  return existing.program_id;
 end if;
 result_id:=public.loyalty_save_1054(p_user,p_workspace,p_location,p_scope,null,p_threshold,p_reward,p_conditions,p_sites);
 if result_id is null then return null; end if;
 insert into public.loyalty_creation_requests_1111(workspace_id,scope_id,request_id,merchant_user_id,location_id,request_payload,program_id)
 values(p_workspace,p_scope,p_request,p_user,p_location,payload,result_id);
 return result_id;
end $$;
revoke all on function public.loyalty_create_once_1111(text,text,text,uuid,uuid,integer,text,text,text[]) from public,anon,authenticated,service_role;
grant execute on function public.loyalty_create_once_1111(text,text,text,uuid,uuid,integer,text,text,text[]) to service_role;
commit;
