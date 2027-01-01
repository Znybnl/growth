-- Operator read-only check after replay, while external readers remain isolated.
-- Fill all five values from the independently verified witness and backup.
with supplied(workspace_id,generation,revision,receipt,backup_at) as (
  values (null::text,null::uuid,null::bigint,null::uuid,null::timestamptz)
), authorized_in_sql as (
  select 1 from supplied s
  join crm_source_recovery.checkpoint c on c.singleton and c.armed and c.suspended
    and (c.generation,c.revision,c.receipt)=(s.generation,s.revision,s.receipt)
  join crm_source_recovery.coverage v on (v.workspace_id,v.segment)=(s.workspace_id,'leads')
    and v.oldest_backup_at<=s.backup_at
  where isfinite(s.backup_at) and s.backup_at<=statement_timestamp()
), erased as materialized (
  select e.source_token from crm_source_recovery.erasure e where e.observed
)
select check_name,ok from (values
  ('checkpoint_matches_supplied_receipt',exists(select 1 from authorized_in_sql)),
  ('intents_complete',exists(select 1 from authorized_in_sql) and not exists(
    select 1 from crm_source_recovery.operation o
    where o.writer is not null or o.expected_count<>(
      select count(*) from crm_source_recovery.erasure e where e.operation_id=o.id and e.observed))),
  ('no_erased_active_or_archived_source',exists(select 1 from authorized_in_sql) and not exists(
    select 1 from public.leads l join erased e on e.source_token in (
      crm_source_recovery.source_key(l.id,l.created_at),
      crm_source_recovery.source_key(l.id,(to_jsonb(l)->>'pre_game_collected_at')::timestamptz))
    union all
    select 1 from public.archived_leads a join erased e on e.source_token in (
      crm_source_recovery.source_key(a.id,a.original_created_at),
      crm_source_recovery.source_key(a.id,(to_jsonb(a)->>'pre_game_collected_at')::timestamptz)))),
  ('no_erased_projected_source',exists(select 1 from authorized_in_sql) and not exists(
    select 1 from public.contacts_projection_sources_1091 s join erased e
      on e.source_token=crm_source_recovery.source_key(s.source_id,s.source_at)
    where s.source_kind='lead'))
) checks(check_name,ok) order by check_name;
