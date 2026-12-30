begin;

create extension if not exists pg_trgm with schema extensions;
set local search_path = pg_catalog, public, extensions;

-- An unnamed leads argument exposes a computed filter without a callable PostgREST RPC.
create function public.lead_contact_search(public.leads)
returns text
language sql
immutable
security invoker
as $$
  select pg_catalog.replace(pg_catalog.replace(pg_catalog.translate(
    pg_catalog.lower(pg_catalog.regexp_replace(normalize(
      coalesce(($1).first_name, '') || pg_catalog.chr(31) ||
      coalesce(($1).email, '') || pg_catalog.chr(31) ||
      coalesce(($1).redemption_code, ''), NFD
    ), U&'[\0300-\036f]', '', 'g')),
    '‘’ʼ‐‑‒–—−', $characters$'''------$characters$
  ), 'œ', 'oe'), 'æ', 'ae');
$$;

revoke all on function public.lead_contact_search(public.leads) from public, anon, authenticated;
grant execute on function public.lead_contact_search(public.leads) to service_role;

create index leads_contact_search_trgm_1141_idx
  on public.leads using gin (public.lead_contact_search(leads) gin_trgm_ops);
analyze public.leads;

notify pgrst, 'reload schema';
commit;
