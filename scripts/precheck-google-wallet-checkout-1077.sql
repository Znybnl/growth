select to_regclass('public.google_wallet_material_1077') is not null as material_present,
 to_regprocedure('public.wallet_checkout_begin_verified_1076(uuid,text,text,uuid,uuid,text,text,text,integer)') is not null as begin_present,
 not exists(select 1 from pg_roles where rolname='okado_google_validator_1077') as role_absent,
 to_regclass('public.google_wallet_presentation_claims_1077') is null as claims_absent,
 to_regclass('public.google_wallet_context_claims_1077') is null as context_claims_absent,
 coalesce((select rolcreaterole or rolsuper from pg_roles where rolname=current_user),false) as can_create_validator_role;
