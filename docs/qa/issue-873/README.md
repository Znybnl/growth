# Issue #873 — accès direct au QR code des campagnes

## Résultat

Un bouton secondaire « QR code » est disponible dans la zone d’actions de chaque ligne/carte, avant « Modifier » et le menu contextuel. Il ouvre le même dialogue de QR de diffusion que l’action du menu. Le menu et ses actions restent présents.

Le bouton reprend l’identifiant et le titre de la campagne sélectionnée. Il est disponible dans les mêmes états que l’action du menu et transmet au dialogue les mêmes informations de statut. La boîte de dialogue reste chargée à la demande ; aucune lecture de QR n’est lancée au rendu de la liste.

La zone desktop a été ajustée pour tenir les trois actions en gardant les colonnes de nom, jeu et indicateurs lisibles. La structure des cartes mobile est conservée. Le rendu passe aux cartes avant que la table ne manque de largeur.

## Captures avant / après

Les 40 campagnes de la recette sont des fixtures fictives ; 10 sont affichées par page. Les captures du dialogue utilisent une image SVG factice interceptée par Playwright, uniquement pour vérifier le rendu. Elles ne représentent pas un vrai QR de campagne.

| Écran | Avant | Après |
|---|---|---|
| Liste desktop, 1280 × 720 | [Avant](./before-desktop-1280x720.png) | [Après](./after-desktop-1280x720.png) |
| Liste mobile, 390 px | [Avant](./before-mobile-390.png) | [Après](./after-mobile-390.png) |
| Liste mobile, 320 px | [Avant](./before-mobile-320.png) | [Après](./after-mobile-320.png) |
| Dialogue QR, desktop | [Avant](./before-desktop-qr-dialog.png) | [Après](./after-desktop-qr-dialog.png) |
| Dialogue QR, mobile | [Avant](./before-mobile-qr-dialog.png) | [Après](./after-mobile-qr-dialog.png) |
| Menu contextuel, desktop | [Avant](./before-desktop-menu-open.png) | [Après](./after-desktop-menu-open.png) |

Les captures des ouvertures mobiles du menu sont également conservées : [avant](./before-mobile-menu-open.png). Le menu desktop est montré ouvert après changement pour confirmer la conservation de l’action « QR Code ».

## Vérifications

- `npm run lint:web` : passe, 0 erreur ; 4 avertissements de navigation préexistants dans `sign-up-form.tsx`, `account-location-panel.tsx` et `location-manager.tsx`.
- `npx tsc --noEmit -p apps/web-app/tsconfig.json` : passe.
- `npm run build --workspace @okado/web-app` : build de production réussi.
- E2E ciblés — `campaign-list-qr-shortcut.spec.ts`, `campaign-table-metrics.spec.ts`, `campaign-list-mobile-pagination.spec.ts` : 6 tests réussis, 1 scénario authentifié ignoré faute de `OKADO_E2E_EMAIL` et `OKADO_E2E_PASSWORD`. Le nouvel E2E a aussi été relancé seul après l’ajout de la vérification de téléchargement : il passe.
- Le nouvel E2E utilise 40 campagnes fictives, vérifie le rendu sans débordement à 320, 390, 768, 1024, 1100, 1200, 1280 et 1440 px, et vérifie l’ordre QR code → Modifier → menu à 1280 × 720.
- Aucun appel QR n’est observé au chargement initial. Au clic, la prévisualisation lit le bon chemin pour plusieurs lignes, une recherche filtrée et la deuxième page. Le téléchargement existant renvoie le fichier `wheel-qr.svg` dans la fixture.
- Le clavier ouvre le QR avec Entrée, ferme le dialogue avec Échap et rend le focus à son bouton d’origine.

La recette authentifiée d’un compte marchand, les permissions réelles entre établissements et les changements d’établissement n’ont pas été exécutés : les identifiants de test ne sont pas présents. La recette utilise la page de preuve locale et intercepte les requêtes QR ; elle ne se connecte à aucune base réelle. Aucune mesure de latence comparable avant/après n’a été effectuée. Le chemin des données de liste n’a pas changé et la vérification de 40 fixtures confirme l’absence d’appel QR par campagne.

## Périmètre préservé

Aucune route API, dépendance, requête de liste, migration SQL, règle de permission, événement de télémétrie ou donnée métier n’a été ajoutée ou modifiée. La génération et l’URL des QR de diffusion, le téléchargement, les codes de retrait et les règles de retrait restent inchangés. Aucun statut, paramètre, indicateur, stock, probabilité ou donnée marchand n’est écrit par l’ouverture du dialogue.

## Publication

Branche locale : `codex/issue-873-campaign-qr`, créée depuis `origin/main` (`4c7d582`). Aucun push ni PR n’a été créé. La PR #872 a déclenché les previews Vercel automatiques `growth` et `okado-index` ; la consigne de l’Issue #873 demande l’autorisation propriétaire avant un push susceptible de créer de nouvelles previews. Aucun merge ni déploiement n’a eu lieu.
