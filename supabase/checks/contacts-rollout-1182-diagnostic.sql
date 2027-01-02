-- Lecture seule. Les résultats sont agrégés et ne contiennent aucune fiche.
with sites as materialized (
  select workspace_id,id from public.merchants
  where location_status='active' and workspace_id is not null
), scoped as (
  select t.workspace_id,t.id,count(distinct sc.id) as scopes,
    count(distinct sc.id) filter(where exists(
      select 1 from public.customer_scope_locations other
      where (other.workspace_id,other.scope_id)=(t.workspace_id,sc.id) and other.location_id<>t.id
    )) as scopes_partages
  from sites t
  left join public.customer_scope_locations sl
    on (sl.workspace_id,sl.location_id)=(t.workspace_id,t.id)
    and sl.valid_from<=now() and (sl.valid_until is null or sl.valid_until>now())
  left join public.customer_scopes sc on (sc.workspace_id,sc.id)=(t.workspace_id,sl.scope_id)
    and sc.status='active' and sc.verified_config_at is not null
  group by t.workspace_id,t.id
), workspaces as (
  select distinct workspace_id from sites
)
select
  (select count(*) from sites) as etablissements_actifs,
  (select count(*) from scoped where scopes=0) as etablissements_sans_scope_verifie,
  (select count(*) from scoped where scopes<>1 or scopes_partages<>0) as etablissements_sans_scope_monosite,
  (select count(*) from workspaces w where not exists(
    select 1 from crm_source_recovery.coverage c where c.workspace_id=w.workspace_id and c.segment='leads'
  )) as workspaces_sans_couverture_jeux,
  (select count(*) from workspaces w where not exists(
    select 1 from crm_source_recovery.coverage c where c.workspace_id=w.workspace_id and c.segment='archives'
  )) as workspaces_sans_couverture_archives,
  j.armed as journal_arme,j.suspended as journal_suspendu,
  coalesce(c.pilot_location='merchant-f0059390' and c.enabled and c.pilot_current_sources,false)
    as pilote_boutique_demo_actif
from crm_source_recovery.checkpoint j cross join public.contacts_projection_capture_1091 c
where j.singleton and c.singleton;
