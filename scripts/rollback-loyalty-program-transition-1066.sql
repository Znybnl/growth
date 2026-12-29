begin;
do $$ begin
 if current_setting('okado.pilot_rollback_confirmed',true) is distinct from 'flags_off_and_drained' then raise exception 'Rollback refused: confirm flags off and requests drained'; end if;
 if exists(select 1 from public.loyalty_programs_1051 where active) or exists(select 1 from public.loyalty_program_sites_1051 where active) then raise exception 'Rollback refused: active loyalty programs exist'; end if;
end $$;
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
drop function public.loyalty_program_transition_1066(text,text,text,uuid,uuid,boolean);
commit;
