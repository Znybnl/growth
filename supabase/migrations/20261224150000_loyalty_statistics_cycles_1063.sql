begin;
set local search_path = pg_catalog, public;

-- Preserve P1-12A.1 and its authorization in a private implementation.
alter function public.loyalty_statistics_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[]) rename to loyalty_statistics_base_1063;
revoke all on function public.loyalty_statistics_base_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[]) from public,anon,authenticated,service_role;

create index loyalty_stats_cycles_1063 on public.loyalty_cycles_1051 (workspace_id,scope_id,program_id,contact_id,started_at) include (completed_at);
create index loyalty_stats_cycles_completed_1063 on public.loyalty_cycles_1051 (workspace_id,scope_id,completed_at) include (program_id);
create index loyalty_stats_rewards_1063 on public.loyalty_rewards_1051 (workspace_id,scope_id,awarded_at) include (program_id);

create function public.loyalty_statistics_1063(
 p_user text, p_workspace text, p_location text, p_scope uuid,
 p_start timestamptz, p_end timestamptz, p_program uuid, p_sites text[]
) returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public as $$
declare base jsonb; extra jsonb;
begin
 -- The base function authenticates the complete scope and validates selectors.
 base := public.loyalty_statistics_base_1063(p_user,p_workspace,p_location,p_scope,p_start,p_end,p_program,p_sites);
 if base is null then return null; end if;
 with client_actions as (
  select s.contact_id, count(*) as actions
  from public.loyalty_stamps_1051 s
  where s.workspace_id=p_workspace and s.scope_id=p_scope and s.created_at>=p_start and s.created_at<p_end
   and (p_program is null or s.program_id=p_program) and (p_sites is null or s.location_id=any(p_sites))
  group by s.contact_id
 )
 select jsonb_build_object(
  'stampsPerActiveClient',sum(actions)::numeric/nullif(count(*),0),
  'multipleActionClients',count(*) filter (where actions>=2),
  'recurrentClientShare',(count(*) filter (where actions>=2))::numeric/nullif(count(*),0)
 ) into extra from client_actions;

 -- Cycles and awards have no site provenance: never infer a location from
 -- their stamps, even if the caller selected all currently known sites.
 if p_sites is null then
  extra := extra || jsonb_build_object(
   'completedCycles',(select count(*) from public.loyalty_cycles_1051 c where c.workspace_id=p_workspace and c.scope_id=p_scope and (p_program is null or c.program_id=p_program) and c.completed_at>=p_start and c.completed_at<p_end),
   'ongoingCycles',(select count(*) from public.loyalty_cycles_1051 c where c.workspace_id=p_workspace and c.scope_id=p_scope and (p_program is null or c.program_id=p_program) and c.started_at<=now() and (c.completed_at is null or c.completed_at>now())),
   'awardedRewards',(select count(*) from public.loyalty_rewards_1051 r where r.workspace_id=p_workspace and r.scope_id=p_scope and (p_program is null or r.program_id=p_program) and r.awarded_at>=p_start and r.awarded_at<p_end),
   'restartedCycleClients',(select count(distinct c.contact_id) from public.loyalty_cycles_1051 c where c.workspace_id=p_workspace and c.scope_id=p_scope and (p_program is null or c.program_id=p_program) and c.started_at>=p_start and c.started_at<p_end
      and exists(select 1 from public.loyalty_cycles_1051 previous where previous.workspace_id=c.workspace_id and previous.scope_id=c.scope_id and previous.program_id=c.program_id and previous.contact_id=c.contact_id and previous.id<>c.id and previous.completed_at is not null and previous.completed_at<=c.started_at))
  );
 else
  extra := extra || jsonb_build_object('completedCycles',null,'ongoingCycles',null,'awardedRewards',null,'restartedCycleClients',null);
 end if;
 return base || extra;
end $$;
revoke all on function public.loyalty_statistics_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[]) from public,anon,authenticated,service_role;
grant execute on function public.loyalty_statistics_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[]) to service_role;
commit;
