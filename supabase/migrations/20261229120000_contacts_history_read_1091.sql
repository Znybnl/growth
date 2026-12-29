begin;
set local search_path = pg_catalog, public;

-- Canonicalization for visual grouping only, never evidence of identity.
create function public.contacts_history_email_1091(p_value text)
returns text language plpgsql immutable parallel safe set search_path = pg_catalog as $body$
declare v text; local_part text; domain_part text; label text;
begin
  if p_value is null then return null; end if;
  v := regexp_replace(p_value, '^[[:space:]]+|[[:space:]]+$', '', 'g');
  if length(v) > 254 or v !~ '^[!-~]+$' or v !~ '^[^@]+@[^@]+$' then return null; end if;
  local_part := split_part(v, '@', 1);
  domain_part := split_part(v, '@', 2);
  if length(local_part) > 64 or local_part !~ $pattern$^[A-Za-z0-9!#$%&'*+/=?^_`{|}~.\-]+$$pattern$
    or local_part like '.%' or local_part like '%.' or position('..' in local_part) > 0
    or array_length(string_to_array(domain_part, '.'), 1) < 2 then return null; end if;
  foreach label in array string_to_array(domain_part, '.') loop
    if length(label) < 1 or length(label) > 63 or label !~ '^[A-Za-z0-9-]+$'
      or label like '-%' or label like '%-' or lower(label) like 'xn--%' then return null; end if;
  end loop;
  return local_part || '@' || lower(domain_part);
end $body$;
revoke all on function public.contacts_history_email_1091(text) from public, anon, authenticated, service_role;

-- This private function is a preliminary legacy-only reader. The caller must
-- obtain p_user from a verified server-side Auth session, never from a browser.
-- It is not yet connected to a route or to the Contacts interface.
create function public.contacts_history_list_1091(
  p_user text, p_workspace text, p_location text, p_query text, p_page integer, p_limit integer
) returns jsonb language sql volatile security definer set search_path = pg_catalog, public as $$
with permitted as materialized (
  select 1
  from public.merchant_workspace_memberships m
  join public.merchants l on l.id = p_location and l.workspace_id = m.workspace_id and l.location_status = 'active'
  join public.merchant_membership_locations ml on ml.membership_id = m.id and ml.merchant_id = l.id
  where m.merchant_user_id = p_user and m.workspace_id = p_workspace and m.status = 'active'
    and m.role in ('owner', 'admin', 'manager', 'cashier', 'analyst')
    and p_page between 1 and 99999 and p_limit between 1 and 100
    and length(coalesce(p_query, '')) <= 100
  for share of m, l, ml
), facts as materialized (
  select l.id, l.first_name, l.email, l.created_at, l.prize_id, l.status,
    public.contacts_history_email_1091(l.email) as canonical
  from public.leads l
  join public.campaigns c on c.id = l.campaign_id and c.merchant_id = p_location
  cross join permitted
  where not exists (select 1 from public.archived_leads a where a.id = l.id)
), keyed as materialized (
  select *, case when canonical is null then 'source:' || id else 'email:' || canonical end as grouping_key
  from facts
), grouped as materialized (
  select grouping_key,
    (array_agg(id order by created_at desc, id desc))[1] as representative_id,
    (array_agg(email order by created_at desc, id desc))[1] as email,
    (array_agg(btrim(first_name) order by created_at desc, id desc) filter (where length(btrim(coalesce(first_name, ''))) > 0))[1] as first_name,
    count(*) as source_count,
    count(*) filter (where prize_id is not null) as prize_sources,
    min(created_at) as first_at, max(created_at) as last_at,
    bool_or(coalesce(p_query, '') = '' or position(lower(p_query) in lower(coalesce(first_name, ''))) > 0
      or position(lower(p_query) in lower(coalesce(email, ''))) > 0) as matches
  from keyed group by grouping_key
), filtered as materialized (select * from grouped where matches),
page_rows as (
  select * from filtered order by last_at desc, representative_id desc
  limit p_limit offset (p_page - 1) * p_limit
)
select jsonb_build_object(
  'authorized', exists(select 1 from permitted),
  'total', (select count(*) from filtered),
  'sources', coalesce((select sum(source_count) from filtered), 0),
  'rows', coalesce((select jsonb_agg(jsonb_build_object(
    'id', representative_id, 'email', email, 'firstName', first_name,
    'sources', source_count, 'prizeSources', prize_sources, 'firstSourceAt', first_at, 'lastSourceAt', last_at
  ) order by last_at desc, representative_id desc) from page_rows), '[]'::jsonb)
);
$$;
revoke all on function public.contacts_history_list_1091(text,text,text,text,integer,integer) from public, anon, authenticated, service_role;
grant execute on function public.contacts_history_list_1091(text,text,text,text,integer,integer) to service_role;
commit;
