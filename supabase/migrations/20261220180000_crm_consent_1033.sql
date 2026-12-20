begin;
set local search_path = public, pg_catalog;

-- The contact point and the event must belong to the same contact and scope.
create unique index crm_contact_points_tenant_id_1033_idx
  on public.crm_contact_points(workspace_id, scope_id, contact_id, id);

-- Evidence references are opaque identifiers, never evidence contents or secrets.
create table public.crm_consent_events (
  id uuid primary key,
  event_sequence bigint generated always as identity unique,
  workspace_id text not null,
  scope_id uuid not null,
  contact_id uuid not null,
  contact_point_id uuid not null,
  purpose text not null check (purpose = 'marketing_email'),
  action text not null check (action in ('granted', 'refused', 'withdrawn', 'opposed')),
  notice_version text not null check (length(btrim(notice_version)) between 1 and 200),
  source text not null check (length(btrim(source)) between 1 and 200),
  evidence_ref text check (evidence_ref is null or length(btrim(evidence_ref)) between 1 and 200),
  occurred_at timestamptz not null,
  recorded_at timestamptz not null default clock_timestamp(),
  constraint crm_consent_grant_evidence_1033 check (action <> 'granted' or evidence_ref is not null),
  constraint crm_consent_point_fk_1033 foreign key (workspace_id, scope_id, contact_id, contact_point_id)
    references public.crm_contact_points(workspace_id, scope_id, contact_id, id) on delete restrict
);

create index crm_consent_events_point_1033_idx
  on public.crm_consent_events(workspace_id, scope_id, contact_id, contact_point_id, purpose, occurred_at desc, event_sequence desc);

alter table public.crm_consent_events enable row level security;
revoke all on public.crm_consent_events from public, anon, authenticated, service_role;
revoke all on sequence public.crm_consent_events_event_sequence_seq from public, anon, authenticated, service_role;
grant select on public.crm_consent_events to service_role;

-- A consent belongs to the actual address, not merely to a mutable point ID.
-- UPDATE locks the point row; recording an event takes the same lock.
create function public.protect_crm_contact_point_value_1033() returns trigger
language plpgsql security definer set search_path = pg_catalog, public as $$
begin
  if new.value is distinct from old.value and exists (
    select 1 from public.crm_consent_events
    where workspace_id = old.workspace_id and scope_id = old.scope_id
      and contact_id = old.contact_id and contact_point_id = old.id
  ) then
    raise exception 'Une adresse avec historique de consentement ne peut pas être remplacée' using errcode = '23514';
  end if;
  return new;
end $$;
revoke all on function public.protect_crm_contact_point_value_1033() from public, anon, authenticated;
create trigger crm_contact_point_value_guard_1033
before update of value on public.crm_contact_points
for each row execute function public.protect_crm_contact_point_value_1033();

-- Projection is computed from the append-only log, never an eligibility decision.
-- An opposition remains visible regardless of later grants.
create view public.crm_consent_preferences with (security_invoker = true) as
select distinct on (workspace_id, scope_id, contact_id, contact_point_id, purpose)
  workspace_id, scope_id, contact_id, contact_point_id, purpose,
  action as latest_action, occurred_at as latest_occurred_at,
  bool_or(action = 'opposed') over (partition by workspace_id, scope_id, contact_id, contact_point_id, purpose) as has_opposition
from public.crm_consent_events
order by workspace_id, scope_id, contact_id, contact_point_id, purpose, occurred_at desc, event_sequence desc;
revoke all on public.crm_consent_preferences from public, anon, authenticated, service_role;
grant select on public.crm_consent_preferences to service_role;

create function public.record_crm_consent_1033(
  p_id uuid, p_workspace_id text, p_scope_id uuid, p_contact_id uuid, p_contact_point_id uuid,
  p_action text, p_notice_version text, p_source text, p_evidence_ref text, p_occurred_at timestamptz
) returns uuid
language plpgsql security definer set search_path = pg_catalog, public as $$
declare existing public.crm_consent_events%rowtype;
begin
  -- Serialize writes per point; enforce its full tenant identity and email type.
  perform 1 from public.crm_contact_points
   where workspace_id = p_workspace_id and scope_id = p_scope_id
     and contact_id = p_contact_id and id = p_contact_point_id and kind = 'email'
   for update;
  if not found then raise exception 'Point de contact introuvable' using errcode = '23503'; end if;
  insert into public.crm_consent_events(id, workspace_id, scope_id, contact_id, contact_point_id,
    purpose, action, notice_version, source, evidence_ref, occurred_at)
  values (p_id, p_workspace_id, p_scope_id, p_contact_id, p_contact_point_id,
    'marketing_email', p_action, p_notice_version, p_source, p_evidence_ref, p_occurred_at)
  on conflict (id) do nothing;
  select * into existing from public.crm_consent_events where id = p_id;
  if existing.workspace_id is distinct from p_workspace_id or existing.scope_id is distinct from p_scope_id
    or existing.contact_id is distinct from p_contact_id or existing.contact_point_id is distinct from p_contact_point_id
    or existing.action is distinct from p_action or existing.notice_version is distinct from p_notice_version
    or existing.source is distinct from p_source or existing.evidence_ref is distinct from p_evidence_ref
    or existing.occurred_at is distinct from p_occurred_at then
    raise exception 'Identifiant de consentement déjà utilisé avec un contenu différent' using errcode = '23505';
  end if;
  return p_id;
end $$;
revoke all on function public.record_crm_consent_1033(uuid,text,uuid,uuid,uuid,text,text,text,text,timestamptz) from public, anon, authenticated;
grant execute on function public.record_crm_consent_1033(uuid,text,uuid,uuid,uuid,text,text,text,text,timestamptz) to service_role;
commit;
