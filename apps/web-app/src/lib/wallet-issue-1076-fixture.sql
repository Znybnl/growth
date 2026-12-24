do $$ begin if not exists(select 1 from pg_roles where rolname='anon') then create role anon; end if; if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated; end if; if not exists(select 1 from pg_roles where rolname='service_role') then create role service_role; end if; end $$;
create table customer_scopes(workspace_id text,id uuid,status text,primary key(workspace_id,id));
create table loyalty_sessions(token_digest text primary key,workspace_id text,scope_id uuid,identity_id uuid,expires_at timestamptz,revoked_at timestamptz);
create table loyalty_identity_contacts_1058(workspace_id text,scope_id uuid,identity_id uuid,primary key(workspace_id,scope_id,identity_id));
create table loyalty_programs_1051(workspace_id text,scope_id uuid,id uuid,active boolean,primary key(workspace_id,scope_id,id));
create table restrictions(workspace_id text,scope_id uuid,identity_id uuid);
create table entitlements(scope_id uuid primary key,enabled boolean);
create function loyalty_pilot_public_scope_1066(p_scope uuid,p_read_only boolean) returns boolean language plpgsql as $$
begin
 perform 1 from customer_scopes where id=p_scope and status='active' for update;
 if not found then return false; end if;
 return coalesce((select enabled from entitlements where scope_id=p_scope),false);
end $$;
create function loyalty_identity_restricted_1066(w text,s uuid,i uuid) returns boolean language sql as $$
 select exists(select 1 from restrictions where workspace_id=w and scope_id=s and identity_id=i)
$$;
insert into customer_scopes values ('w','00000000-0000-0000-0000-000000000001','active'),('other','00000000-0000-0000-0000-000000000011','active');
insert into entitlements values ('00000000-0000-0000-0000-000000000001',true),('00000000-0000-0000-0000-000000000011',true);
insert into loyalty_identity_contacts_1058 values ('w','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002'),('other','00000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000012');
insert into loyalty_programs_1051 values ('w','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000003',true),('other','00000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000013',true);
insert into loyalty_sessions values (repeat('a',64),'w','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002',clock_timestamp()+interval '1 hour',null),(repeat('b',64),'other','00000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000012',clock_timestamp()+interval '1 hour',null);


insert into loyalty_identity_contacts_1058 values ('w','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000004');
insert into loyalty_sessions values (repeat('f',64),'w','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000004',clock_timestamp()+interval '1 hour',null);
