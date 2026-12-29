select to_regclass('public.google_wallet_material_1077') is not null as material_present,
 to_regprocedure('public.wallet_checkout_begin_verified_1076(uuid,text,text,uuid,uuid,text,text,text,integer)') is not null as begin_present,
 not exists(select 1 from pg_roles where rolname='okado_google_validator_1077') as role_absent,
 to_regclass('public.google_wallet_presentation_claims_1077') is null as claims_absent,
 to_regclass('public.google_wallet_context_claims_1077') is null as context_claims_absent,
 coalesce((select rolcreaterole or rolsuper from pg_roles where rolname=current_user),false) as can_create_validator_role,
 not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname not in ('pg_catalog','information_schema') and n.nspname not like 'pg_%' and p.prosecdef and (n.nspname='public' or exists(select 1 from aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) a where a.grantee=0 and a.privilege_type='USAGE')) and exists(select 1 from aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a where a.grantee=0 and a.privilege_type='EXECUTE')) as no_public_privileged_functions;
