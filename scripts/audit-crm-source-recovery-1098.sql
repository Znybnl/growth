-- Read-only catalogue inventory. Results describe the schema, not coverage of
-- actual erasures. No rows from application tables are read.
with targets as (
  select to_regclass('public.leads') as leads,
    to_regclass('public.archived_leads') as archives,
    to_regclass('public.campaigns') as campaigns
), dependencies as (
  select target.label, c.conrelid::regclass::text as referencing_table,
    case c.confdeltype
      when 'c' then 'cascade'
      when 'n' then 'set_null'
      when 'd' then 'set_default'
      when 'r' then 'restrict'
      when 'a' then 'no_action'
    end as on_delete
  from targets t
  cross join lateral (values ('leads', t.leads), ('archives', t.archives),
    ('campaigns', t.campaigns)) target(label, relation)
  join pg_constraint c on c.confrelid = target.relation and c.contype = 'f'
), archive as (
  select c.relrowsecurity and not has_table_privilege('anon', c.oid, 'select')
    and not has_table_privilege('authenticated', c.oid, 'select') as restricted,
    exists (
      select 1 from pg_attribute a join pg_constraint k on k.conrelid = a.attrelid
      where a.attrelid = c.oid and a.attname = 'id' and not a.attisdropped
        and k.contype = 'p' and k.conkey = array[a.attnum]
    ) as id_is_primary_key
  from targets t join pg_class c on c.oid = t.archives
)
select t.leads is not null as leads_present,
  t.archives is not null as archives_present,
  coalesce(a.restricted, false) as archive_read_restricted,
  coalesce(a.id_is_primary_key, false) as archive_id_is_primary_key,
  to_regprocedure('public.purge_personal_data()') is not null as purge_present,
  to_regclass('public.crm_erasure_journal') is not null as projection_journal_present,
  exists (
    select 1 from pg_constraint c
    where c.conrelid = t.leads and c.confrelid = t.campaigns
      and c.contype = 'f' and c.confdeltype = 'c'
  ) as campaign_delete_cascades_to_leads,
  coalesce((
    select jsonb_agg(to_jsonb(d) order by d.label, d.referencing_table, d.on_delete)
    from dependencies d
  ), '[]'::jsonb) as inbound_foreign_keys
from targets t left join archive a on true;
