-- Lecture seule : chaque colonne doit être vraie avant application.
select
 to_regclass('public.loyalty_stamp_actors_1062') is null as nouvelle_table_absente,
 to_regprocedure('public.loyalty_checkout_access_1062(text,text,text,uuid)') is null as helper_absent,
 to_regprocedure('public.loyalty_checkout_stamp_1062(text,text,text,uuid,uuid,uuid,uuid)') is null as mutation_absente,
 to_regclass('public.loyalty_identity_contacts_1058') is not null as liaison_identite_presente,
 to_regclass('public.merchant_user_billing') is not null as echeances_presentes,
 to_regprocedure('public.loyalty_stamp_1051(text,uuid,uuid,uuid,text,text)') is not null as registre_present;
