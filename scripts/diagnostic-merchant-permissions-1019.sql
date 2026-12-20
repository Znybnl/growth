-- Diagnostic agrégé uniquement. À exécuter sur une cible explicitement autorisée.
-- Aucun identifiant ni donnée personnelle n'est retourné.
begin transaction read only;
with accounts as (
  select u.id, u.merchant_id,
    count(distinct w.id) filter (where w.status = 'active') as active_memberships,
    count(distinct w.id) filter (where w.status = 'suspended') as suspended_memberships,
    count(distinct w.id) filter (where w.status = 'active' and w.role in ('owner','admin','manager','cashier','analyst')) as known_roles,
    count(distinct w.id) filter (where w.status = 'active' and (w.role is null or w.role not in ('owner','admin','manager','cashier','analyst'))) as invalid_roles,
    count(distinct w.id) filter (where w.status = 'active' and w.role in ('owner','admin') and exists (
      select 1 from public.merchants s where s.workspace_id = w.workspace_id and s.location_status = 'active'
      and not exists (select 1 from public.merchant_membership_locations a where a.membership_id = w.id and a.merchant_id = s.id)
    )) as implicit_notification_sites,
    count(distinct w.id) filter (where w.status = 'active' and not exists (
      select 1 from public.merchant_membership_locations a
      join public.merchants s on s.id = a.merchant_id
      where a.membership_id = w.id and s.workspace_id = w.workspace_id and s.location_status = 'active'
    )) as memberships_without_site,
    count(distinct l.merchant_id) filter (where w.status = 'active' and w.role in ('owner','admin','manager','cashier','analyst')
      and m.workspace_id = w.workspace_id and m.location_status = 'active') as valid_sites,
    count(distinct l.merchant_id) filter (where w.status = 'active' and (m.id is null or m.workspace_id is distinct from w.workspace_id or m.location_status is null or m.location_status not in ('active','archived'))) as inconsistent_sites,
    count(distinct l.merchant_id) filter (where w.status = 'active' and w.role in ('owner','admin','manager','cashier','analyst')
      and l.merchant_id = u.merchant_id and m.workspace_id = w.workspace_id and m.location_status = 'active') as historic_site_valid
  from public.merchant_users u
  left join public.merchant_workspace_memberships w on w.merchant_user_id = u.id
  left join public.merchant_membership_locations l on l.membership_id = w.id
  left join public.merchants m on m.id = l.merchant_id
  group by u.id, u.merchant_id
)
select count(*) as comptes,
  count(*) filter (where active_memberships = 0) as sans_adhesion_active,
  count(*) filter (where suspended_memberships > 0) as avec_suspension,
  count(*) filter (where valid_sites = 0) as sans_site_valide,
  count(*) filter (where active_memberships = 0 or known_roles = 0 or invalid_roles > 0 or valid_sites = 0 or memberships_without_site > 0 or inconsistent_sites > 0) as droits_non_etablis_a_analyser,
  count(*) filter (where historic_site_valid = 0) as acces_historique_a_verifier,
  count(*) filter (where invalid_roles > 0 or inconsistent_sites > 0) as donnees_incoherentes,
  count(*) filter (where memberships_without_site > 0) as adhesion_sans_site_valide,
  count(*) filter (where implicit_notification_sites > 0) as notifications_sites_implicites_a_verifier
from accounts;
rollback;
