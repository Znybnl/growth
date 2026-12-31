# Pilotage · Lectures et assemblage des comptes (#1149)

Le répertoire partagé prépare les établissements et l’utilisateur propriétaire de chaque compte par identifiant. Le Pilotage utilise les métriques opérationnelles existantes, complétées par les décomptes de jeux et de jeux actifs calculés en base. Les totaux restent globaux pendant une recherche. Les dernières connexions sont résolues après le filtre, pour les utilisateurs affichés.

La correspondance de connexion provient de la métadonnée Auth gérée côté serveur. Un utilisateur absent ou plusieurs correspondances donnent « Indisponible ». Une unique correspondance sans date donne « Jamais connecté ». Le client ne reçoit ni les données Auth brutes ni les identifiants Auth.

## Comparaison locale

Le même chemin applicatif est exécuté avant et après sur des fixtures, avec chargement et sérialisation des réponses SQL et Auth. Les médianes excluent le réseau, le traitement SQL et le rendu.

| Comptes fictifs | Recherche | Lectures | Lignes reçues | Temps applicatif médian |
|---:|---|---:|---:|---:|
| 100 | Vue complète | 10 → 7 | 2 150 → 1 300 | 3,41 → 1,94 ms |
| 500 | Vue complète | 26 → 13 | 10 750 → 6 500 | 28,82 → 9,32 ms |
| 2 000 | Vue complète | 102 → 52 | 43 000 → 26 000 | 326,07 → 39,50 ms |
| 5 000 | Vue complète | 253 → 130 | 107 500 → 65 000 | 1 858,11 → 147,05 ms |
| 5 000 | Un résultat | 253 → 111 | 107 500 → 55 001 | 1 854,35 → 75,64 ms |

La recherche à un résultat ramène la lecture Auth de 63 pages et 12 500 lignes à une lecture et une ligne. Les résultats structurés et les compteurs concordent entre les deux implémentations sur toutes les fixtures.

Sur PostgreSQL 16, les métriques et jeux à la taille actuelle d’Okado (74 établissements, 159 jeux, 1 227 contacts fictifs) passent de 2 à 1 requête, de 233 à 74 lignes et de 4,57 à 3,82 ms cumulées. Avec 2 000 établissements, 8 000 jeux et 50 000 contacts fictifs, le total passe de 20 à 4 requêtes et de 10 000 à 2 000 lignes, tandis que le temps SQL cumulé passe de 468,18 à 522,49 ms. L’agrégat est encore recalculé par page. L’élimination de ce coût à plus grande échelle mérite une mesure séparée.

## Migration et retour arrière

`20261231140000_pilotage_reads_1149.sql` ajoute deux fonctions privées, sans réécriture de données ni index Auth. Elle requiert l’agrégat opérationnel existant et les champs `raw_app_meta_data` et `last_sign_in_at` de `auth.users`. Le SQL Auth fixe le chemin de recherche et réserve l’exécution au rôle de service.

Après autorisation, suivre le [runbook](../MIGRATION_RELEASE_RUNBOOK.md), livrer le SQL avant le code web et vérifier le cache PostgREST et les droits des deux fonctions. Faire ensuite une recherche par établissement et une par e-mail dans Pilotage, vérifier un résultat vide avec les compteurs préservés, et contrôler les trois états de dernière connexion. Pour revenir en arrière, rétablir d’abord le code précédent, puis utiliser le SQL de `supabase/rollback/`.
