-- Read-only catalogue check for the already applied migration 20261230110000.
-- No business-data reads or calls to redemption routines.
with expected as (
  select
    to_regprocedure('public.mutate_merchant_lead_prize_1121(text,text,text,text,boolean)') as wrapper,
    to_regprocedure('public.redeem_cashier_lead_prize(text,text,text,boolean,text)') as redeem,
    to_regprocedure('public.reset_campaign_lead_prize(text)') as reset
), actual as (
  select expected.*, p.*
  from expected left join pg_catalog.pg_proc p on p.oid = expected.wrapper
)
select
  wrapper is not null as fonction_presente,
  coalesce(md5(btrim(replace(prosrc, chr(13), ''), E'\n\r\t ')) = 'cfc766256668f7bbc715031eaf349915', false) as corps_conforme,
  coalesce(not prosecdef and 'search_path=pg_catalog, public' = any(proconfig), false) as contexte_conforme,
  coalesce(pronargdefaults = 2 and pg_get_function_arguments(wrapper::oid) like '%p_operator_user_id text DEFAULT NULL::text, p_purchase_confirmed boolean DEFAULT false', false) as arguments_conformes,
  coalesce(pg_get_function_result(wrapper::oid) = 'TABLE(id text, campaign_id text, first_name text, email text, marketing_consent boolean, consent_timestamp timestamp with time zone, prize_id text, status text, created_at timestamp with time zone, action_confirmed boolean, redemption_code text, reward_available_at timestamp with time zone, reward_expires_at timestamp with time zone, redeemed_at timestamp with time zone, redeemed_by_user_id text, purchase_verified boolean)', false) as resultat_conforme,
  coalesce(has_function_privilege('service_role', wrapper::oid, 'EXECUTE'), false) as service_role_autorise,
  wrapper is not null and not exists (
    select 1 from aclexplode(coalesce(proacl, acldefault('f', proowner)))
    where grantee = 0 and privilege_type = 'EXECUTE'
  ) as public_exclu,
  coalesce(not has_function_privilege('anon', wrapper::oid, 'EXECUTE'), false) as anon_exclu,
  coalesce(not has_function_privilege('authenticated', wrapper::oid, 'EXECUTE'), false) as authenticated_exclu,
  redeem is not null and reset is not null
    and coalesce(has_function_privilege('service_role', redeem::oid, 'EXECUTE'), false)
    and coalesce(has_function_privilege('service_role', reset::oid, 'EXECUTE'), false) as fonctions_dependantes_accessibles,
  coalesce(has_table_privilege('service_role', to_regclass('public.leads'), 'SELECT')
    and has_table_privilege('service_role', to_regclass('public.leads'), 'UPDATE')
    and has_table_privilege('service_role', to_regclass('public.campaigns'), 'SELECT')
    and has_table_privilege('service_role', to_regclass('public.campaigns'), 'UPDATE'), false) as privileges_verrouillage_conformes
from actual;
