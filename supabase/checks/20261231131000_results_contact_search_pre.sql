begin read only;

do $$
begin
  perform id, campaign_id, first_name, email, redemption_code, created_at from public.leads limit 0;
  perform id, merchant_id from public.campaigns limit 0;
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conname = 'leads_campaign_id_fkey' and conrelid = 'public.leads'::regclass
      and confrelid = 'public.campaigns'::regclass and contype = 'f' and convalidated
  ) then
    raise exception 'Relation leads → campaigns absente ou non validée.';
  end if;
  if current_setting('server_encoding') <> 'UTF8'
    or to_regnamespace('extensions') is null
    or not exists (select 1 from pg_catalog.pg_available_extensions where name = 'pg_trgm')
    or exists (
      select 1 from pg_catalog.pg_extension
      where extname = 'pg_trgm' and extnamespace <> to_regnamespace('extensions')
    )
  then
    raise exception 'UTF-8 et pg_trgm dans le schéma extensions sont requis.';
  end if;
  if to_regprocedure('public.lead_contact_search(public.leads)') is not null
    or to_regprocedure('public.normalize_lead_contact_search(text,text,text)') is not null
    or to_regclass('public.leads_contact_search_trgm_1141_idx') is not null
  then
    raise exception 'Objets de recherche déjà présents. Vérifier la cible et son historique.';
  end if;
end $$;

commit;
