begin;
set local search_path=pg_catalog,public;

-- The entitlement lock and all personal reads share a transaction. A revoke
-- waits for an accepted read; a subsequent read observes the revoked state.
create function public.loyalty_pilot_card_1066(p_scope uuid,p_digest text,p_checkout boolean)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare w text; s public.loyalty_sessions%rowtype; contact uuid; commerce text; result jsonb;
begin
 if p_scope is null or p_digest is null or p_digest !~ '^[0-9a-f]{64}$' or p_checkout is null then return null; end if;
 -- Checkout takes the session lock before the scope lock as well.
 select * into s from public.loyalty_sessions where token_digest=p_digest and scope_id=p_scope
   and revoked_at is null and expires_at>clock_timestamp() for share;
 if not found then return null; end if;
 if not public.loyalty_pilot_public_scope_1066(p_scope,true) then return null; end if;
 w:=s.workspace_id;
 select display_name into commerce from public.customer_scopes where workspace_id=w and id=p_scope and status='active';
 if not found then return null; end if;
 select contact_id into contact from public.loyalty_identity_contacts_1058
   where workspace_id=w and scope_id=p_scope and identity_id=s.identity_id;
 if not found then return jsonb_build_object('reconnect',true,'programs','[]'::jsonb); end if;
 select coalesce(jsonb_agg(jsonb_build_object(
  'active',p.active,'threshold',coalesce(c.threshold,p.threshold),
  'stamps',case when c.id is null then 0 else (select count(*) from public.loyalty_stamps_1051 t where t.workspace_id=w and t.scope_id=p_scope and t.program_id=p.id and t.contact_id=contact and t.cycle_id=c.id) end,
  'reward',coalesce((coalesce(c.reward_terms,p.reward_terms))->>'reward',''),
  'conditions',coalesce((coalesce(c.reward_terms,p.reward_terms))->>'conditions',''),
  'locations',coalesce((select jsonb_agg(l.company_name) from public.loyalty_program_sites_1051 ps
   join public.customer_scope_locations sl on sl.workspace_id=ps.workspace_id and sl.scope_id=ps.scope_id and sl.location_id=ps.location_id
    and sl.valid_from<=clock_timestamp() and (sl.valid_until is null or sl.valid_until>clock_timestamp())
   join public.merchants l on l.workspace_id=ps.workspace_id and l.id=ps.location_id
   where ps.workspace_id=w and ps.scope_id=p_scope and ps.program_id=p.id and ps.active and ps.selected and l.company_name is not null),'[]'::jsonb),
  'rewards',case when p_checkout then
   coalesce((select jsonb_agg(jsonb_build_object('terms',jsonb_build_object('reward',coalesce(r.reward_terms->>'reward',''),'conditions',coalesce(r.reward_terms->>'conditions','')),'awardedAt',r.awarded_at,'status',case when d.reward_id is null then 'available' else 'used' end,'usedAt',d.used_at) order by r.awarded_at desc)
    from public.loyalty_rewards_1051 r left join public.loyalty_reward_redemptions_1062 d on d.reward_id=r.id
    where r.workspace_id=w and r.scope_id=p_scope and r.program_id=p.id and r.contact_id=contact),'[]'::jsonb)
   else coalesce((select jsonb_agg(jsonb_build_object('terms',jsonb_build_object('reward',coalesce(r.reward_terms->>'reward',''),'conditions',coalesce(r.reward_terms->>'conditions','')),'awardedAt',r.awarded_at) order by r.awarded_at desc)
    from public.loyalty_rewards_1051 r where r.workspace_id=w and r.scope_id=p_scope and r.program_id=p.id and r.contact_id=contact),'[]'::jsonb) end
 )),'[]'::jsonb) into result
 from public.loyalty_programs_1051 p left join lateral (
  select * from public.loyalty_cycles_1051 c where c.workspace_id=w and c.scope_id=p_scope and c.program_id=p.id and c.contact_id=contact and c.completed_at is null limit 1
 ) c on true
 where p.workspace_id=w and p.scope_id=p_scope and (p.active or exists(select 1 from public.loyalty_cycles_1051 h where h.workspace_id=w and h.scope_id=p_scope and h.program_id=p.id and h.contact_id=contact));
 if s.expires_at<=clock_timestamp() then return null; end if;
 return jsonb_build_object('reconnect',false,'commerce',commerce,'programs',result);
end $$;
revoke all on function public.loyalty_pilot_card_1066(uuid,text,boolean) from public,anon,authenticated,service_role;
grant execute on function public.loyalty_pilot_card_1066(uuid,text,boolean) to service_role;
commit;
