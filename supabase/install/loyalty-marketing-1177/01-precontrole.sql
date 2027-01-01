-- Généré par node scripts/build-loyalty-consent-install-sql.mjs. Copier le fichier entier.
select
 to_regprocedure('public.issue_loyalty_challenge(uuid,uuid,text,text)') is not null as otp_emission,
 to_regprocedure('public.consume_loyalty_challenge(uuid,uuid,text,text)') is not null as otp_verification,
 to_regprocedure('public.record_crm_consent_1033(uuid,text,uuid,uuid,uuid,text,text,text,text,timestamp with time zone)') is not null as registre,
 to_regclass('public.crm_consent_preferences') is not null as preferences,
 to_regclass('public.loyalty_identity_contacts_1058') is not null as liaison,
 to_regprocedure('public.loyalty_pilot_public_scope_1066(uuid,boolean)') is not null as garde_pilote,
 to_regprocedure('public.loyalty_identity_restricted_1066(text,uuid,uuid)') is not null as garde_identite,
 to_regprocedure('public.loyalty_marketing_preferences(uuid,text,boolean)') is null
  and to_regprocedure('public.loyalty_marketing_preferences_private(uuid,text,text,uuid,text,timestamptz)') is null
  and to_regprocedure('public.issue_loyalty_marketing_challenge(uuid,uuid,text,text,boolean,uuid)') is null
  and to_regprocedure('public.consume_loyalty_marketing_challenge(uuid,uuid,text,text)') is null
  and not exists (
   select 1 from pg_catalog.pg_attribute
   where attrelid=to_regclass('public.loyalty_challenges') and not attisdropped
     and attname in ('marketing_act_id','marketing_notice_version','marketing_occurred_at')
  )
  and not exists (
   select 1 from pg_catalog.pg_constraint
   where conrelid=to_regclass('public.loyalty_challenges') and conname='loyalty_marketing_choice_shape'
  ) as extension_absente;
