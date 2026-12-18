begin;

-- Restrict notification access to an active, explicitly assigned site.
create or replace function public.can_receive_merchant_gain_notification(p_user text, p_merchant text)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from public.merchants m
    join public.merchant_workspace_memberships w on w.workspace_id=m.workspace_id
    where m.id=p_merchant and m.location_status='active'
      and w.merchant_user_id=p_user and w.status='active'
      and w.role in ('owner','admin','manager','cashier','analyst')
      and exists (select 1 from public.merchant_membership_locations a
        where a.membership_id=w.id and a.merchant_id=m.id)
  )
$$;

create or replace function public.set_merchant_gain_notification_user_preferences(
  p_user text, p_frequencies text[]
) returns public.merchant_gain_notification_user_preferences
language plpgsql security definer set search_path = public, pg_temp as $$
declare result public.merchant_gain_notification_user_preferences;
  normalized text[]; legacy_frequency text; target record;
begin
  if p_frequencies is null or exists(
    select 1 from unnest(p_frequencies) requested(frequency)
    where requested.frequency is null or requested.frequency not in ('instant','daily','weekly','monthly'))
  then raise exception 'Invalid notification frequencies'; end if;
  select coalesce(array_agg(selected.frequency
      order by array_position(array['instant','daily','weekly','monthly']::text[],selected.frequency)),
      array[]::text[])
    into normalized from (
      select distinct requested.frequency from unnest(p_frequencies) requested(frequency)
    ) selected;
  if not exists (
    select 1 from public.merchant_users u
    join public.merchant_workspace_memberships w on w.merchant_user_id=u.id and w.status='active'
    join public.merchants m on m.workspace_id=w.workspace_id and m.location_status='active'
    where u.id=p_user and w.role in ('owner','admin','manager','cashier','analyst') and exists (
      select 1 from public.merchant_membership_locations a
      where a.membership_id=w.id and a.merchant_id=m.id)
  ) then raise exception 'Access denied'; end if;

  insert into public.merchant_gain_notification_user_preferences(user_id,enabled_frequencies)
    values(p_user,normalized)
    on conflict(user_id) do update set
      enabled_frequencies=excluded.enabled_frequencies,
      updated_at=case
        when merchant_gain_notification_user_preferences.enabled_frequencies<>excluded.enabled_frequencies then now()
        else merchant_gain_notification_user_preferences.updated_at end
    returning * into result;

  legacy_frequency:=coalesce(normalized[1],'disabled');
  for target in
    select distinct m.id merchant_id
    from public.merchant_users u
    join public.merchant_workspace_memberships w on w.merchant_user_id=u.id and w.status='active'
    join public.merchants m on m.workspace_id=w.workspace_id and m.location_status='active'
    where u.id=p_user and w.role in ('owner','admin','manager','cashier','analyst') and exists (
      select 1 from public.merchant_membership_locations a
      where a.membership_id=w.id and a.merchant_id=m.id)
  loop
    insert into public.merchant_gain_notification_preferences(user_id,merchant_id,frequency,enabled_frequencies)
      values(p_user,target.merchant_id,legacy_frequency,normalized)
      on conflict(user_id,merchant_id) do update set
        frequency=excluded.frequency,enabled_frequencies=excluded.enabled_frequencies,
        updated_at=case
          when merchant_gain_notification_preferences.enabled_frequencies<>excluded.enabled_frequencies then now()
          else merchant_gain_notification_preferences.updated_at end;
  end loop;

  update public.merchant_gain_notification_jobs j set status='cancelled',
    gains='[]'::jsonb,email_payload=null,recipient=null,lease_until=null,lease_token=null
    where j.user_id=p_user and j.frequency <> all(normalized)
      and j.status in ('pending','sending','needs_review');
  delete from public.merchant_gain_notification_events e
    where e.user_id=p_user and e.frequency <> all(normalized);
  return result;
end $$;

commit;
