# Diagnostic ponctuel Google Wallet — candidat

Ce candidat est limité à une vérification serveur unique. Il ne modifie aucun parcours, ne crée aucune route ni planification et n'appelle aucun fournisseur dans le build ou le Quality Gate habituel. Le test ajouté au Quality Gate utilise exclusivement des services simulés.

## Contrôles

`apps/web-app/scripts/google-wallet-diagnostic-once.mjs` refuse toute exécution sans argument `--execution-ponctuelle`, hors environnement Vercel Production ou lorsqu'un des quatre flags Fidélité/Google Wallet/synchronisation vaut `true`. Il ne journalise que les résultats `OK` ou `ECHEC` ; il ne charge ni fichier `.env` ni identifiant depuis un paramètre de commande.

Le contrôle PostgreSQL utilise l'URL de production du login dédié, refuse les paramètres SSL susceptibles d'écraser la configuration du client, impose `rejectUnauthorized: true`, vérifie l'état TLS, utilise une transaction `READ ONLY`, prend le rôle validateur et vérifie les quatre permissions sans invoquer les fonctions métier. Il termine par `ROLLBACK`. Google utilise le compte de service et l'émetteur de l'environnement, demande un jeton et effectue une seule requête `GET` bornée sur les classes. Aucune carte, aucun programme et aucun e-mail ne sont créés.

## Mode de lancement à confirmer avant accord de production

La voie envisagée est un build ponctuel Vercel du projet existant, avec variables Production et domaine personnalisé non affecté : un build préparé via `vercel deploy --prod --skip-domain`. Une commande de build limitée à ce déploiement exécuterait le script une fois, puis le build habituel. Les tests réseau ne doivent être ajoutés ni à la commande de build permanente ni à la CI.

Le dossier racine effectif du projet et le mécanisme de surcharge de commande propres à ce déploiement doivent être confirmés avant l'exécution. Depuis la racine du dépôt, la partie diagnostic correspond à :

```text
node apps/web-app/scripts/google-wallet-diagnostic-once.mjs --execution-ponctuelle
```

Depuis `apps/web-app`, le chemin correspondant est `node scripts/google-wallet-diagnostic-once.mjs --execution-ponctuelle`. Le projet et les secrets Production, les flags désactivés et l'absence d'affectation de `app.okado.app` doivent être contrôlés avant et après. Le CLI Vercel n'est pas installé localement et le connecteur disponible ne documente pas d'option équivalente à `--skip-domain` ; ne pas lancer un déploiement de production ordinaire en remplacement.

`--skip-domain` préserve les domaines personnalisés, mais Vercel précise qu'un domaine de production généré peut suivre le dernier déploiement ; vérifier aussi les alias générés et la protection du déploiement. Un build Vercel n'est pas la même chose qu'une fonction de production : un résultat positif démontre les secrets et la connectivité **du build**, pas nécessairement celle de la fonction déployée. Une vérification au runtime restera requise avant GO.

## Retrait

Ne pas promouvoir le déploiement temporaire. Après lecture des deux résultats, supprimer le déploiement temporaire si le propriétaire l'autorise, retirer les deux scripts et leur test synthétique de la branche, puis vérifier que le domaine et les flags sont inchangés. Aucun secret ou détail fournisseur ne doit être publié dans les captures, journaux de diagnostic, Issues ou PR.

## Tests locaux

`node --test apps/web-app/scripts/google-wallet-diagnostic-once.test.mjs` utilise des dépendances simulées, sans réseau. Il vérifie la transaction, les permissions, les garde-fous sur les flags et la cible, la vérification TLS, l'absence de fuite d'erreurs et le refus d'un émetteur inattendu.
