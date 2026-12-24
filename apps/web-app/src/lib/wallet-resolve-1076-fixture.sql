alter table customer_scopes add column display_name text default 'Test';
alter table loyalty_identity_contacts_1058 add column contact_id uuid;
update loyalty_identity_contacts_1058 set contact_id=identity_id;
alter table loyalty_programs_1051 add column threshold integer default 9;
alter table loyalty_programs_1051 add column reward_terms jsonb default '{"reward":"new","conditions":"new terms"}';
create table loyalty_cycles_1051(workspace_id text,scope_id uuid,program_id uuid,contact_id uuid,id uuid,threshold integer,reward_terms jsonb,completed_at timestamptz);
create table loyalty_stamps_1051(workspace_id text,scope_id uuid,program_id uuid,contact_id uuid,cycle_id uuid);
create table loyalty_rewards_1051(workspace_id text,scope_id uuid,program_id uuid,contact_id uuid,id uuid);
create table loyalty_reward_redemptions_1062(reward_id uuid,workspace_id text,scope_id uuid);
create table loyalty_program_sites_1051(workspace_id text,scope_id uuid,program_id uuid,location_id text,active boolean,selected boolean);
create schema auth;
create table auth.users(id uuid primary key,raw_app_meta_data jsonb);
create table merchant_team_auth_links(auth_user_id uuid,merchant_user_id text);
create table checkout_access(actor text,workspace_id text,location_id text,scope_id uuid,allowed boolean);
create function loyalty_checkout_access_1062(u text,w text,l text,s uuid) returns boolean language plpgsql as $$
begin
 perform 1 from customer_scopes where workspace_id=w and id=s and status='active' for update;
 if not found then return false; end if;
 return coalesce((select allowed from checkout_access where actor=u and workspace_id=w and location_id=l and scope_id=s),false);
end $$;
insert into auth.users values ('00000000-0000-0000-0000-000000000099','{"merchant_user_id":"user"}');
insert into checkout_access values ('user','w','site','00000000-0000-0000-0000-000000000001',true);
insert into loyalty_program_sites_1051 values ('w','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000003','site',true,true);
insert into loyalty_cycles_1051 values ('w','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000005',5,'{"reward":"frozen","conditions":"old terms"}',null);
insert into loyalty_stamps_1051 values ('w','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000005');
insert into loyalty_rewards_1051 values ('w','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000006'),('w','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000007');
insert into loyalty_reward_redemptions_1062 values ('00000000-0000-0000-0000-000000000007','w','00000000-0000-0000-0000-000000000001');
