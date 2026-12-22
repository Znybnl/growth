begin;
set local search_path = pg_catalog, public;

-- Preserve historical site rows referenced by stamps while distinguishing an
-- explicitly selected site from one removed from the configuration.
alter table public.loyalty_program_sites_1051 add column selected boolean not null default true;

create function public.loyalty_config_access_1054(p_user text,p_workspace text,p_location text,p_scope uuid)
returns boolean language plpgsql volatile security definer set search_path=pg_catalog,public as $$
begin
 -- Serialize scope link changes with authorization. The exclusive scope row
 -- lock conflicts with the FK key-share lock used by a new scope link; share
 -- locks protect existing links against removal or validity changes.
 perform 1 from public.customer_scopes where id=p_scope and workspace_id=p_workspace for update;
 if not found then return false; end if;
 perform 1 from public.customer_scope_locations where scope_id=p_scope and workspace_id=p_workspace for share;
 return exists (
 select 1 from public.merchant_workspace_memberships m
 join public.merchants l on l.id=p_location and l.workspace_id=m.workspace_id and l.location_status='active'
 join public.customer_scopes s on s.id=p_scope and s.workspace_id=m.workspace_id and s.status='active'
 where m.merchant_user_id=p_user and m.workspace_id=p_workspace and m.status='active' and m.role in ('owner','admin')
 and exists (select 1 from public.merchant_membership_locations ml where ml.membership_id=m.id and ml.merchant_id=l.id for share)
 and exists (select 1 from public.customer_scope_locations sl where sl.workspace_id=m.workspace_id and sl.scope_id=s.id and sl.location_id=l.id and sl.valid_from <= now() and (sl.valid_until is null or sl.valid_until > now()) for share)
 and not exists (select 1 from public.customer_scope_locations sl where sl.workspace_id=m.workspace_id and sl.scope_id=s.id and not exists (select 1 from public.merchant_membership_locations ml where ml.membership_id=m.id and ml.merchant_id=sl.location_id for share))
 for share of m,l
);
end $$;

create function public.loyalty_overview_1054(p_user text,p_workspace text,p_location text,p_scope uuid)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
begin
 if not public.loyalty_config_access_1054(p_user,p_workspace,p_location,p_scope) then return null; end if;
 return jsonb_build_object(
 'locations', coalesce((select jsonb_agg(jsonb_build_object('id',l.id,'name',l.company_name) order by l.company_name,l.id)
 from public.merchants l join public.customer_scope_locations sl on sl.workspace_id=l.workspace_id and sl.location_id=l.id
 where l.workspace_id=p_workspace and sl.scope_id=p_scope and l.location_status='active' and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now())), '[]'::jsonb),
 'programs',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'threshold',p.threshold,'reward',coalesce(p.reward_terms->>'reward',''),'conditions',coalesce(p.reward_terms->>'conditions',''),'active',p.active,
 'locationIds',(select coalesce(jsonb_agg(ps.location_id order by ps.location_id),'[]'::jsonb) from public.loyalty_program_sites_1051 ps where ps.program_id=p.id and ps.selected)) order by p.id)
 from public.loyalty_programs_1051 p where p.workspace_id=p_workspace and p.scope_id=p_scope and exists(select 1 from public.loyalty_program_sites_1051 ps where ps.program_id=p.id and ps.location_id=p_location and ps.selected)), '[]'::jsonb));
end $$;

create function public.loyalty_save_1054(p_user text,p_workspace text,p_location text,p_scope uuid,p_program uuid,p_threshold integer,p_reward text,p_conditions text,p_sites text[])
returns uuid language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare result_id uuid; site text;
begin
 if not public.loyalty_config_access_1054(p_user,p_workspace,p_location,p_scope) then return null; end if;
 if p_threshold is null or p_threshold not between 3 and 20 or p_reward is null or length(btrim(p_reward)) not between 1 and 200 or p_conditions is null or length(p_conditions)>2000 or p_sites is null or cardinality(p_sites) not between 1 and 100 or not(p_location=any(p_sites)) or (select count(distinct x) from unnest(p_sites) x)<>cardinality(p_sites) then raise exception 'invalid program'; end if;
 foreach site in array p_sites loop
   perform 1 from public.merchants l join public.customer_scope_locations sl on sl.workspace_id=l.workspace_id and sl.location_id=l.id
   join public.merchant_workspace_memberships m on m.workspace_id=l.workspace_id and m.merchant_user_id=p_user and m.status='active' and m.role in ('owner','admin')
   join public.merchant_membership_locations ml on ml.membership_id=m.id and ml.merchant_id=l.id
   where l.workspace_id=p_workspace and l.id=site and l.location_status='active' and sl.scope_id=p_scope and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now()) for share of l,sl,m,ml;
   if not found then raise exception 'invalid site'; end if;
 end loop;
 if p_program is null then
   insert into public.loyalty_programs_1051(workspace_id,scope_id,active,threshold,reward_terms) values(p_workspace,p_scope,false,p_threshold,jsonb_build_object('reward',btrim(p_reward),'conditions',btrim(p_conditions))) returning id into result_id;
 else
   update public.loyalty_programs_1051 p set threshold=p_threshold,reward_terms=jsonb_build_object('reward',btrim(p_reward),'conditions',btrim(p_conditions))
   where p.id=p_program and p.workspace_id=p_workspace and p.scope_id=p_scope and exists(select 1 from public.loyalty_program_sites_1051 ps where ps.program_id=p.id and ps.location_id=p_location and ps.selected) returning p.id into result_id;
   if result_id is null then return null; end if;
   update public.loyalty_program_sites_1051 set selected=false,active=false where program_id=result_id and not(location_id=any(p_sites));
 end if;
 insert into public.loyalty_program_sites_1051(workspace_id,scope_id,program_id,location_id,active,selected)
 select p_workspace,p_scope,result_id,x,false,true from unnest(p_sites) x
 on conflict(program_id,location_id) do update set selected=true;
 return result_id;
end $$;
revoke all on function public.loyalty_config_access_1054(text,text,text,uuid),public.loyalty_overview_1054(text,text,text,uuid),public.loyalty_save_1054(text,text,text,uuid,uuid,integer,text,text,text[]) from public,anon,authenticated;
grant execute on function public.loyalty_overview_1054(text,text,text,uuid),public.loyalty_save_1054(text,text,text,uuid,uuid,integer,text,text,text[]) to service_role;
commit;
