-- Dedicated database fixture only. Public functions here stand in for the
-- existing checkout and pilot guards on the synthetic workspace.
create table if not exists public.loyalty_identity_contacts_1058(
  workspace_id text,scope_id uuid,identity_id uuid,contact_id uuid
);
create table if not exists public.loyalty_identity_restrictions_1066(
  workspace_id text,scope_id uuid,identity_id uuid
);
create table public.loyalty_identities(
  id uuid primary key,workspace_id text,scope_id uuid,email text,created_at timestamptz not null default now()
);
create table public.loyalty_programs_1051(
  id uuid primary key,workspace_id text,scope_id uuid,active boolean,threshold integer,reward_terms jsonb
);
create table public.loyalty_program_sites_1051(
  workspace_id text,scope_id uuid,program_id uuid,location_id text,active boolean,selected boolean,
  primary key(program_id,location_id)
);
create table public.loyalty_cycles_1051(
  id uuid primary key default gen_random_uuid(),workspace_id text,scope_id uuid,program_id uuid,contact_id uuid,threshold integer,
  reward_terms jsonb,started_at timestamptz default now(),completed_at timestamptz
);
create table public.loyalty_stamps_1051(
  id uuid primary key default gen_random_uuid(),workspace_id text,scope_id uuid,program_id uuid,contact_id uuid,cycle_id uuid,
  created_at timestamptz default now(),location_id text,action_key text,unique(workspace_id,scope_id,action_key)
);
create table public.loyalty_rewards_1051(
  id uuid primary key default gen_random_uuid(),workspace_id text,scope_id uuid,program_id uuid,contact_id uuid,cycle_id uuid,
  reward_terms jsonb,awarded_at timestamptz default now(),threshold integer
);
create table public.loyalty_reward_redemptions_1062(
  reward_id uuid primary key,workspace_id text,scope_id uuid,used_at timestamptz
);
create table public.reward_email_events(
  id text primary key,reward_email_delivery_id text,event_type text,created_at timestamptz
);
create function public.loyalty_checkout_access_1062(p_user text,p_workspace text,p_location text,p_scope uuid)
returns boolean language sql volatile as $$
  select exists(
    select 1 from public.merchant_workspace_memberships m
    join public.merchant_membership_locations ml on ml.membership_id=m.id and ml.merchant_id=p_location
    join public.customer_scope_locations sl on sl.workspace_id=m.workspace_id and sl.location_id=ml.merchant_id and sl.scope_id=p_scope
    where m.merchant_user_id=p_user and m.workspace_id=p_workspace and m.role in ('owner','admin','manager')
      and m.status='active' and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now())
    for share of m,ml,sl
  )
$$;
create function public.loyalty_pilot_site_allowed_1066(p_workspace text,p_scope uuid,p_location text,p_read_only boolean)
returns boolean language sql stable as $$
  select p_workspace='wa' and p_location='site-a' and p_scope is not null and p_read_only is false
$$;
