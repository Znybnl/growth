-- Read-only preflight. Run against the explicitly verified target only.
begin read only;
do $$
declare already_applied boolean;
begin
  if to_regclass('supabase_migrations.schema_migrations') is null then
    raise exception 'Historique des migrations indisponible : arrêt';
  end if;
  execute 'select exists(select 1 from supabase_migrations.schema_migrations where version = $1)'
    into already_applied using '20261221000000';
  if already_applied then raise exception 'Version déjà appliquée : ne pas rejouer'; end if;
  if to_regclass('public.customer_scopes') is null or to_regclass('public.customer_scope_locations') is null
    or to_regclass('public.crm_contacts') is null or to_regclass('public.crm_contact_points') is null
    or to_regclass('public.crm_consent_events') is null or to_regclass('public.crm_consent_preferences') is null then
    raise exception 'Fondations Contacts ou consentement absentes : arrêt';
  end if;
  if exists(select 1 from information_schema.columns where table_schema='public' and table_name='crm_contacts' and column_name='source')
    or to_regprocedure('public.list_crm_contacts_1044(text,text,text,uuid,text,text,text,integer,integer,boolean,uuid)') is not null
    or to_regprocedure('public.create_crm_contact_1044(text,text,text,uuid,text)') is not null then
    raise exception 'Objets Contacts déjà présents : état à vérifier';
  end if;
  raise notice 'Précontrôles Contacts satisfaits ; aucune modification effectuée';
end $$;
rollback;
