begin;
set local search_path = pg_catalog, public;

-- Internal building block only: callers must authorize the card and lock or
-- recheck it in the transaction that consumes this projection.
create function public.wallet_projection_1076(p_card uuid)
returns jsonb language sql stable security definer set search_path=pg_catalog,public as $$
 select jsonb_build_object(
   'commerce', s.display_name,
   'threshold', coalesce(c.threshold,p.threshold),
   'stamps', case when c.id is null then 0 else
     (select count(*) from public.loyalty_stamps_1051 st where st.workspace_id=w.workspace_id
       and st.scope_id=w.scope_id and st.program_id=w.program_id and st.contact_id=i.contact_id and st.cycle_id=c.id) end,
   'reward', coalesce(c.reward_terms,p.reward_terms)->>'reward',
   'conditions', coalesce(c.reward_terms,p.reward_terms)->>'conditions',
   'availableRewards', (select count(*) from public.loyalty_rewards_1051 r
     where r.workspace_id=w.workspace_id and r.scope_id=w.scope_id and r.program_id=w.program_id and r.contact_id=i.contact_id
       and not exists (select 1 from public.loyalty_reward_redemptions_1062 d
         where d.reward_id=r.id and d.workspace_id=r.workspace_id and d.scope_id=r.scope_id)))
 from public.wallet_cards_1076 w
 join public.loyalty_identity_contacts_1058 i on i.workspace_id=w.workspace_id and i.scope_id=w.scope_id and i.identity_id=w.identity_id
 join public.customer_scopes s on s.workspace_id=w.workspace_id and s.id=w.scope_id
 join public.loyalty_programs_1051 p on p.workspace_id=w.workspace_id and p.scope_id=w.scope_id and p.id=w.program_id
 left join public.loyalty_cycles_1051 c on c.workspace_id=w.workspace_id and c.scope_id=w.scope_id
   and c.program_id=w.program_id and c.contact_id=i.contact_id and c.completed_at is null
 where w.id=p_card and w.revoked_at is null
$$;
revoke all on function public.wallet_projection_1076(uuid) from public,anon,authenticated,service_role;
commit;
