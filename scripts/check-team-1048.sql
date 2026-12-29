begin transaction read only;
with expected(name) as (values ('merchant_team_invitations'),('merchant_team_invitation_locations'),('merchant_team_auth_links')),
tables as (select e.name,c.oid,c.relrowsecurity,c.relowner,c.relacl from expected e left join pg_class c on c.oid=to_regclass('public.'||e.name)),
signatures(name) as (values
 ('public.issue_team_invitation_1048(text,text,text,text,text[],text)'),('public.team_invitation_email_1048(uuid,text)'),
 ('public.revoke_team_invitation_1048(text,text,uuid)'),('public.accept_team_invitation_1048(uuid,text,text)'),
 ('public.accept_new_team_invitation_1048(uuid,text,uuid,text)'),('public.change_team_access_1048(text,text,text,text,text,text[])'),
 ('public.list_team_1048(text,text,integer)')),
functions as (select s.name,p.oid,p.prosecdef,p.proconfig,p.proowner,p.proacl from signatures s left join pg_proc p on p.oid=to_regprocedure(s.name))
select
  (select bool_and(oid is not null and relrowsecurity) from tables) as tables_rls,
  (select bool_and(oid is not null and not has_table_privilege('anon',oid,'select,insert,update,delete') and not has_table_privilege('authenticated',oid,'select,insert,update,delete')) from tables) as tables_privees,
  (select bool_and(oid is not null and has_table_privilege('service_role',oid,'select') and
    (name='merchant_team_auth_links' or (has_table_privilege('service_role',oid,'insert') and has_table_privilege('service_role',oid,'update') and has_table_privilege('service_role',oid,'delete')))) from tables) as droits_service,
  not has_table_privilege('service_role','public.merchant_team_auth_links','insert,update,delete') as liaison_ecriture_privee,
  (select bool_and(oid is not null and prosecdef and proconfig @> array['search_path=pg_catalog, public']) from functions) as fonctions_securisees,
  (select bool_and(oid is not null and not has_function_privilege('anon',oid,'execute') and not has_function_privilege('authenticated',oid,'execute') and has_function_privilege('service_role',oid,'execute')) from functions) as execution_privee,
  not exists(select 1 from tables t cross join lateral aclexplode(coalesce(t.relacl,acldefault('r',t.relowner))) a where a.grantee not in (t.relowner,(select oid from pg_roles where rolname='service_role'))) and
  not exists(select 1 from functions f cross join lateral aclexplode(coalesce(f.proacl,acldefault('f',f.proowner))) a where a.grantee not in (f.proowner,(select oid from pg_roles where rolname='service_role'))) as aucun_grant_inattendu,
  (select count(*)=3 from pg_constraint where conrelid='public.merchant_team_invitations'::regclass and conname in ('team_invitations_expiry_1048','team_invitations_terminal_1048','team_invitations_workspace_id_1048')) and
  (select count(*)=2 from pg_constraint where conrelid='public.merchant_team_invitation_locations'::regclass and contype='f') and
  (select count(*)=2 from pg_constraint where conrelid='public.merchant_team_auth_links'::regclass and contype='f') as contraintes_presentes,
  (select count(*)=7 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in (
    'issue_team_invitation_1048','team_invitation_email_1048','revoke_team_invitation_1048','accept_team_invitation_1048',
    'accept_new_team_invitation_1048','change_team_access_1048','list_team_1048')) as sans_surcharge;
rollback;
