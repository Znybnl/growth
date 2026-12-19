# Permissions marchandes — issue #1019

## Comportement et périmètre

Les sessions relisent les adhésions à chaque requête : rôle et statut doivent être connus, le workspace doit correspondre et chaque site utilisable doit être associé, actif et dans ce workspace. Une erreur de lecture ferme l'accès. Les comptes historiques conservent leurs droits attestés par une adhésion active et une association valide ; aucune absence ne devient propriétaire par défaut. Les sites d'autres workspaces accessibles sont proposés au changement de site, mais les opérations restent bornées au workspace actif. La caisse, l'affiliation et la duplication vérifient le rôle ; la duplication relit aussi ses sites et le rôle de la source. Une session ancienne ne conserve pas un rôle révoqué à la requête suivante. Les refus distinguent en interne suspension, absence, incohérence et indisponibilité ; les messages publics ne révèlent pas les données techniques.

Une migration additive remplace deux fonctions de notifications de gains : les propriétaires et administrateurs doivent eux aussi être explicitement associés au site. Elle ne modifie aucune ligne ni politique RLS. Elle peut empêcher des notifications jusque-là autorisées implicitement ; l'outbox et les préférences sont conservées. Aucune régularisation des comptes ou de la facturation n'est incluse. Le rapprochement d'identité existant par e-mail ne modifie plus les métadonnées Auth lors de la résolution de session. Les données utilisées par les jeux publics et les retraits ne sont pas modifiées.

## Diagnostic avant production

Il n'existe pas de préproduction autonome. Avant toute lecture de production, obtenir une autorisation distincte, confirmer la cible documentée et utiliser un accès PostgreSQL en lecture seule. Exécuter `scripts/diagnostic-merchant-permissions-1019.sql` depuis le commit candidat, sans consigner de résultat nominatif ; il retourne des comptages qui peuvent se chevaucher et termine sa transaction par `rollback`. La suite `npm run test:merchant-permissions -w @okado/web-app` teste ce SQL sur des fixtures synthétiques. Le diagnostic détecte des cas à examiner, pas la légitimité d'un accès ni toutes les erreurs temporelles de lecture. Un rôle ou un rattachement historiquement légitime doit être établi par une enquête ciblée autorisée ; toute correction de données nécessite une autorisation séparée.

Le 19 décembre 2026, le propriétaire indique avoir exécuté le diagnostic final en lecture seule sur Supabase Production et valide les résultats agrégés suivants : **47 comptes**, et **0** pour chacun des huit indicateurs : sans adhésion active, avec suspension, sans site valide, droits non établis, accès historique à vérifier, données incohérentes, adhésion sans site valide et notifications sur sites implicites à vérifier. Aucun compte n'a été régularisé. Ce résultat est communiqué par le propriétaire ; l'agent n'a pas exécuté la requête ni vérifié directement sa cible. Il ne garantit pas l'absence de changement ultérieur entre le diagnostic et la mise en service.

## Contrôle en lecture seule des fonctions avant/après migration

Sur la cible Production confirmée et après autorisation de lecture, exécuter la requête ci-dessous dans le SQL Editor. Elle lit uniquement les catalogues PostgreSQL et affiche deux lignes, y compris si une fonction manque. Le champ `definition` contient le code des fonctions : vérifier qu'il ne contient pas de secret avant de le partager. Aucun identifiant de compte ni donnée de joueur n'est requis.

```sql
begin transaction read only;
with expected(signature, expected_result) as (
  values
    ('public.can_receive_merchant_gain_notification(text,text)', 'boolean'),
    ('public.set_merchant_gain_notification_user_preferences(text,text[])',
     'public.merchant_gain_notification_user_preferences')
), resolved as (
  select e.*, to_regprocedure(e.signature)::oid as function_oid from expected e
)
select r.signature,
  p.oid is not null as presente,
  pg_get_function_identity_arguments(p.oid) as arguments,
  pg_get_function_result(p.oid) as type_retour,
  case when p.oid is null then false
    else p.prorettype = to_regtype(r.expected_result)::oid end as retour_attendu,
  pg_get_userbyid(p.proowner) as proprietaire,
  p.prosecdef as security_definer,
  p.proconfig as configuration,
  case when p.oid is null then null else (
    select coalesce(jsonb_agg(jsonb_build_object(
      'beneficiaire', case when a.grantee = 0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end,
      'accorde_par', pg_get_userbyid(a.grantor), 'peut_retransmettre', a.is_grantable
    ) order by a.grantee), '[]'::jsonb)
    from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
    where a.privilege_type = 'EXECUTE'
  ) end as privileges_execute,
  case when p.oid is null then null else exists (
    select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
    where a.grantee = 0 and a.privilege_type = 'EXECUTE'
  ) end as execute_public,
  case when p.oid is null then null else has_function_privilege('anon', p.oid, 'EXECUTE') end as execute_anon,
  case when p.oid is null then null else has_function_privilege('authenticated', p.oid, 'EXECUTE') end as execute_authenticated,
  case when p.oid is null then null else has_function_privilege('service_role', p.oid, 'EXECUTE') end as execute_service_role,
  case when p.oid is null then null else pg_get_functiondef(p.oid) end as definition
from resolved r left join pg_proc p on p.oid = r.function_oid
order by r.signature;
rollback;
```

Arrêter si une fonction est absente, si le type de retour ou la définition diffère de la version attendue, si `security_definer` ou le `search_path` attendu a changé, si PUBLIC/anon/authenticated peut exécuter ou si service_role ne le peut pas. Avant migration, comparer les définitions aux migrations `20261006_merchant_gain_notifications_473.sql` et `20261205_user_gain_notification_preferences_928.sql` et vérifier qu'aucune évolution ultérieure n'est écrasée ; après migration, comparer avec `20261218230000_merchant_notification_access_1019.sql` et confirmer les mêmes propriétaires et privilèges. Une création de fonction absente ne conserve pas les anciens privilèges : ne pas appliquer la migration dans ce cas. Le contrôle par `to_regprocedure` ne prouve pas l'absence d'autres surcharges ; toute surcharge inattendue nécessite analyse.

## Tests et retour arrière

Exécuter lint, build, `test:merchant-permissions`, les suites affiliation, duplication, participations, tirage et facturation ainsi que les tests navigateur documentés dans la PR. Vérifier manuellement la sélection d'un site autorisé, le refus d'un site non associé et l'accès caisse d'un rôle autorisé. Les captures doivent être inspectées, pas seulement produites.

Avant toute migration autorisée, suivre `docs/MIGRATION_RELEASE_RUNBOOK.md` : confirmer le projet, les fonctions et leurs permissions, exécuter le diagnostic, vérifier une sauvegarde restaurable et consigner le SHA. Tester la migration et son rollback sur une base isolée. Appliquer la migration avant le code après validation explicite du propriétaire ; observer les notifications et la caisse après livraison.

En cas d'incident après une livraison expressément autorisée, revenir au dernier déploiement applicatif connu fonctionnel en suivant le runbook incident et surveiller les connexions et parcours caisse. Si nécessaire et sur autorisation distincte, exécuter `supabase/rollback/20261218230000_merchant_notification_access_1019.sql` sur la cible vérifiée : il restaure les deux définitions précédentes sans supprimer de données. Le retour applicatif et ce rollback SQL rétablissent les accès permissifs de l'issue ; considérer cette mesure comme temporaire et limiter les opérations concernées jusqu'à une correction validée. Toute opération de production, y compris rollback et diagnostic, requiert l'autorisation applicable.
