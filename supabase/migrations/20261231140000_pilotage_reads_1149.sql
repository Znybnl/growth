begin;

create function public.get_platform_pilotage_metrics()
returns table (
  merchant_id text, contacts bigint, pending_rewards bigint, low_stock bigint,
  exhausted_stock bigint, failed_emails bigint, campaigns bigint, active_campaigns bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with game_counts as (
    select c.merchant_id, count(*) as campaigns, count(*) filter (where c.is_active) as active_campaigns
    from public.campaigns c
    group by c.merchant_id
  )
  select coalesce(m.merchant_id, g.merchant_id),
    coalesce(m.contacts, 0), coalesce(m.pending_rewards, 0), coalesce(m.low_stock, 0),
    coalesce(m.exhausted_stock, 0), coalesce(m.failed_emails, 0),
    coalesce(g.campaigns, 0), coalesce(g.active_campaigns, 0)
  from public.get_platform_operational_metrics() m
  full join game_counts g on g.merchant_id = m.merchant_id;
$$;

create function public.get_pilotage_last_sign_ins(p_merchant_user_ids text[])
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(matches), '[]'::jsonb)
  from (
    select u.raw_app_meta_data ->> 'merchant_user_id' as merchant_user_id,
      case when count(*) <> 1 then 'unavailable'
        when max(u.last_sign_in_at) is null then 'never' else 'available' end as status,
      case when count(*) = 1 then max(u.last_sign_in_at) end as last_sign_in_at
    from auth.users u
    where u.raw_app_meta_data ->> 'merchant_user_id' = any(p_merchant_user_ids)
      and jsonb_typeof(u.raw_app_meta_data -> 'merchant_user_id') = 'string'
    group by u.raw_app_meta_data ->> 'merchant_user_id'
  ) matches;
$$;

revoke all on function public.get_platform_pilotage_metrics() from public, anon, authenticated;
grant execute on function public.get_platform_pilotage_metrics() to service_role;
revoke all on function public.get_pilotage_last_sign_ins(text[]) from public, anon, authenticated;
grant execute on function public.get_pilotage_last_sign_ins(text[]) to service_role;

notify pgrst, 'reload schema';
commit;
