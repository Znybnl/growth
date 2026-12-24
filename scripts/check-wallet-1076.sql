select coalesce((select relrowsecurity from pg_class where oid=to_regclass('public.wallet_cards_1076')),false) as rls_active,
 to_regclass('public.wallet_cards_one_active_1076') is not null as unicite_active,
 (select count(*)=2 from pg_constraint where conrelid=to_regclass('public.wallet_cards_1076') and contype='f') as deux_liaisons,
 not has_table_privilege('anon','public.wallet_cards_1076','select,insert,update,delete') as anon_sans_droits,
 not has_table_privilege('authenticated','public.wallet_cards_1076','select,insert,update,delete') as authenticated_sans_droits,
 not has_table_privilege('service_role','public.wallet_cards_1076','select,insert,update,delete') as service_sans_droits;
