begin;
set local search_path = pg_catalog, public;

alter table public.crm_contacts add column source text
  check (source is null or source in ('game', 'loyalty', 'import', 'manual'));

-- Service-only: all predicates and the contact read share one statement
-- snapshot. The application must also check its server-side feature flag and
-- obtain p_user from a validated session, never from a browser parameter.
create function public.list_crm_contacts_1044(
  p_user text, p_workspace text, p_location text, p_scope uuid,
  p_query text, p_source text, p_marketing text, p_page integer, p_limit integer,
  p_manage boolean default false, p_contact uuid default null
) returns jsonb language sql volatile security definer set search_path = pg_catalog, public as $$
with permitted as materialized (
  select 1
  from public.merchant_workspace_memberships m
  join public.merchants l on l.id = p_location and l.workspace_id = m.workspace_id and l.location_status = 'active'
  join public.customer_scopes s on s.id = p_scope and s.workspace_id = m.workspace_id and s.status = 'active'
  where m.merchant_user_id = p_user and m.workspace_id = p_workspace and m.status = 'active'
    and m.role = any(case when p_manage then array['owner','admin'] else array['owner','admin','manager'] end)
    and exists (select 1 from public.merchant_membership_locations ml where ml.membership_id = m.id and ml.merchant_id = l.id for share)
    and exists (select 1 from public.customer_scope_locations sl where sl.workspace_id = m.workspace_id and sl.scope_id = s.id and sl.location_id = l.id and sl.valid_from <= now() and (sl.valid_until is null or sl.valid_until > now()) for share)
    and not exists (select 1 from public.customer_scope_locations sl where sl.workspace_id = m.workspace_id and sl.scope_id = s.id and not exists (select 1 from public.merchant_membership_locations ml where ml.membership_id = m.id and ml.merchant_id = sl.location_id for share))
    and p_page between 1 and 99999 and p_limit between 1 and 1001
    and length(coalesce(p_query,'')) <= 100
    and p_source in ('all','game','loyalty','import','manual')
    and p_marketing in ('all','allowed','not_allowed','unknown','opposed','unreachable')
  for share of m, l, s
), candidates as materialized (
  select c.id, coalesce(point.value,'') email, coalesce(c.source,'unknown') source, c.created_at,
    case when exists (select 1 from public.crm_consent_events e where e.workspace_id = c.workspace_id and e.scope_id = c.scope_id and e.contact_id = c.id and e.purpose = 'marketing_email' and e.action = 'opposed') then 'opposed'
      when point.has_refusal then 'not_allowed' else 'unknown' end marketing
  from public.crm_contacts c cross join permitted
  left join lateral (
    select string_agg(cp.value, ', ' order by cp.created_at, cp.id) value,
      bool_or(pref.latest_action in ('refused','withdrawn')) has_refusal from public.crm_contact_points cp
    left join public.crm_consent_preferences pref on pref.workspace_id = cp.workspace_id and pref.scope_id = cp.scope_id and pref.contact_id = cp.contact_id and pref.contact_point_id = cp.id and pref.purpose = 'marketing_email'
    where cp.workspace_id = c.workspace_id and cp.scope_id = c.scope_id and cp.contact_id = c.id and cp.kind = 'email'
  ) point on true
  where c.workspace_id = p_workspace and c.scope_id = p_scope and (p_contact is null or c.id = p_contact)
    and (p_source = 'all' or c.source = p_source)
    and (coalesce(p_query,'') = '' or position(lower(p_query) in lower(coalesce(point.value,''))) > 0)
), filtered as materialized (
  select * from candidates where p_marketing = 'all' or marketing = p_marketing
), page_rows as (
  select * from filtered order by created_at desc, id desc limit p_limit offset (p_page - 1) * p_limit
)
select jsonb_build_object('authorized', exists(select 1 from permitted), 'total', (select count(*) from filtered),
  'rows', coalesce((select jsonb_agg(jsonb_build_object('id',id,'email',email,'source',source,'marketing',marketing,'createdAt',created_at) order by created_at desc,id desc) from page_rows),'[]'::jsonb));
$$;
revoke all on function public.list_crm_contacts_1044(text,text,text,uuid,text,text,text,integer,integer,boolean,uuid) from public, anon, authenticated;
grant execute on function public.list_crm_contacts_1044(text,text,text,uuid,text,text,text,integer,integer,boolean,uuid) to service_role;

create function public.create_crm_contact_1044(p_user text, p_workspace text, p_location text, p_scope uuid, p_email text)
returns uuid language sql volatile security definer set search_path = pg_catalog, public as $$
with permitted as materialized (
  select 1 from public.merchant_workspace_memberships m
  join public.merchants l on l.id = p_location and l.workspace_id = m.workspace_id and l.location_status = 'active'
  join public.customer_scopes s on s.id = p_scope and s.workspace_id = m.workspace_id and s.status = 'active'
  where m.merchant_user_id = p_user and m.workspace_id = p_workspace and m.status = 'active' and m.role in ('owner','admin')
    and exists (select 1 from public.merchant_membership_locations ml where ml.membership_id = m.id and ml.merchant_id = l.id for share)
    and exists (select 1 from public.customer_scope_locations sl where sl.workspace_id = m.workspace_id and sl.scope_id = s.id and sl.location_id = l.id and sl.valid_from <= now() and (sl.valid_until is null or sl.valid_until > now()) for share)
    and not exists (select 1 from public.customer_scope_locations sl where sl.workspace_id = m.workspace_id and sl.scope_id = s.id and not exists (select 1 from public.merchant_membership_locations ml where ml.membership_id = m.id and ml.merchant_id = sl.location_id for share))
    and length(btrim(p_email)) between 3 and 320 and p_email = btrim(p_email)
    and p_email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  for share of m, l, s
), contact as (
  insert into public.crm_contacts(workspace_id,scope_id,source)
  select p_workspace,p_scope,'manual' from permitted returning id, workspace_id, scope_id
), point as (
  insert into public.crm_contact_points(workspace_id,scope_id,contact_id,kind,value)
  select workspace_id,scope_id,id,'email',p_email from contact returning contact_id
)
select contact_id from point;
$$;
revoke all on function public.create_crm_contact_1044(text,text,text,uuid,text) from public, anon, authenticated;
grant execute on function public.create_crm_contact_1044(text,text,text,uuid,text) to service_role;
commit;
