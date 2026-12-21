begin;
set local search_path = pg_catalog, public;

-- Private foundation only. No public route, feature activation, or historical import.
create table public.loyalty_programs_1051 (
 id uuid primary key default gen_random_uuid(), workspace_id text not null, scope_id uuid not null,
 active boolean not null default false, threshold integer not null default 10 check (threshold between 3 and 20),
 reward_terms jsonb not null check (jsonb_typeof(reward_terms) = 'object'),
 unique (workspace_id, scope_id, id),
 foreign key (workspace_id, scope_id) references public.customer_scopes(workspace_id,id) on delete restrict
);
create table public.loyalty_program_sites_1051 (
 workspace_id text not null, scope_id uuid not null, program_id uuid not null, location_id text not null,
 active boolean not null default false,
 primary key (program_id,location_id),
 foreign key (workspace_id,scope_id,program_id) references public.loyalty_programs_1051(workspace_id,scope_id,id) on delete restrict,
 foreign key (workspace_id,location_id) references public.merchants(workspace_id,id) on delete restrict
);
create unique index loyalty_one_active_program_per_site_1051 on public.loyalty_program_sites_1051(location_id) where active;
create table public.loyalty_cycles_1051 (
 id uuid primary key default gen_random_uuid(), workspace_id text not null, scope_id uuid not null,
 program_id uuid not null, contact_id uuid not null,
 threshold integer not null check (threshold between 3 and 20), reward_terms jsonb not null check(jsonb_typeof(reward_terms)='object'),
 started_at timestamptz not null default now(), completed_at timestamptz,
 unique(workspace_id,scope_id,program_id,contact_id,id),
 foreign key(workspace_id,scope_id,program_id) references public.loyalty_programs_1051(workspace_id,scope_id,id) on delete restrict,
 foreign key(workspace_id,scope_id,contact_id) references public.crm_contacts(workspace_id,scope_id,id) on delete restrict
);
create unique index loyalty_one_open_cycle_1051 on public.loyalty_cycles_1051(program_id,contact_id) where completed_at is null;
create table public.loyalty_stamps_1051 (
 id uuid primary key default gen_random_uuid(), workspace_id text not null, scope_id uuid not null,
 program_id uuid not null, contact_id uuid not null, cycle_id uuid not null, location_id text not null,
 action_key text not null check(length(action_key) between 1 and 200), created_at timestamptz not null default now(),
 unique(workspace_id,scope_id,action_key),
 foreign key(workspace_id,scope_id,program_id,contact_id,cycle_id) references public.loyalty_cycles_1051(workspace_id,scope_id,program_id,contact_id,id) on delete restrict,
 foreign key(program_id,location_id) references public.loyalty_program_sites_1051(program_id,location_id) on delete restrict
);
create table public.loyalty_rewards_1051 (
 id uuid primary key default gen_random_uuid(), workspace_id text not null, scope_id uuid not null,
 program_id uuid not null, contact_id uuid not null, cycle_id uuid not null unique,
 threshold integer not null, reward_terms jsonb not null, awarded_at timestamptz not null default now(),
 foreign key(workspace_id,scope_id,program_id,contact_id,cycle_id) references public.loyalty_cycles_1051(workspace_id,scope_id,program_id,contact_id,id) on delete restrict
);

-- Service-only operation. Callers must authenticate and authorize the actor before
-- calling. Locking the contact serializes concurrent cycles for that identity.
create function public.loyalty_stamp_1051(p_workspace text,p_scope uuid,p_program uuid,p_contact uuid,p_location text,p_action text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare existing public.loyalty_stamps_1051%rowtype; program public.loyalty_programs_1051%rowtype;
 cycle public.loyalty_cycles_1051%rowtype; stamp_id uuid; reward_id uuid; total integer;
begin
 if p_action is null or length(p_action) not between 1 and 200 then raise exception 'invalid action'; end if;
 -- A stable per-scope action lock prevents two identities racing the same key.
 perform pg_advisory_xact_lock(hashtextextended(p_workspace || ':' || p_scope::text || ':' || p_action, 0));
 select * into existing from public.loyalty_stamps_1051 where workspace_id=p_workspace and scope_id=p_scope and action_key=p_action;
 if found then
   if existing.program_id is distinct from p_program or existing.contact_id is distinct from p_contact or existing.location_id is distinct from p_location then raise exception 'action key conflict'; end if;
   select id into reward_id from public.loyalty_rewards_1051 where cycle_id=existing.cycle_id;
   return jsonb_build_object('stamp_id',existing.id,'cycle_id',existing.cycle_id,'reward_id',reward_id);
 end if;
 perform 1 from public.crm_contacts where workspace_id=p_workspace and scope_id=p_scope and id=p_contact for update;
 if not found then raise exception 'invalid contact'; end if;
 select * into program from public.loyalty_programs_1051 where workspace_id=p_workspace and scope_id=p_scope and id=p_program and active for share;
 if not found then raise exception 'invalid program'; end if;
 perform 1 from public.loyalty_program_sites_1051 ps join public.customer_scope_locations sl
 on sl.workspace_id=ps.workspace_id and sl.scope_id=ps.scope_id and sl.location_id=ps.location_id
 join public.customer_scopes s on s.workspace_id=ps.workspace_id and s.id=ps.scope_id
 where ps.workspace_id=p_workspace and ps.scope_id=p_scope and ps.program_id=p_program and ps.location_id=p_location and ps.active
 and s.status='active' and sl.valid_from <= now() and (sl.valid_until is null or sl.valid_until > now()) for share of ps,sl,s;
 if not found then raise exception 'invalid site'; end if;
 select * into cycle from public.loyalty_cycles_1051 where program_id=p_program and contact_id=p_contact and completed_at is null for update;
 if not found then
   insert into public.loyalty_cycles_1051(workspace_id,scope_id,program_id,contact_id,threshold,reward_terms)
   values(p_workspace,p_scope,p_program,p_contact,program.threshold,program.reward_terms) returning * into cycle;
 end if;
 insert into public.loyalty_stamps_1051(workspace_id,scope_id,program_id,contact_id,cycle_id,location_id,action_key)
 values(p_workspace,p_scope,p_program,p_contact,cycle.id,p_location,p_action) returning id into stamp_id;
 select count(*) into total from public.loyalty_stamps_1051 where cycle_id=cycle.id;
 if total=cycle.threshold then
   update public.loyalty_cycles_1051 set completed_at=now() where id=cycle.id;
   insert into public.loyalty_rewards_1051(workspace_id,scope_id,program_id,contact_id,cycle_id,threshold,reward_terms)
   values(p_workspace,p_scope,p_program,p_contact,cycle.id,cycle.threshold,cycle.reward_terms) returning id into reward_id;
 end if;
 return jsonb_build_object('stamp_id',stamp_id,'cycle_id',cycle.id,'reward_id',reward_id);
end $$;

alter table public.loyalty_programs_1051 enable row level security;
alter table public.loyalty_program_sites_1051 enable row level security;
alter table public.loyalty_cycles_1051 enable row level security;
alter table public.loyalty_stamps_1051 enable row level security;
alter table public.loyalty_rewards_1051 enable row level security;
revoke all on public.loyalty_programs_1051,public.loyalty_program_sites_1051,public.loyalty_cycles_1051,public.loyalty_stamps_1051,public.loyalty_rewards_1051 from public,anon,authenticated,service_role;
grant select,insert,update on public.loyalty_programs_1051,public.loyalty_program_sites_1051 to service_role;
grant select on public.loyalty_cycles_1051,public.loyalty_stamps_1051,public.loyalty_rewards_1051 to service_role;
revoke all on function public.loyalty_stamp_1051(text,uuid,uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.loyalty_stamp_1051(text,uuid,uuid,uuid,text,text) to service_role;
commit;
