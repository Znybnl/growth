# P1-01 — Schéma des scopes clients (#1022)

La migration `20261219170000_customer_scope_foundation_1022.sql` ajoute uniquement les tables `customer_scopes` et `customer_scope_locations`, des index et l'extension PostgreSQL `btree_gist` si nécessaire. Elle ne crée aucun scope ni association, ne lit ou modifie aucun contact, et n'active aucun flag. Les anciennes tables et identifiants restent inchangés. Le workspace est une frontière technique ; un scope distinct représente un responsable de traitement explicitement validé. Un scope actif exige `verified_config_at` ; ce champ seul ne prouve pas une validation juridique.

Les clés étrangères composites imposent que l'établissement et le scope appartiennent au workspace ; la contrainte d'exclusion interdit deux périodes d'association qui se chevauchent pour un même établissement, y compris deux scopes différents. Les périodes sont semi-ouvertes `[début, fin)` : deux périodes adjacentes sont autorisées. Les deux tables activent RLS ; public, anon et authenticated n'ont aucun grant et service_role a CRUD. Aucune politique permissive, route, RPC métier ou adaptateur de production n'est ajouté. `service_role` contourne RLS : avant toute exposition CRM, des contrôles serveur et DB effectifs et #1019 ou une protection équivalente restent nécessaires.

## Avant toute application en production

Cette PR ne constitue pas une autorisation d'application. Après validation distincte du propriétaire : vérifier le projet exact, l'état réel du schéma et l'historique des migrations, les extensions installées et le droit d'installer `btree_gist`, ainsi qu'une sauvegarde restaurable et son horodatage. Évaluer les verrous et le temps de création de l'index unique `(workspace_id,id)` sur `merchants`. Si les objets existent déjà ou les préconditions diffèrent, arrêter et analyser ; ne pas forcer ni rejouer sans diagnostic. L'ancien code reste compatible avec ces seules additions.

## Contrôle manuel après migration autorisée

Exécuter en lecture seule `scripts/check-customer-scopes-1022.sql` dans le SQL Editor du projet confirmé. Résultats attendus : extension présente ; deux tables avec RLS active ; `anon_select`, `authenticated_select` et `public_has_any_grant` faux, `service_crud` vrai ; aucune politique permissive ; contraintes de FK composites, bornes temporelles et exclusion GiST présentes ; index listés. Immédiatement après première application, les deux comptages doivent être zéro. Une erreur ou tout résultat différent impose un arrêt et une analyse ; les comptages ne remplacent pas un audit des privilèges effectifs ou une recette de sécurité. Ne pas afficher de secrets ni de données personnelles dans les preuves.

## Retour arrière

Priorité : laisser le schéma additif en place, arrêter toute future utilisation et revenir au code précédent. Le script `supabase/rollback/20261219170000_customer_scope_foundation_1022.sql` refuse de s'exécuter si des scopes ou associations existent ; il ne supprime pas l'extension partagée. Les suppressions SQL sont interdites tant que des données ou dépendances existent : sauvegarder, analyser leurs usages et préparer un retour dédié après validation explicite. `DROP` sans `CASCADE` refuse les dépendances restantes. Ne pas appliquer ce rollback en production sans validation.

## Tests et limites

`npm run test:customer-scope-sql -w @okado/web-app` utilise une base PGlite locale, migrations réelles et fixtures synthétiques. Il vérifie la séparation des workspaces, clés composites, bornes, chevauchements, accès et rollback vide/non vide. PGlite seul ne démontre ni les autorisations du projet Supabase réel ni les courses entre deux connexions PostgreSQL indépendantes : vérifier ces points dans un environnement isolé adapté avant activation. G07/G08/G18 sont partiellement couverts au niveau contraintes ; G11/G16/G17 restent à prouver en intégration lorsque les adaptateurs seront raccordés.
