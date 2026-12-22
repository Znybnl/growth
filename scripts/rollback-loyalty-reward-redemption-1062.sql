-- Retour arrière seulement avant toute utilisation réelle. Ne jamais effacer les traces.
begin;
lock table public.loyalty_reward_redemptions_1062 in access exclusive mode;
do $$ begin
 if exists (select 1 from public.loyalty_reward_redemptions_1062) then
  raise exception 'Rollback refusé : des récompenses ont été utilisées';
 end if;
end $$;
drop function public.loyalty_checkout_redeem_1062(text,text,text,uuid,uuid,uuid,uuid,uuid);
drop table public.loyalty_reward_redemptions_1062;
drop index public.loyalty_rewards_scope_id_1062;
commit;
