-- Lecture seule : à exécuter après la migration autorisée, sans données client.
with f as (
 select to_regprocedure('public.contacts_history_list_1091(text,text,text,text,integer,integer,boolean,text,text,text,text)') as reader,
        to_regprocedure('public.contacts_history_email_1091(text)') as canonical,
        to_regprocedure('public.contacts_history_is_projection_1091(uuid)') as projection,
        to_regprocedure('public.contacts_history_erasure_unverified_1091()') as barrier
)
select reader is not null and canonical is not null as fonctions_presentes,
  coalesce(has_function_privilege('service_role',reader,'execute'),false) as service_autorise,
  not coalesce(has_function_privilege('anon',reader,'execute'),true) as anon_refuse,
  not coalesce(has_function_privilege('authenticated',reader,'execute'),true) as authenticated_refuse,
  not exists(select 1 from pg_proc p, lateral aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
             where p.oid=reader and a.grantee=0 and a.privilege_type='EXECUTE') as public_refuse,
  not coalesce(has_function_privilege('service_role',canonical,'execute'),true) as helper_non_expose,
  projection is not null and barrier is not null
    and not coalesce(has_function_privilege('service_role',projection,'execute'),true)
    and not coalesce(has_function_privilege('service_role',barrier,'execute'),true) as controles_bridge_prives
from f;
