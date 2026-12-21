begin transaction read only;
with required(table_name,column_name) as (values
  ('merchant_workspaces','id'),('merchants','id'),('merchants','workspace_id'),('merchants','location_status'),('merchants','company_name'),
  ('merchant_users','id'),('merchant_users','merchant_id'),('merchant_users','first_name'),('merchant_users','last_name'),('merchant_users','email'),('merchant_users','password_hash'),('merchant_users','created_at'),
  ('merchant_workspace_memberships','id'),('merchant_workspace_memberships','workspace_id'),('merchant_workspace_memberships','merchant_user_id'),('merchant_workspace_memberships','role'),('merchant_workspace_memberships','status'),('merchant_workspace_memberships','created_at'),
  ('merchant_membership_locations','membership_id'),('merchant_membership_locations','merchant_id')
)
select
  not exists (select 1 from required r where not exists (select 1 from information_schema.columns c where c.table_schema='public' and c.table_name=r.table_name and c.column_name=r.column_name)) as colonnes_presentes,
  to_regclass('public.merchant_team_invitations') is null and to_regclass('public.merchant_team_invitation_locations') is null and to_regclass('public.merchant_team_auth_links') is null as tables_absentes,
  to_regclass('public.merchants_workspace_id_id_1048') is null and to_regclass('public.team_invitations_one_pending_1048') is null as index_absents,
  not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in (
    'issue_team_invitation_1048','team_invitation_email_1048','revoke_team_invitation_1048','accept_team_invitation_1048',
    'accept_new_team_invitation_1048','change_team_access_1048','list_team_1048')) as fonctions_absentes,
  exists(select 1 from pg_roles where rolname='anon') and exists(select 1 from pg_roles where rolname='authenticated') and exists(select 1 from pg_roles where rolname='service_role') as roles_presents,
  to_regclass('auth.users') is not null and exists(select 1 from information_schema.columns where table_schema='auth' and table_name='users' and column_name='id' and data_type='uuid') as auth_present;
rollback;
