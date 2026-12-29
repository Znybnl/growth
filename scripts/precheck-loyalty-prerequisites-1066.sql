-- Read only; all columns must be true. Never infer object presence from migration history.
select to_regclass('public.merchant_user_billing') is not null as billing_table_present,
 exists(select 1 from pg_attribute where attrelid=to_regclass('public.merchants') and attname='billing_user_id' and not attisdropped) as merchant_billing_reference_present,
 exists(select 1 from pg_attribute where attrelid=to_regclass('public.merchant_user_billing') and attname='trial_end_date' and not attisdropped) as trial_end_present,
 exists(select 1 from pg_attribute where attrelid=to_regclass('public.merchant_user_billing') and attname='subscription_current_period_end' and not attisdropped) as subscription_end_present,
 to_regclass('public.customer_scope_locations') is not null as scope_locations_present,
 to_regclass('public.loyalty_one_active_program_per_site_1051') is not null as unique_active_site_present,
 to_regprocedure('public.loyalty_save_1054(text,text,text,uuid,uuid,integer,text,text,text[])') is not null as configuration_present,
 to_regprocedure('public.loyalty_checkout_access_1062(text,text,text,uuid)') is not null as checkout_present,
 to_regprocedure('public.loyalty_statistics_1063(text,text,text,uuid,timestamptz,timestamptz,uuid,text[])') is not null as statistics_present,
 to_regprocedure('public.issue_loyalty_challenge(uuid,uuid,text,text)') is not null as identity_present,
 to_regprocedure('public.loyalty_present_1062(text,uuid,text)') is not null as presentation_present;
