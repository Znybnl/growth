-- Généré par scripts/build-contacts-rollout-install-sql.mjs. Copier le fichier entier.
begin;

set local lock_timeout='4s';

select pg_advisory_xact_lock(1182, 0);

-- Suspendre le mode général et les accès applicatifs avant ce retour.
-- La petite borne d'affectation reste en base si elle protège déjà des faits.
do $$
begin
  if exists(select 1 from public.campaigns where contacts_assigned_at_1182 is not null)
    or exists(select 1 from public.merchants where contacts_assigned_at_1182 is not null)
  then raise exception 'Des bornes de rattachement doivent être conservées. Gardez la migration et suspendez le mode général.';
  end if;
end $$;
drop function public.contacts_rollout_create_1182(text,text,text,uuid,text,text,text,text);
drop function public.contacts_rollout_history_1182(text,text,text,jsonb);
drop function crm_source_recovery.contacts_standard_history_1182(text,text,text,text,integer,integer,boolean,text,text,text,text);
drop trigger contacts_assignment_1182 on public.campaigns;
drop trigger contacts_assignment_1182 on public.merchants;
drop function crm_source_recovery.track_contacts_assignment_1182();
alter table public.campaigns drop column contacts_assigned_at_1182;
alter table public.merchants drop column contacts_assigned_at_1182;

commit;
