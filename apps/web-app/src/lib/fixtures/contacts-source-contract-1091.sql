-- Synthetic integration adapter only. Uses #1106 fixture functions, not a
-- production witness. Authorization and source exclusion precede grouping.
with permitted as materialized (
  select m.id from public.merchant_workspace_memberships m
  join public.merchants s on s.id=$3 and s.workspace_id=m.workspace_id and s.location_status='active'
  join public.merchant_membership_locations ml on ml.membership_id=m.id and ml.merchant_id=s.id
  where m.merchant_user_id=$1 and m.workspace_id=$2 and m.status='active'
  for share of m,s,ml
), segment as materialized (
  select case when exists(select 1 from permitted) then
    crm_source_recovery_fixture.segment_state($2,'leads',$4,$5,$6,$7)
    else 'unauthorized' end as state
), authorized as materialized (
  select h.id,h.source_token,h.email,l.first_name
  from crm_source_recovery_fixture.historical_row h
  join public.leads l on l.id=h.id
  join public.campaigns c on c.id=l.campaign_id and c.merchant_id=$3
  cross join permitted
  where h.workspace_id=$2 and h.segment='leads'
), visible as materialized (
  select * from authorized where (select state from segment)='ready'
    and crm_source_recovery_fixture.source_erased(source_token) is false
), grouped as (
  select public.contacts_history_email_1091(email) as address,count(*)::int as sources,
    array_agg(first_name order by id) as first_names
  from visible group by public.contacts_history_email_1091(email)
)
select (select state from segment) as state,
  (select state from segment)<>'ready' or exists(select 1 from authorized where crm_source_recovery_fixture.source_erased(source_token) is null) as incomplete,
  (select count(*)::int from grouped) as groups,
  (select count(*)::int from visible) as sources,
  (select count(*)::int from visible where first_name='Jean-Pierre') as old_name_matches,
  coalesce((select jsonb_agg(jsonb_build_object('address',address,'sources',sources,'firstNames',first_names) order by address) from grouped),'[]'::jsonb) as rows;
