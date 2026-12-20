begin;
set local search_path = pg_catalog, public;

-- Historical sources without a record remain unknown. Qualification conveys
-- neither marketing consent nor permission to create a CRM contact.
create table public.crm_lead_qualification (
  lead_id text primary key references public.leads(id) on delete cascade,
  workspace_id text not null references public.merchant_workspaces(id) on delete restrict,
  qualification text not null check (qualification in ('server_participation','reviewed_real','excluded')),
  evidence_ref text not null check (length(btrim(evidence_ref)) between 1 and 200),
  recorded_by text not null check (length(btrim(recorded_by)) between 1 and 200),
  recorded_at timestamptz not null default clock_timestamp()
);
alter table public.crm_lead_qualification enable row level security;
revoke all on public.crm_lead_qualification from public, anon, authenticated;
grant select, insert, update on public.crm_lead_qualification to service_role;
commit;
