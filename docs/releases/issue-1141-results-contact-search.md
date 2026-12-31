# Résultats · Recherche de contacts (#1141)

Le tableau des résultats, les contacts récents et le repérage du jeu utilisent le même filtre partiel sur le prénom, l’e-mail et le code de retrait. La saisie normalise les accents latins, les apostrophes et les tirets typographiques. La ponctuation et les caractères spéciaux sont recherchés littéralement. Le repérage reste limité à l’établissement de session et le tri du plus récent au plus ancien départage les dates identiques par identifiant.

## Migration et retour arrière

La migration `20261231131000_results_contact_search_1141.sql` ajoute le filtre calculé privé. Le candidat de livraison conserve les index existants et diffère le GIN.

1. Après autorisation, suivre le [runbook](../MIGRATION_RELEASE_RUNBOOK.md). Exécuter `supabase/checks/20261231131000_results_contact_search_pre.sql` avec `psql -X -v ON_ERROR_STOP=1` et la connexion de la cible validée. Il vérifie les colonnes, la relation et l’encodage UTF-8.
2. Appliquer la migration, puis exécuter `supabase/checks/20261231131000_results_contact_search_post.sql`. Il vérifie les droits, la signature et la normalisation sur un exemple fictif. Le GIN ne fait pas partie des critères de livraison.
3. Vérifier la visibilité du filtre calculé dans le cache PostgREST et tester une recherche avec et sans accents, une apostrophe, la deuxième page et le cloisonnement. En cas de retour arrière, rétablir d’abord le code précédent, puis utiliser le SQL de `supabase/rollback/`.

## Arbitrage sur l’index

Au 31 décembre 2026 à 00 h 18 UTC, les comptages agrégés d’Okado indiquent 1 227 contacts, 159 jeux, 74 établissements et 43 contacts créés au cours des sept jours précédents. Le plus grand établissement totalise 537 contacts. Aucun enregistrement de contact n’a été extrait. Le banc PostgreSQL 16 emploie des données synthétiques et concentre dans un jeu jusqu’à 537 contacts pour le scénario à la taille actuelle.

Médianes locales en millisecondes, pour les mêmes pages et totaux, sans GIN puis avec GIN.

| Contacts sur la plateforme | Un code exact | Terme sélectif (~1 %) | Terme commun (~50 %) | Une lettre (~100 %) |
| ---: | ---: | ---: | ---: | ---: |
| 1 227 | 3,00 → 0,54 | 2,78 → 0,43 | 3,10 → 2,85 | 2,83 → 2,99 |
| 12 000 | 30,92 → 2,63 | 23,12 → 1,47 | 25,48 → 40,24 | 32,39 → 36,91 |
| 100 000 | 320,41 → 2,56 | 254,57 → 295,57 | 319,22 → 324,81 | 233,35 → 315,11 |

Au volume actuel, le repérage du jeu reste autour de 3 ms et son plan n’utilise pas le GIN dans les scénarios mesurés. À 12 000 et 100 000 contacts, le repérage par code exact passe respectivement de 28,62 à 2,51 ms et de 337,22 à 3,19 ms. Les requêtes larges et courtes dépendent du nombre de résultats et du plan choisi par PostgreSQL. [Opérateurs et sélectivité de pg_trgm](https://www.postgresql.org/docs/16/pgtrgm.html)

Le banc précédent d’écritures sur 100 000 contacts a mesuré 44,6 → 152,2 ms pour 5 000 insertions et 65,5 → 193,2 ms pour 5 000 changements de statut avec le GIN sur les trois champs. Différer l’index préserve ces écritures pendant les participations. Réévaluer avec la taille des plus gros jeux et les durées des recherches sélectives mesurées lorsque le parc grandit. Le candidat concurrent déjà testé est conservé dans le commit `2b865494a` de la PR ; une activation fera l’objet d’une migration séparée.

## Reproduction

`npm run test:results-contact-search -w @okado/web-app` vérifie la normalisation, le périmètre, la pagination et les contrôles de livraison sur des données fictives, sans dépendance à `pg_trgm`.
