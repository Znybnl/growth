begin;
-- Bloquer une émission ou vérification en cours avant de contrôler l'expiration.
lock table public.loyalty_challenges in access exclusive mode;
do $$
begin
 if exists(select 1 from public.loyalty_challenges where marketing_act_id is not null and consumed_at is null and expires_at>clock_timestamp()) then
  raise exception 'Des demandes de vérification Fidélité sont encore en cours';
 end if;
end $$;
drop function public.loyalty_marketing_preferences(uuid,text,boolean);
drop function public.consume_loyalty_marketing_challenge(uuid,uuid,text,text);
drop function public.issue_loyalty_marketing_challenge(uuid,uuid,text,text,boolean,uuid);
drop function public.loyalty_marketing_preferences_private(uuid,text,text,uuid,text,timestamptz);
alter table public.loyalty_challenges drop constraint loyalty_marketing_choice_shape,
 drop column marketing_act_id, drop column marketing_notice_version, drop column marketing_occurred_at;
commit;
