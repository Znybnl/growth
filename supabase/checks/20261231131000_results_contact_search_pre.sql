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
  if current_setting('server_encoding') <> 'UTF8' then
    raise exception 'L’encodage UTF-8 est requis.';
  end if;
  if to_regprocedure('public.lead_contact_search(public.leads)') is not null then
    raise exception 'Objets de recherche déjà présents. Vérifier la cible et son historique.';
  end if;
end $$;

commit;
