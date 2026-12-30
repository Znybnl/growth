-- Read-only catalogue check; does not activate or reconcile data.
select to_regclass('public.contacts_projection_bootstrap_1091') is not null
  and to_regclass('public.contacts_projection_capture_1091') is not null
  and to_regclass('public.contacts_projection_pending_1091') is not null
  and to_regclass('public.contacts_projection_sources_1091') is not null
  and to_regclass('public.leads') is not null and to_regclass('public.campaigns') is not null
  and to_regclass('public.archived_leads') is not null
  and to_regprocedure('public.contacts_projection_reconcile_1091(text,integer)') is not null as dependencies_present,
  not exists(select 1 from (values ('campaigns','id'),('campaigns','merchant_id'),('leads','id'),('leads','campaign_id'),
    ('leads','first_name'),('leads','email'),('leads','created_at'),('archived_leads','id'),
    ('contacts_projection_sources_1091','workspace_id'),('contacts_projection_sources_1091','source_id'),('contacts_projection_sources_1091','source_parent_id'),
    ('contacts_projection_sources_1091','source_kind'),('contacts_projection_sources_1091','first_name'),('contacts_projection_sources_1091','email'),
    ('contacts_projection_sources_1091','source_at'),('contacts_projection_sources_1091','location_id'),
    ('contacts_projection_pending_1091','lead_id'),('contacts_projection_pending_1091','campaign_id'),('contacts_projection_pending_1091','priority'),
    ('contacts_projection_bootstrap_1091','workspace_id'),('contacts_projection_bootstrap_1091','location_id'),
    ('contacts_projection_bootstrap_1091','updated_at'),('contacts_projection_bootstrap_1091','cursor_id'),
    ('contacts_projection_bootstrap_1091','scan_complete'),('contacts_projection_capture_1091','enabled')) expected(t,c)
    where not exists(select 1 from information_schema.columns x where x.table_schema='public' and x.table_name=expected.t and x.column_name=expected.c)) as columns_present,
  to_regprocedure('public.contacts_projection_capture_transition_1091()') is null
    and to_regprocedure('public.contacts_projection_campaign_move_1091()') is null
    and not exists(select 1 from pg_trigger where not tgisinternal and
      ((tgrelid=to_regclass('public.contacts_projection_capture_1091') and tgname='contacts_projection_capture_transition_1091')
        or (tgrelid=to_regclass('public.campaigns') and tgname='contacts_projection_campaign_move_1091'))) as triggers_absent;
