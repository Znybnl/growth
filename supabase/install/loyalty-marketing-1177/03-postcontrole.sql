-- Généré par node scripts/build-loyalty-consent-install-sql.mjs. Copier le fichier entier.
with entrypoints(signature) as (values
 ('public.issue_loyalty_marketing_challenge(uuid,uuid,text,text,boolean,uuid)'),
 ('public.consume_loyalty_marketing_challenge(uuid,uuid,text,text)'),
 ('public.loyalty_marketing_preferences(uuid,text,boolean)')
)
select
 (select bool_and(has_function_privilege('service_role',signature,'EXECUTE')
    and not has_function_privilege('anon',signature,'EXECUTE')
    and not has_function_privilege('authenticated',signature,'EXECUTE')) from entrypoints) as droits_conformes,
 not has_function_privilege('service_role','public.loyalty_marketing_preferences_private(uuid,text,text,uuid,text,timestamp with time zone)','EXECUTE') as interne_isolee,
 not exists(select 1 from public.loyalty_challenges where marketing_act_id is not null) as avant_activation;
