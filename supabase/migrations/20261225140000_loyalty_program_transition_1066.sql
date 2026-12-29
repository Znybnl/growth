begin;
set local search_path=pg_catalog,public;

create or replace function public.loyalty_save_1054(p_user text,p_workspace text,p_location text,p_scope uuid,p_program uuid,p_threshold integer,p_reward text,p_conditions text,p_sites text[])
returns uuid language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare result_id uuid; site text;
begin
 if not public.loyalty_config_access_1054(p_user,p_workspace,p_location,p_scope) then return null; end if;
 if p_threshold is null or p_threshold not between 3 and 20 or p_reward is null or length(btrim(p_reward)) not between 1 and 200 or p_conditions is null or length(p_conditions)>2000 or p_sites is null or cardinality(p_sites) not between 1 and 100 or not(p_location=any(p_sites)) or (select count(distinct x) from unnest(p_sites) x)<>cardinality(p_sites) then raise exception 'invalid program'; end if;
 -- Lock in a deterministic order, including removed sites on an existing
 -- program, since changing conditions or site selection affects them too.
 for site in select distinct x from (
   select unnest(p_sites) x
   union select ps.location_id from public.loyalty_program_sites_1051 ps
   where ps.workspace_id=p_workspace and ps.scope_id=p_scope and ps.program_id=p_program and ps.selected
 ) all_sites order by x loop
   if not public.loyalty_pilot_site_allowed_1066(p_workspace,p_scope,site,false) then return null; end if;
 end loop;
 foreach site in array p_sites loop
   perform 1 from public.merchants l join public.customer_scope_locations sl on sl.workspace_id=l.workspace_id and sl.location_id=l.id
   join public.merchant_workspace_memberships m on m.workspace_id=l.workspace_id and m.merchant_user_id=p_user and m.status='active' and m.role in ('owner','admin')
   join public.merchant_membership_locations ml on ml.membership_id=m.id and ml.merchant_id=l.id
   where l.workspace_id=p_workspace and l.id=site and l.location_status='active' and sl.scope_id=p_scope and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now()) for share of l,sl,m,ml;
   if not found then raise exception 'invalid site'; end if;
 end loop;
 -- Never alter the participant set while the program is active. The merchant
 -- must deactivate first; this prevents bypassing activation checks via save.
 if p_program is not null then
   perform 1 from public.loyalty_programs_1051 p where p.id=p_program and p.workspace_id=p_workspace and p.scope_id=p_scope and p.active for update;
   if found and (exists(select 1 from public.loyalty_program_sites_1051 ps where ps.program_id=p_program and ps.selected and not (ps.location_id=any(p_sites)))
      or exists(select 1 from unnest(p_sites) x where not exists(select 1 from public.loyalty_program_sites_1051 ps where ps.program_id=p_program and ps.selected and ps.location_id=x))) then
      return null;
   end if;
 end if;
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

-- All affected sites, membership, subscription and pilot authorizations are
-- locked and verified within the same transaction. The per-site unique index
-- is the final arbiter when distinct scopes compete for a location.
create function public.loyalty_program_transition_1066(p_user text,p_workspace text,p_location text,p_scope uuid,p_program uuid,p_activate boolean)
returns text language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare p public.loyalty_programs_1051%rowtype; site text; n integer:=0;
begin
 if p_user is null or p_workspace is null or p_location is null or p_scope is null or p_program is null or p_activate is null then return 'unavailable'; end if;
 if not public.loyalty_config_access_1054(p_user,p_workspace,p_location,p_scope) then return 'unavailable'; end if;
 select * into p from public.loyalty_programs_1051 where id=p_program and workspace_id=p_workspace and scope_id=p_scope for update;
 if not found or not exists(select 1 from public.loyalty_program_sites_1051 where program_id=p_program and workspace_id=p_workspace and scope_id=p_scope and location_id=p_location and selected) then return 'unavailable'; end if;
 if p_activate and (p.threshold not between 3 and 20 or jsonb_typeof(p.reward_terms->'reward') is distinct from 'string' or length(btrim(p.reward_terms->>'reward')) not between 1 and 200
   or jsonb_typeof(p.reward_terms->'conditions') is distinct from 'string' or length(p.reward_terms->>'conditions')>2000) then return 'invalid'; end if;
 for site in select location_id from public.loyalty_program_sites_1051 where program_id=p_program and workspace_id=p_workspace and scope_id=p_scope and selected order by location_id for update loop
   n:=n+1; if n>100 then return 'invalid'; end if;
   if p_activate then
     if not public.loyalty_pilot_site_allowed_1066(p_workspace,p_scope,site,false) then return 'pilot'; end if;
     if not public.loyalty_checkout_access_1062(p_user,p_workspace,site,p_scope) then return 'billing'; end if;
   else
     -- Stopping service is allowed even after subscription expiry, but still
     -- requires the pilot, active site link and a current owner/admin grant.
     if not public.loyalty_pilot_site_allowed_1066(p_workspace,p_scope,site,false) then return 'unavailable'; end if;
     perform 1 from public.merchant_workspace_memberships m join public.merchant_membership_locations ml on ml.membership_id=m.id
       where m.workspace_id=p_workspace and m.merchant_user_id=p_user and m.status='active' and m.role in ('owner','admin') and ml.merchant_id=site for share of m,ml;
     if not found then return 'unavailable'; end if;
   end if;
 end loop;
 if n=0 then return 'invalid'; end if;
 -- A repeat is successful but does not touch cycles, rewards or timestamps.
 if p.active=p_activate and not exists(select 1 from public.loyalty_program_sites_1051 where program_id=p_program and (active is distinct from (selected and p_activate))) then return 'ok'; end if;
 begin
   update public.loyalty_programs_1051 set active=p_activate where id=p_program;
   update public.loyalty_program_sites_1051 set active=(selected and p_activate) where program_id=p_program;
 exception when unique_violation then return 'conflict';
 end;
 return 'ok';
end $$;
revoke all on function public.loyalty_program_transition_1066(text,text,text,uuid,uuid,boolean) from public,anon,authenticated,service_role;
grant execute on function public.loyalty_program_transition_1066(text,text,text,uuid,uuid,boolean) to service_role;

commit;
