create or replace function public.mutate_merchant_lead_prize_1121(
  p_lead_id text, p_merchant_id text, p_action text,
  p_operator_user_id text default null, p_purchase_confirmed boolean default false
)
returns table (
  id text, campaign_id text, first_name text, email text, marketing_consent boolean,
  consent_timestamp timestamptz, prize_id text, status text, created_at timestamptz,
  action_confirmed boolean, redemption_code text, reward_available_at timestamptz,
  reward_expires_at timestamptz, redeemed_at timestamptz, redeemed_by_user_id text,
  purchase_verified boolean
)
language plpgsql security invoker set search_path = pg_catalog, public
as $$
begin
  if p_action is null or p_action not in ('redeem', 'reset') then
    raise exception 'Action de retrait invalide';
  end if;

  perform 1 from public.leads l
    join public.campaigns c on c.id = l.campaign_id and c.merchant_id = p_merchant_id
    where l.id = p_lead_id for update of l, c;
  if not found then return; end if;

  if p_action = 'redeem' then
    perform public.redeem_cashier_lead_prize(p_lead_id, p_merchant_id, p_operator_user_id, p_purchase_confirmed);
  else
    perform public.reset_campaign_lead_prize(p_lead_id);
  end if;

  return query select l.id, l.campaign_id, l.first_name, l.email, l.marketing_consent,
    l.consent_timestamp, l.prize_id, l.status, l.created_at, l.action_confirmed,
    l.redemption_code, l.reward_available_at, l.reward_expires_at, l.redeemed_at,
    l.redeemed_by_user_id, l.purchase_verified
    from public.leads l where l.id = p_lead_id;
end;
$$;

revoke all on function public.mutate_merchant_lead_prize_1121(text, text, text, text, boolean)
  from public, anon, authenticated;
grant execute on function public.mutate_merchant_lead_prize_1121(text, text, text, text, boolean)
  to service_role;
