# Résultats · E-mails à traiter (#1142)

Le parcours conserve le total des contacts éligibles, le filtre de recherche et les indicateurs du jeu. La sélection des gains réclamés et en cours de validité se fait en base. Un seul incident éligible suffit par contact, même si le support a marqué l'incident comme traité. La livraison reste lue pour les seuls contacts de la page.

## Migration et retour arrière

`20261231130000_results_email_attention_1142.sql` ajoute une fonction en lecture seule accessible au seul rôle serveur. Elle vérifie la propriété du jeu et s'appuie sur les tables et index existants de `leads` et `reward_email_deliveries`. Elle ne modifie aucune donnée.

Après autorisation, appliquer la migration avant le code web selon le [runbook](../MIGRATION_RELEASE_RUNBOOK.md). Contrôler le cache de schéma PostgREST et le résultat de `npm run check:supabase`, puis ouvrir le filtre, faire une recherche et parcourir deux pages sur un jeu de recette. Pour revenir en arrière, rétablir d'abord le code précédent, puis utiliser le SQL de `supabase/rollback/` si le retrait de la fonction est souhaité.

Exécuter les scripts en lecture seule de `supabase/checks/` avec `psql -X -v ON_ERROR_STOP=1` et la connexion vers la cible approuvée. Le fichier `20261231130000_results_email_attention_pre.sql` vérifie les colonnes, l’index attendu et l’absence de la fonction. Le fichier `20261231130000_results_email_attention_post.sql` vérifie le contrat SQL, les droits et un appel sans jeu. Les scripts ne lisent ni n’affichent de données de contacts.

## Mesures reproductibles

Avec `OKADO_BENCHMARK=both`, lancer `node --experimental-strip-types --test apps/web-app/src/lib/results-email-attention.test.mjs` depuis la racine. Le scénario utilise PostgreSQL embarqué (PGlite), 12 003 contacts et 18 003 livraisons fictifs. L'ancienne lecture reproduit les pages de 500 lignes, les totaux et les listes d'identifiants. Le temps local inclut les lectures SQL et le filtrage JavaScript. L'enrichissement des contacts visibles est identique dans les deux cas et exclu de la mesure.

La sélection de la deuxième page avec une recherche sur le prénom retourne les mêmes 50 contacts et un total de 2 157. Elle passe de 41 à 1 requête, de 20 050 à 50 lignes renvoyées à l'application, et supprime la plus longue liste d'identifiants (104 007 caractères avant encodage).
