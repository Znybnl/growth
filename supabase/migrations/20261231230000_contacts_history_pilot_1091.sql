begin;

-- Protect the pilot's scope and its recovery proof in the same transaction.
-- B2 still enforces the per-row rules and the journal still has the final say.
create function public.contacts_history_pilot_1091(p_operation text, p_scope uuid, p_args jsonb, p_proof jsonb)
returns jsonb language plpgsql volatile security definer set search_path = pg_catalog as $$
declare
  a record;
  result jsonb;
  previous_manual_detail text;
begin
  select * into a from jsonb_to_record(p_args) as x(
    p_user text, p_workspace text, p_location text, p_limit integer,
    p_source text, p_anchor text, p_loyalty_scope uuid);
  if (p_proof is not null and jsonb_typeof(p_proof) is distinct from 'object') or a.p_limit is null or a.p_limit not between 1 and 100
    or (p_operation = 'loyalty_projection' and not coalesce(a.p_source in ('all','game','manual','loyalty'), false))
    or (p_operation = 'detail' and not coalesce(starts_with(a.p_anchor,'legacy:') or starts_with(a.p_anchor,'crm:'), false))
    or not coalesce(p_operation in ('loyalty_projection','detail'), false)
  then return null; end if;

  perform 1 from public.merchant_workspace_memberships m
    join public.merchants l on l.id=a.p_location and l.workspace_id=m.workspace_id and l.location_status='active'
    join public.merchant_membership_locations ml on ml.membership_id=m.id and ml.merchant_id=l.id
    where m.merchant_user_id=a.p_user and m.workspace_id=a.p_workspace and m.status='active'
      and m.role in ('owner','admin','manager') for share of m,l,ml;
  if not found then return null; end if;

  perform 1 from public.customer_scopes sc where sc.id=p_scope and sc.workspace_id=a.p_workspace
    and sc.status='active' for update;
  if not found then return null; end if;
  perform 1 from public.customer_scope_locations sl
    where sl.workspace_id=a.p_workspace and (sl.location_id=a.p_location or sl.scope_id=p_scope) for share;
  if not exists (
    select 1 from public.customer_scope_locations sl where sl.workspace_id=a.p_workspace and sl.scope_id=p_scope
      and sl.location_id=a.p_location and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now())
  ) or exists (
    select 1 from public.customer_scope_locations sl where sl.workspace_id=a.p_workspace and sl.scope_id=p_scope
      and sl.location_id<>a.p_location
  ) or (select count(*) from public.customer_scope_locations sl where sl.workspace_id=a.p_workspace
      and sl.location_id=a.p_location and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now()))<>1
  then return null; end if;

  previous_manual_detail := current_setting('okado.contacts_pilot_manual_detail_1098', true);
  perform set_config('okado.contacts_pilot_manual_detail_1098', case when p_operation='detail' then 'on' else '' end, true);
  result := public.contacts_with_recovery_1098(p_operation, p_args || jsonb_build_object(
    'p_crm_verified',true,'p_loyalty_scope',case when a.p_loyalty_scope=p_scope then p_scope end), p_proof);
  perform set_config('okado.contacts_pilot_manual_detail_1098', previous_manual_detail, true);
  if result->'authorized' is distinct from 'true'::jsonb or result->'historicalIncomplete' is distinct from 'false'::jsonb
    or (p_operation='loyalty_projection' and result->'ready' is distinct from 'true'::jsonb)
  then return null; end if;
  if p_operation='loyalty_projection' then
    -- This attests the evaluated snapshot of the current list only. Earlier
    -- first-seen dates cannot be certified from an incomplete timeline.
    result:=result||jsonb_build_object('projectionEvidence',jsonb_build_object(
      'workspaceId',a.p_workspace,'locationId',a.p_location,'scopeId',p_scope,
      'verifiedAt',statement_timestamp(),
      'game','complete','manual','complete',
      'loyalty',case when a.p_loyalty_scope is null then 'absent'
        when result->'loyaltyAvailable'='true'::jsonb then 'complete' else 'unavailable' end,
      'firstSeenFrom',null,'firstSeenUntil',null));
  end if;
  return result;
end
$$;
revoke all on function public.contacts_history_pilot_1091(text, uuid, jsonb, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.contacts_history_pilot_1091(text, uuid, jsonb, jsonb) to service_role;

commit;
