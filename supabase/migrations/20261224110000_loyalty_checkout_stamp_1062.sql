begin;
set local search_path = pg_catalog, public;

-- Private audit trail, without changing the historical ledger.
create table public.loyalty_stamp_actors_1062 (
 stamp_id uuid primary key references public.loyalty_stamps_1051(id) on delete restrict,
 actor_id text not null references public.merchant_users(id) on delete restrict,
 location_id text not null references public.merchants(id) on delete restrict,
 recorded_at timestamptz not null default clock_timestamp()
);
alter table public.loyalty_stamp_actors_1062 enable row level security;
revoke all on public.loyalty_stamp_actors_1062 from public, anon, authenticated, service_role;

-- Locks persist until the calling transaction commits. Scope locking follows
-- P1-09: it also prevents concurrent insertion of an unseen scope link.
-- Billing lock order follows sync_stripe_merchant_billing: merchant, workspace,
-- billing user. All evidence is checked again after obtaining the row locks.
create function public.loyalty_checkout_access_1062(p_user text,p_workspace text,p_location text,p_scope uuid)
returns boolean language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare m public.merchant_workspace_memberships%rowtype; l public.merchants%rowtype;
 w public.merchant_workspaces%rowtype; b public.merchant_user_billing%rowtype; t timestamptz;
begin
 if p_user is null or p_workspace is null or p_location is null or p_scope is null then return false; end if;
 perform 1 from public.customer_scopes where id=p_scope and workspace_id=p_workspace and status='active' for update;
 if not found then return false; end if;
 perform 1 from public.customer_scope_locations where scope_id=p_scope and workspace_id=p_workspace for share;
 select * into m from public.merchant_workspace_memberships where merchant_user_id=p_user and workspace_id=p_workspace for share;
 if not found or m.status is distinct from 'active' or coalesce(m.role,'') not in ('owner','admin','manager','cashier') then return false; end if;
 select * into l from public.merchants where id=p_location and workspace_id=p_workspace for share;
 if not found or l.location_status is distinct from 'active' or l.billing_user_id is null then return false; end if;
 select * into w from public.merchant_workspaces where id=p_workspace for share;
 if not found then return false; end if;
 select * into b from public.merchant_user_billing where user_id=l.billing_user_id for share;
 if not found then return false; end if;
 t := clock_timestamp();
 if not coalesce((coalesce(b.trial_end_date > t,false) or
   (coalesce(w.stripe_subscription_status,l.stripe_subscription_status) in ('active','trialing')
    and b.subscription_current_period_end is not null and b.subscription_current_period_end > t)),false) then return false; end if;
 perform 1 from public.merchant_membership_locations where membership_id=m.id and merchant_id=p_location for share;
 if not found then return false; end if;
 perform 1 from public.customer_scope_locations where workspace_id=p_workspace and scope_id=p_scope and location_id=p_location
   and valid_from <= t and (valid_until is null or valid_until > t) for share;
 if not found then return false; end if;
 -- Match the conservative P1-09 scope-wide authorization contract.
 perform 1 from public.merchant_membership_locations ml join public.customer_scope_locations sl on sl.location_id=ml.merchant_id
   where ml.membership_id=m.id and sl.workspace_id=p_workspace and sl.scope_id=p_scope for share of ml;
 if exists (select 1 from public.customer_scope_locations sl where sl.workspace_id=p_workspace and sl.scope_id=p_scope
   and not exists (select 1 from public.merchant_membership_locations ml where ml.membership_id=m.id and ml.merchant_id=sl.location_id for share)) then return false; end if;
 return true;
end $$;
revoke all on function public.loyalty_checkout_access_1062(text,text,text,uuid) from public,anon,authenticated,service_role;

-- Service-only: all parameters are resolved by trusted server code. The caller
-- must verify the presentation credential before providing its identity.
create function public.loyalty_checkout_stamp_1062(p_user text,p_workspace text,p_location text,p_scope uuid,p_program uuid,p_identity uuid,p_action uuid)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare v_contact uuid; v_result jsonb; v_stamp uuid; v_actor text; v_location text;
begin
 if p_program is null or p_identity is null or p_action is null then return null; end if;
 if not public.loyalty_checkout_access_1062(p_user,p_workspace,p_location,p_scope) then return null; end if;
 select contact_id into v_contact from public.loyalty_identity_contacts_1058
 where workspace_id=p_workspace and scope_id=p_scope and identity_id=p_identity for share;
 if not found then return null; end if;
 perform 1 from public.loyalty_programs_1051 p join public.loyalty_program_sites_1051 ps
 on ps.workspace_id=p.workspace_id and ps.scope_id=p.scope_id and ps.program_id=p.id
 where p.workspace_id=p_workspace and p.scope_id=p_scope and p.id=p_program and p.active
 and ps.location_id=p_location and ps.active and ps.selected for share of p,ps;
 if not found then return null; end if;
 -- Acquire the ledger contact lock before the final clock-based entitlement check.
 perform 1 from public.crm_contacts where workspace_id=p_workspace and scope_id=p_scope and id=v_contact for update;
 if not found or not public.loyalty_checkout_access_1062(p_user,p_workspace,p_location,p_scope) then return null; end if;
 v_result := public.loyalty_stamp_1051(p_workspace,p_scope,p_program,v_contact,p_location,'checkout:' || p_action::text);
 v_stamp := (v_result->>'stamp_id')::uuid;
 insert into public.loyalty_stamp_actors_1062(stamp_id,actor_id,location_id) values(v_stamp,p_user,p_location)
 on conflict(stamp_id) do nothing;
 select actor_id,location_id into v_actor,v_location from public.loyalty_stamp_actors_1062 where stamp_id=v_stamp;
 if v_actor is distinct from p_user or v_location is distinct from p_location then raise exception 'action key conflict'; end if;
 return v_result;
end $$;
revoke all on function public.loyalty_checkout_stamp_1062(text,text,text,uuid,uuid,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.loyalty_checkout_stamp_1062(text,text,text,uuid,uuid,uuid,uuid) to service_role;
-- Prevent bypass of the transactional authorization through the legacy RPC.
revoke all on function public.loyalty_stamp_1051(text,uuid,uuid,uuid,text,text) from service_role;
commit;
