# Inventaire non destructif de `business_logs` — Issue #866

**Date :** 28 novembre 2026  
**Base examinée :** dernier `origin/main` au commit `78e6264`.  
**Environnement :** tests PGlite sur données fictives. Aucune ligne ni agrégation réelle n'a été lue.

## Décision et résultat

Le seul livrable conservé ici est [une requête d'inventaire en lecture seule](../../supabase/maintenance/issue-866-business-logs-inventory.sql) et son test synthétique. Aucun nettoyage historique n'est livré ou exécuté.

La requête renvoie des volumes, bornes temporelles, catégories de champs et libellés de clés JSON autorisés. Elle ne retourne ni valeurs, ni échantillons, ni identifiants ou noms de clés dynamiques. Elle balaie la table et son JSON : avant une exécution sur une base réelle, l'opérateur doit évaluer la taille attendue, la fenêtre et les droits de lecture; aucune exécution réelle n'a été autorisée dans ce travail.

## Pourquoi le nettoyage historique est écarté

Les champs et payloads de `business_logs` ne sont pas tous superflus pour l'exploitation :

- La supervision transforme encore `payload.error` ou `payload.status` en résumé d'incident.
- Les écrans de support affichent le résumé; le filtrage par établissement et certains champs de contact/identifiants y sont aussi consommés.
- Les tâches planifiées utilisent des résumés pour présenter leur dernier résultat.

Vider tous les payloads et résumés effacerait donc des éléments utiles au diagnostic et au support. Sans inventaire agrégé réel ni revue métier des dépendances, il n'est pas possible de démontrer qu'un nettoyage plus ciblé serait nécessaire et sûr. Le SQL destructif préparé précédemment a été retiré du dépôt et ne fait plus partie d'aucune PR.

Le code de nouvelle écriture conserve l'assainissement ciblé dans #861. La table `cashier_redemption_audits` et ses archives restent inchangées. Aucune modification des ACL, de la RLS, des RPC ou du journal des retraits n'est proposée.

## Migration et déploiement

Le dépôt n'a pas de workflow GitHub qui applique les migrations Supabase. Le runbook de release prévoit qu'un opérateur prépare et applique explicitement les migrations dans la cible autorisée. Le nettoyage historique a été retiré de `supabase/migrations/`; il ne sera donc pas inclus dans un futur `db push` de migrations ordinaires. Aucun script irréversible ne figure dans cette PR.

L'inventaire demeure sous `supabase/maintenance/` et n'est pas lancé par un déploiement. Il ne faut pas le diriger vers une base réelle sans autorisation distincte du propriétaire et accord sur la cible et le créneau.

## Vérification locale

- `npm run test:business-logs-inventory --workspace @okado/web-app` : test PGlite sur fixture entièrement fictive; il vérifie agrégats de colonnes, dates, libellés allowlistés et absence de valeurs sensibles dans le résultat.
- Aucun test n'altère l'historique; les données synthétiques sont détruites à la fermeture de l'instance PGlite.
- Les mesures de volumes réels, le comportement de supervision sur la production et toute décision de conservation restent inconnus.

