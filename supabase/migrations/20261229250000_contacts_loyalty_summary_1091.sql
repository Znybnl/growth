begin;
set local search_path=pg_catalog,public;

-- Service-only, read-only summary. The contact must be the exact CRM identity
-- already linked to a loyalty identity; matching an address is never enough.
create function public.contacts_loyalty_summary_1091(p_auth uuid,p_workspace text,p_location text,p_contact uuid)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare v_user text; v_meta jsonb; v_scope uuid; v_identity uuid; v_result jsonb;
begin
  if p_auth is null or p_workspace is null or p_location is null or p_contact is null then return null; end if;
  select raw_app_meta_data into v_meta from auth.users where id=p_auth for share;
  if not found then return null; end if;
  v_user:=nullif(v_meta->>'merchant_user_id','');
  if v_user is null then
    select merchant_user_id into v_user from public.merchant_team_auth_links where auth_user_id=p_auth for share;
    if not found then return null; end if;
  end if;
  select scope_id into v_scope from public.crm_contacts where id=p_contact and workspace_id=p_workspace for share;
  if not found or public.contacts_history_is_projection_1091(p_contact) then return null; end if;
  if not public.loyalty_checkout_access_1062(v_user,p_workspace,p_location,v_scope) then return null; end if;
  select identity_id into v_identity from public.loyalty_identity_contacts_1058
    where workspace_id=p_workspace and scope_id=v_scope and contact_id=p_contact for share;
  if not found or public.loyalty_identity_restricted_1066(p_workspace,v_scope,v_identity) is distinct from false then return null; end if;
  perform 1 from public.loyalty_programs_1051 p join public.loyalty_program_sites_1051 ps
    on ps.workspace_id=p.workspace_id and ps.scope_id=p.scope_id and ps.program_id=p.id
    where p.workspace_id=p_workspace and p.scope_id=v_scope and ps.location_id=p_location and ps.selected for share of p,ps;
  select coalesce(jsonb_agg(jsonb_build_object(
    'active',p.active,'threshold',coalesce(c.threshold,p.threshold),
    'stamps',case when c.id is null then 0 else (select count(*) from public.loyalty_stamps_1051 t
      where t.workspace_id=p_workspace and t.scope_id=v_scope and t.program_id=p.id and t.contact_id=p_contact and t.cycle_id=c.id) end,
    'reward',coalesce((coalesce(c.reward_terms,p.reward_terms))->>'reward',''),
    'availableRewards',(select count(*) from public.loyalty_rewards_1051 r
      where r.workspace_id=p_workspace and r.scope_id=v_scope and r.program_id=p.id and r.contact_id=p_contact
        and not exists(select 1 from public.loyalty_reward_redemptions_1062 d where d.reward_id=r.id))
  ) order by p.id),'[]'::jsonb) into v_result
  from public.loyalty_programs_1051 p
  join public.loyalty_program_sites_1051 ps on ps.workspace_id=p.workspace_id and ps.scope_id=p.scope_id
    and ps.program_id=p.id and ps.location_id=p_location and ps.selected
  left join lateral (select * from public.loyalty_cycles_1051 c where c.workspace_id=p_workspace and c.scope_id=v_scope
    and c.program_id=p.id and c.contact_id=p_contact and c.completed_at is null limit 1) c on true
  where p.workspace_id=p_workspace and p.scope_id=v_scope and (p.active or exists(
    select 1 from public.loyalty_cycles_1051 h where h.workspace_id=p_workspace and h.scope_id=v_scope
      and h.program_id=p.id and h.contact_id=p_contact));
  if public.loyalty_identity_restricted_1066(p_workspace,v_scope,v_identity) is distinct from false
    or not public.loyalty_checkout_access_1062(v_user,p_workspace,p_location,v_scope) then return null; end if;
  return jsonb_build_object('programs',v_result);
end $$;
revoke all on function public.contacts_loyalty_summary_1091(uuid,text,text,uuid) from public,anon,authenticated,service_role;
grant execute on function public.contacts_loyalty_summary_1091(uuid,text,text,uuid) to service_role;
commit;
