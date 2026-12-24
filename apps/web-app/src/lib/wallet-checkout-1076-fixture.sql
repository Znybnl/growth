create table loyalty_checkout_limits_1062(auth_user_id uuid primary key,started_at timestamptz not null,attempts integer not null);
alter table loyalty_rewards_1051 add column reward_terms jsonb default '{"reward":"test","conditions":"test"}', add column awarded_at timestamptz default now();
alter table loyalty_reward_redemptions_1062 add column used_at timestamptz default now();
create table synthetic_actions(action uuid primary key,kind text);
create function loyalty_checkout_stamp_1062(text,text,text,uuid,uuid,uuid,uuid) returns jsonb language plpgsql as $$ begin insert into synthetic_actions values($7,'stamp') on conflict do nothing; return '{}'::jsonb; end $$;
create function loyalty_checkout_redeem_1062(text,text,text,uuid,uuid,uuid,uuid,uuid) returns jsonb language plpgsql as $$ begin insert into synthetic_actions values($8,'redeem') on conflict do nothing; return '{"status":"used"}'::jsonb; end $$;
