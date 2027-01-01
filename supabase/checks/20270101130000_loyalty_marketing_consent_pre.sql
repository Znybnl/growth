select
 to_regprocedure('public.issue_loyalty_challenge(uuid,uuid,text,text)') is not null as otp_emission,
 to_regprocedure('public.consume_loyalty_challenge(uuid,uuid,text,text)') is not null as otp_verification,
 to_regprocedure('public.record_crm_consent_1033(uuid,text,uuid,uuid,text,text,text,timestamp with time zone)') is not null as registre,
 to_regclass('public.crm_consent_preferences') is not null as preferences,
 to_regclass('public.loyalty_identity_contacts_1058') is not null as liaison,
 to_regprocedure('public.loyalty_pilot_public_scope_1066(uuid,boolean)') is not null as garde_pilote,
 to_regprocedure('public.loyalty_marketing_preferences(uuid,text,boolean)') is null as extension_absente;
