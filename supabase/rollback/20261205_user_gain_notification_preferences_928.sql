-- Safe application rollback helper for #928.
-- Keep the additive user-preference table and RPC in place. The previous
-- application reads the per-location table, so project each user's current
-- global choice onto every currently authorized location before reverting UI.
begin;

insert into public.merchant_gain_notification_preferences
  (user_id,merchant_id,frequency,enabled_frequencies,updated_at)
select p.user_id,m.id,coalesce(p.enabled_frequencies[1],'disabled'),p.enabled_frequencies,p.updated_at
from public.merchant_gain_notification_user_preferences p
join public.merchant_workspace_memberships w on w.merchant_user_id=p.user_id and w.status='active'
join public.merchants m on m.workspace_id=w.workspace_id and m.location_status='active'
where w.role in ('owner','admin') or exists(
  select 1 from public.merchant_membership_locations a
  where a.membership_id=w.id and a.merchant_id=m.id)
on conflict(user_id,merchant_id) do update set
  frequency=excluded.frequency,
  enabled_frequencies=excluded.enabled_frequencies,
  updated_at=excluded.updated_at;

commit;
