select to_regclass('public.google_wallet_material_1077') is not null as material_present,
 (select relrowsecurity from pg_class where oid='public.google_wallet_material_1077'::regclass) as rls_enabled,
 not has_table_privilege('anon','public.google_wallet_material_1077','select') as anon_denied,
 not has_table_privilege('authenticated','public.google_wallet_material_1077','select') as authenticated_denied,
 not has_table_privilege('service_role','public.google_wallet_material_1077','select') as direct_service_denied;
