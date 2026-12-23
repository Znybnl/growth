-- Read-only precheck; every result must be true before applying the migration.
select to_regclass('public.customer_scopes') is not null as scopes_present,
       to_regclass('public.merchants') is not null as merchants_present,
       to_regclass('public.loyalty_pilot_authorizations_1066') is null as table_absent,
       exists (select 1 from pg_constraint where conrelid='public.customer_scopes'::regclass and contype='u' and pg_get_constraintdef(oid) like '%(workspace_id, id)%') as scope_key_present,
       exists (select 1 from pg_index where indrelid='public.merchants'::regclass and indisunique and pg_get_indexdef(indexrelid) like '%(workspace_id, id)%') as merchant_key_present;
