# Résultats · Recherche de contacts (#1141)

Le tableau des résultats, les contacts récents et le repérage du jeu utilisent le même filtre partiel sur le prénom, l'e-mail et le code de retrait. La saisie normalise les accents latins, les apostrophes et les tirets typographiques. La ponctuation et les caractères spéciaux sont recherchés littéralement. Le repérage du jeu se fait dans l'établissement de session et le tri du plus récent au plus ancien départage les dates identiques par identifiant.

## Migration et retour arrière

`20261231131000_results_contact_search_1141.sql` ajoute un champ calculé privé et un index trigramme sur `leads`. Vérifier PostgreSQL en UTF-8, les colonnes `first_name`, `email` et `redemption_code`, la relation `leads_campaign_id_fkey` et la disponibilité de `pg_trgm` sur la cible. La création de l'index prend un verrou qui peut retarder les écritures sur `leads` pendant la construction. Planifier l'exécution selon la taille de la table et le [runbook](../MIGRATION_RELEASE_RUNBOOK.md), après autorisation.

Appliquer le SQL avant le code web, vérifier le cache de schéma PostgREST et lancer `npm run check:supabase`. En recette, vérifier une recherche avec et sans accents, une apostrophe typographique, une deuxième page et l'absence de résultats d'un autre établissement. Pour revenir en arrière, rétablir d'abord le code précédent, puis utiliser le SQL de `supabase/rollback/`. L'extension partagée reste en place.

## Mesures reproductibles

Avec `OKADO_BENCHMARK=both`, lancer `npm run test:results-contact-search -w @okado/web-app`. La comparaison utilise 24 004 contacts fictifs, 120 jeux et deux établissements dans PGlite. La médiane de sept passages à chaud mesure les lectures locales. Le repérage de jeu passe de deux lectures à une. Le tableau conserve son total et ses lignes pour une recherche large. La normalisation ajoute un coût à cette recherche large.

Sur un passage complet, le repérage du jeu pour « Ambre » passe de 18,3 à 1,6 ms. La deuxième page du tableau pour « contact » passe de 1,4 à 2,3 ms, à résultats identiques.
