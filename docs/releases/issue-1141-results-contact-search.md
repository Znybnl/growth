# Résultats · Recherche de contacts (#1141)

Le tableau des résultats, les contacts récents et le repérage du jeu utilisent le même filtre partiel sur le prénom, l'e-mail et le code de retrait. La saisie normalise les accents latins, les apostrophes et les tirets typographiques. La ponctuation et les caractères spéciaux sont recherchés littéralement. Le repérage du jeu se fait dans l'établissement de session et le tri du plus récent au plus ancien départage les dates identiques par identifiant.

## Migration et retour arrière

`20261231131000_results_contact_search_1141.sql` crée le filtre. `20261231131100_results_contact_search_index_1141.sql` construit l’index GIN avec `CREATE INDEX CONCURRENTLY` dans une migration à une commande, hors transaction. `20261231131200_results_contact_search_statistics_1141.sql` actualise les statistiques après la construction.

1. Après autorisation, suivre le [runbook](../MIGRATION_RELEASE_RUNBOOK.md). Exécuter `supabase/checks/20261231131000_results_contact_search_pre.sql` avec `psql -X -v ON_ERROR_STOP=1` et la connexion vers la cible approuvée. Le script vérifie les colonnes, la relation et les prérequis d’encodage et d’extension, sans lire les contacts.
2. Appliquer les trois migrations dans l’ordre avec un exécuteur qui prend en charge les migrations hors transaction. La CLI Supabase documente cette prise en charge. L’intégration GitHub Supabase enveloppe les migrations dans une transaction et ne convient pas à cette étape. [Workflow de migration Supabase](https://supabase.com/docs/guides/local-development/cli-workflows)
3. Exécuter `supabase/checks/20261231131000_results_contact_search_post.sql`. Il vérifie l’index GIN prêt et valide, les droits des fonctions et un contact construit en mémoire. Contrôler ensuite le cache PostgREST avec `npm run check:supabase`, puis livrer le code. En recette, vérifier les accents, une apostrophe, la deuxième page et le cloisonnement des établissements.

La construction concurrente peut attendre des transactions longues ou laisser un index invalide en cas d’échec. Dans ce cas, vérifier l’historique de migration et l’état de l’index avant toute reprise. Le retrait d’un index invalide par `DROP INDEX CONCURRENTLY` s’effectue hors transaction et après autorisation. [Création concurrente et récupération PostgreSQL](https://www.postgresql.org/docs/16/sql-createindex.html)

Pour revenir en arrière, rétablir d'abord le code précédent. Retirer l’index en mode concurrent si la disponibilité des écritures est requise, puis utiliser le SQL de `supabase/rollback/` pour retirer les fonctions. L'extension partagée reste en place.

## Mesures reproductibles

Avec `OKADO_BENCHMARK=both`, lancer `npm run test:results-contact-search -w @okado/web-app`. La comparaison utilise 24 004 contacts fictifs, 120 jeux et deux établissements dans PGlite. La médiane de sept passages à chaud mesure les lectures locales. Le repérage de jeu passe de deux lectures à une. Le tableau conserve son total et ses lignes pour une recherche large. La normalisation ajoute un coût à cette recherche large.

Sur un passage complet, le repérage du jeu pour « Ambre » passe de 18,3 à 1,6 ms. La deuxième page du tableau pour « contact » passe de 1,4 à 2,3 ms, à résultats identiques.

## Coût d’écriture sur PostgreSQL 16

Sur 100 000 contacts fictifs, la construction concurrente a duré 1,61 s en médiane et l’index a occupé 5,07 Mio. Lors du test de verrouillage avec une transaction déjà ouverte, la création standard a fait expirer une seconde écriture à 500 ms. La création concurrente a laissé passer la même écriture en 7,5 ms.

Chaque opération ci-dessous porte sur 5 000 lignes. Les chiffres sont des médianes de cinq passages, avec des index de référence sur le statut, le jeu et le code.

| Écriture | Sans GIN | GIN sur la ligne entière | GIN sur les trois champs |
|---|---:|---:|---:|
| Insertion | 44,6 ms | 129,9 ms | 152,2 ms |
| Changement de prénom | 76,9 ms | 210,4 ms | 226,6 ms |
| Changement de statut déjà indexé | 65,5 ms | 187,6 ms | 193,2 ms |
| Changement de confirmation d’action | 22,3 ms | 243,2 ms | 21,3 ms |

L’index retenu dépend des trois champs recherchés. Le plan PostgreSQL l’utilise pour une recherche sélective. Il préserve les mises à jour simples de champs sans index, comme la confirmation d’action. Les insertions et les changements de statut gardent un coût supplémentaire. Ces temps de lot ne sont pas des latences de production.
