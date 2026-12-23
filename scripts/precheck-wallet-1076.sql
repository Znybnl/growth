select to_regclass('public.wallet_cards_1076') is null as table_absente,
 to_regclass('public.loyalty_identity_contacts_1058') is not null as identites_presentes,
 to_regclass('public.loyalty_programs_1051') is not null as programmes_presents,
 exists (select 1 from pg_constraint where conrelid=to_regclass('public.loyalty_identity_contacts_1058') and contype in ('p','u') and pg_get_constraintdef(oid) like '%(workspace_id, scope_id, identity_id)%') as cle_identite,
 exists (select 1 from pg_constraint where conrelid=to_regclass('public.loyalty_programs_1051') and contype in ('p','u') and pg_get_constraintdef(oid) like '%(workspace_id, scope_id, id)%') as cle_programme;
