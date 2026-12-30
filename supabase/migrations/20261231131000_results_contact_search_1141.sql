begin;

create extension if not exists pg_trgm with schema extensions;

create function public.normalize_lead_contact_search(text, text, text)
returns text
language sql
immutable
security invoker
as $$
  select pg_catalog.replace(pg_catalog.replace(pg_catalog.translate(
    pg_catalog.lower(pg_catalog.regexp_replace(normalize(
      coalesce($1, '') || pg_catalog.chr(31) ||
      coalesce($2, '') || pg_catalog.chr(31) ||
      coalesce($3, ''), NFD
    ), U&'[\0300-\036f]', '', 'g')),
    '‘’ʼ‐‑‒–—−', $characters$'''------$characters$
  ), 'œ', 'oe'), 'æ', 'ae');
$$;

-- A computed PostgREST field backed by an index that depends only on the searched columns.
create function public.lead_contact_search(public.leads)
returns text
language sql
immutable
security invoker
as $$
  select public.normalize_lead_contact_search(($1).first_name, ($1).email, ($1).redemption_code);
$$;

revoke all on function public.normalize_lead_contact_search(text, text, text) from public, anon, authenticated;
grant execute on function public.normalize_lead_contact_search(text, text, text) to service_role;
revoke all on function public.lead_contact_search(public.leads) from public, anon, authenticated;
grant execute on function public.lead_contact_search(public.leads) to service_role;

notify pgrst, 'reload schema';
commit;
