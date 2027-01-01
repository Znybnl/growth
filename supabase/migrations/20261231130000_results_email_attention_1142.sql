begin;

create function public.get_campaign_attention_leads(p_merchant_id text, p_campaign_id text)
returns setof public.leads
language sql
stable
security invoker
as $$
  select l.*
  from public.leads l
  join public.campaigns c on c.id = l.campaign_id
  where c.merchant_id = p_merchant_id
    and l.campaign_id = p_campaign_id
    and nullif(l.prize_id, '') is not null
    and l.status = 'claimed'
    and (l.reward_expires_at is null or l.reward_expires_at >= pg_catalog.statement_timestamp())
    and exists (
      select 1
      from public.reward_email_deliveries d
      where d.campaign_id = l.campaign_id
        and d.lead_id = l.id
        and d.status in ('failed', 'bounced', 'complained', 'suppressed')
    );
$$;

revoke all on function public.get_campaign_attention_leads(text, text) from public, anon, authenticated;
grant execute on function public.get_campaign_attention_leads(text, text) to service_role;

notify pgrst, 'reload schema';
commit;
