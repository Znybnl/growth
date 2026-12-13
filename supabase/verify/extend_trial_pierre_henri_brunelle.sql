-- Prolongation ponctuelle de la période d'essai de 30 jours.
-- À exécuter dans l'éditeur SQL Supabase de la base de production.
-- Le script échoue volontairement si l'adresse ne correspond pas à un seul compte.

begin;

do $$
declare
  target_count integer;
begin
  select count(distinct u.id)
    into target_count
  from public.merchant_users u
  where lower(trim(u.email)) = lower('pierre-henri.brunelle@krys-group.com');

  if target_count <> 1 then
    raise exception
      'Compte introuvable ou adresse non unique (% comptes correspondants).',
      target_count;
  end if;
end;
$$;

with target as (
  select distinct u.id as user_id
  from public.merchant_users u
  where lower(trim(u.email)) = lower('pierre-henri.brunelle@krys-group.com')
)
insert into public.merchant_user_billing as billing (
  user_id, trial_end_date
)
select target.user_id, now() + interval '30 days'
from target
on conflict (user_id) do update
set trial_end_date = coalesce(billing.trial_end_date, now()) + interval '30 days'
returning billing.user_id, billing.trial_end_date;

commit;
