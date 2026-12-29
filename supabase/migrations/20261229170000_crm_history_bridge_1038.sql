begin;
set local search_path = pg_catalog, public;

-- The SQL Editor must not silently overwrite a different Contacts implementation.
do $$
begin
  if not exists (
    select 1 from pg_proc p
    where p.oid=to_regprocedure('public.list_crm_contacts_1044(text,text,text,uuid,text,text,text,integer,integer,boolean,uuid)')
      and p.prosecdef and p.provolatile='v'
      and p.proconfig=array['search_path=pg_catalog, public']
      and md5(btrim(regexp_replace(p.prosrc, '[[:space:]]+', ' ', 'g')))='dd737f0c62511e6b65dabbc783111314'
      and has_function_privilege('service_role',p.oid,'EXECUTE')
      and not has_function_privilege('anon',p.oid,'EXECUTE')
      and not has_function_privilege('authenticated',p.oid,'EXECUTE')
  ) then
    raise exception 'Unexpected Contacts definition or permissions; migration refused' using errcode='55000';
  end if;
end $$;


-- Restricted provenance. Only the server transaction manages the projection.
create table public.crm_history_links_1038 (
  workspace_id text not null,
  scope_id uuid not null,
  source_id text not null unique,
  source_token text not null check (source_token ~ '^[0-9a-f]{64}$'),
  identity_token text not null check (identity_token ~ '^[0-9a-f]{64}$'),
  location_id text not null,
  occurred_at timestamptz not null,
  contact_id uuid not null unique,
  primary key (workspace_id, scope_id, source_id),
  unique (workspace_id, scope_id, source_token),
  unique (workspace_id, scope_id, identity_token),
  foreign key (workspace_id, scope_id, contact_id)
    references public.crm_contacts(workspace_id, scope_id, id) on delete restrict
);
alter table public.crm_history_links_1038 enable row level security;
revoke all on public.crm_history_links_1038 from public, anon, authenticated, service_role;
grant select, insert, delete on public.crm_history_links_1038 to service_role;

-- Lock scope before journal. This shares the scope lock with identity restriction.
-- Lock current membership and all site authorizations, including historical sites.
create function public.lock_crm_history_scope_1038(p_user text, p_workspace text, p_site text, p_scope uuid)
returns boolean language plpgsql security definer set search_path = pg_catalog, public as $$
declare member_id text;
begin
  perform 1 from public.customer_scopes s
    where s.workspace_id=p_workspace and s.id=p_scope and s.status='active'
      and s.verified_config_at is not null for update;
  if not found then return false; end if;
  select m.id into member_id from public.merchant_workspace_memberships m
    where m.workspace_id=p_workspace and m.merchant_user_id=p_user and m.status='active'
      and m.role in ('owner','admin') for share;
  if not found then return false; end if;
  perform 1 from public.customer_scope_locations sl
    where sl.workspace_id=p_workspace and sl.scope_id=p_scope for share;
  perform 1 from public.merchants l
    join public.customer_scope_locations sl on sl.workspace_id=l.workspace_id and sl.location_id=l.id
    where sl.workspace_id=p_workspace and sl.scope_id=p_scope for share of l;
  perform 1 from public.merchant_membership_locations ml where ml.membership_id=member_id for share;
  return exists (
    select 1 from public.customer_scope_locations sl join public.merchants l on l.id=sl.location_id
    where sl.workspace_id=p_workspace and sl.scope_id=p_scope and sl.location_id=p_site
      and sl.valid_from<=clock_timestamp() and (sl.valid_until is null or sl.valid_until>clock_timestamp())
      and l.workspace_id=p_workspace and l.location_status='active'
  ) and not exists (
    select 1 from public.customer_scope_locations sl
    where sl.workspace_id=p_workspace and sl.scope_id=p_scope and not exists (
      select 1 from public.merchant_membership_locations ml
      where ml.membership_id=member_id and ml.merchant_id=sl.location_id
    )
  );
end $$;
revoke all on function public.lock_crm_history_scope_1038(text,text,text,uuid) from public, anon, authenticated;
grant execute on function public.lock_crm_history_scope_1038(text,text,text,uuid) to service_role;

create function public.lock_crm_history_journal_1038()
returns bigint language sql security definer set search_path = pg_catalog, public as $$
  select revision from public.crm_erasure_journal_head where singleton for update
$$;
revoke all on function public.lock_crm_history_journal_1038() from public, anon, authenticated;
grant execute on function public.lock_crm_history_journal_1038() to service_role;


-- Existing Contacts consumers do not carry independent recovery evidence.
create or replace function public.list_crm_contacts_1044(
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
    and not exists (select 1 from public.crm_history_links_1038 h where h.contact_id=c.id)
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
commit;
