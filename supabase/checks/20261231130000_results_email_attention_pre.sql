begin read only;

do $$
begin
  perform id, merchant_id from public.campaigns limit 0;
  perform id, campaign_id, prize_id, status, reward_expires_at, created_at from public.leads limit 0;
  perform campaign_id, lead_id, status from public.reward_email_deliveries limit 0;
  if to_regprocedure('public.get_campaign_attention_leads(text,text)') is not null then
    raise exception 'La fonction E-mails à traiter existe déjà. Vérifier la cible et son historique.';
  end if;
  if not exists (
    select 1 from pg_catalog.pg_index
    where indexrelid = to_regclass('public.reward_email_deliveries_campaign_status_idx')
      and indrelid = 'public.reward_email_deliveries'::regclass
      and indisready and indisvalid
  ) then
    raise exception 'Index des incidents par jeu, statut et contact indisponible.';
  end if;
end $$;

commit;
