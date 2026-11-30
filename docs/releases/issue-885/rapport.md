# Issue 885 — Configuration des lots

Date de vérification : 30 novembre 2026. Issue : [#885](https://github.com/Znybnl/growth/issues/885).

## Analyse et choix

L’étape possédait déjà la liste compacte, l’édition en ligne des probabilités, la création/modification/duplication/suppression, la bibliothèque Suggestions / Mes lots / Compositions, la répartition, les règles et les validations de sauvegarde. Ces acquis des issues [#609](https://github.com/Znybnl/growth/issues/609) et [#806](https://github.com/Znybnl/growth/issues/806) ont été conservés. Les compositions restent dans la bibliothèque ; elles ne sont plus proposées sous forme de grand bloc avant le premier choix.

Le défaut confirmé concernait l’état vide : il affichait simultanément une synthèse « 100 % de chances de perdre », un bloc de départ à trois cartes, un accès répété aux anciens lots et une alerte de dotation avant toute demande de publication. Le catalogue de suggestions était aussi chargé dès l’ouverture du Wizard, même si le marchand ne consultait pas la bibliothèque.

Le benchmark ciblé confirme des motifs simples applicables ici : garder les choix avancés derrière les outils appropriés (Canva), proposer une configuration par étapes quand elle devient pertinente (Typeform) et conserver des actions distinctes pour créer et gérer une offre (Shopify). Ces interfaces ont servi de références UX, pas de règles métier à importer : [Canva — calques](https://www.canva.com/en_gb/help/finding-and-arranging-layers/), [Typeform — workflows](https://help.typeform.com/hc/en-us/articles/33526973403924-Create-Workflows-for-your-form), [Shopify — codes de réduction](https://help.shopify.com/en/manual/discounts/discount-methods/discount-codes).

## Présentation retenue

Texte définitif de l’état vide :

> **Que souhaitez-vous faire gagner ?**
>
> Découvrez des idées de cadeaux adaptées à votre activité ou créez vos propres lots.

Actions : **Trouver des idées de lots** (principale, violette) et **Créer un lot** (secondaire). Sur petit écran, elles s’empilent et gardent une hauteur tactile de 44 px. Les actions restent regroupées dans une ligne compacte dès qu’un lot existe.

La répartition et la part « PERDU » apparaissent uniquement quand des lots sont configurés. L’alerte de dotation vide s’affiche après une tentative explicite de publication ; Continuer ne la déclenche pas et l’enregistrement d’un brouillon vide conserve son comportement. Le catalogue n’est demandé qu’à l’ouverture de la bibliothèque ; la réponse en cache évite un nouveau chargement à chaque ouverture. Les trois onglets, les compositions, le réessai sur erreur et la création manuelle restent accessibles.

## Comparaison visuelle

Les captures avant sont dans [`screenshots/before`](screenshots/before/) et les captures après dans [`screenshots/after`](screenshots/after/). Elles utilisent des fixtures synthétiques.

| État | Avant | Après |
|---|---|---|
| Vide — bureau | [1280×720](screenshots/before/empty-desktop-1280x720.png) | [1280×720](screenshots/after/empty-desktop-1280x720.png) |
| Vide — mobile | [390×844](screenshots/before/empty-mobile-390x844.png) | [390×844](screenshots/after/empty-mobile-390x844.png) |
| Composition de plusieurs lots | [1280×720](screenshots/before/composition-desktop-1280x720.png) | [1280×720, libellés et conditions longs](screenshots/after/composition-long-labels-1280x720.png) |
| Bibliothèque | [Suggestions, 1280×720](screenshots/before/library-desktop-1280x720.png) | [Suggestions](screenshots/after/library-suggestions-1280x720.png), [Mes lots](screenshots/after/library-my-prizes-1280x720.png), [Compositions](screenshots/after/library-compositions-1280x720.png) |
| Édition | [1280×720](screenshots/before/editor-desktop-1280x720.png) | [Création](screenshots/after/editor-create-1280x720.png), [modification](screenshots/after/editor-edit-1280x720.png) |

Captures complémentaires après : [règles](screenshots/after/rules-1280x720.png), [répartition à 100 %](screenshots/after/distribution-100-1280x720.png), [jeu 100 % gagnant](screenshots/after/guaranteed-win-1280x720.png), [dépassement de 100 %](screenshots/after/over-100-editor-1280x600.png), [remplacement d’une composition](screenshots/after/composition-confirmation-1280x600.png), [erreur de bibliothèque](screenshots/after/library-error-1280x600.png), [état vide de bibliothèque](screenshots/after/library-empty-1280x600.png) et [paysage 740×390](screenshots/after/empty-landscape-740x390.png).

Sur la capture bureau, l’ancien bloc vide occupe environ 384 px et comprend les trois grandes cartes, le bouton répété et la part perdante ; le nouveau panneau vide mesure 108 px dans le DOM, soit environ 72 % de moins pour ce bloc. À 390 px, le nouveau panneau mesure 220 px. La zone défilante principale après changement mesure 1 137 px à 1280×720 et 1 459 px à 390×844 ; les mesures initiales consignées étaient 1 115 px et 1 839 px. L’ensemble n’est donc pas plus court sur bureau (écart de 22 px, environ 2 %), tandis qu’il baisse de 380 px sur mobile (environ 21 %). Le gain visuel porte surtout sur l’entrée dans la composition ; les règles existantes occupent toujours le reste de l’étape.

La matrice Playwright a vérifié l’absence de débordement et la présence des actions aux formats 320×568, 360×800, 390×844, 414×844, 740×390, 768×900, 1024×768, 1280×600, 1280×720 et 1440×900.

## Évaluation UX/UI subjective

Notes sur 10 selon les pondérations demandées. Elles évaluent l’interface observée, pas une hausse mesurée des publications.

| Critère | Poids | Avant | Après | Motif |
|---|---:|---:|---:|---|
| Simplicité de configuration | 20 % | 5 | 8 | L’état vide propose maintenant deux choix directs. |
| Compréhension des probabilités | 20 % | 7 | 8 | Plus de synthèse « 100 % perdu » avant la configuration ; un seul total gagnant ensuite. |
| Ergonomie de la bibliothèque | 15 % | 8 | 8 | Les trois onglets et leurs états existants sont conservés. |
| Lisibilité de la composition | 15 % | 8 | 8 | La liste et ses contrôles étaient déjà compacts ; ils ne sont pas reconstruits. |
| Densité et expérience mobile | 15 % | 5 | 8 | La carte verticale à choix multiples est remplacée par une carte compacte et deux boutons. |
| Gestion des erreurs | 5 % | 7 | 8 | L’erreur de dotation est différée jusqu’à la tentative de publication. |
| Qualité esthétique et professionnalisme | 5 % | 7 | 8 | Hiérarchie plus courte, même palette et mêmes composants d’action. |
| Accessibilité | 5 % | 7 | 7 | Libellés et commandes restent utilisables ; aucun audit général n’a été ajouté. |

Score pondéré estimé : **6,6/10 avant → 8,0/10 après**.

## Performance, règles et périmètre

Le test observe zéro requête `/api/prize-suggestions` avant l’ouverture de la bibliothèque, une requête à la première ouverture et toujours une seule après fermeture/réouverture dans le même contexte. Le scope du hook comprend l’identifiant de l’établissement, le secteur, le sous-secteur et la révision de réessai. Si le contexte change, le résultat précédent ne satisfait plus ce scope : il n’est pas exposé pendant le nouveau chargement et l’effet annule la requête précédente. Le chargement, le message d’erreur et le bouton Réessayer sont aussi vérifiés. L’éditeur classique appelle le wrapper `usePrizeSuggestions` avec son comportement activé par défaut ; les scénarios existants confirment l’isolation sectorielle dans cet éditeur. Les lots de l’établissement continuent de passer par les routes de bibliothèque existantes, dont le test admin vérifie le ciblage de l’établissement demandé. Ces vérifications utilisent des fixtures locales, pas des données réelles ni une mesure de latence de production.

Aucune route API, dépendance, migration SQL, requête Supabase, intégration, donnée de catalogue ou événement analytics n’a été ajoutée. Les probabilités, stocks, coûts, conditions, règles de participation, moteur de tirage, brouillons et validations de publication n’ont pas été modifiés. Les scénarios concernés ont été exercés avec des payloads synthétiques.

Conséquence d’un push vérifiée dans Vercel : le projet `growth` est relié au dépôt GitHub `Znybnl/growth`. Les déploiements de production récents proviennent de `main` ; des branches `codex/*` du même dépôt ont déjà produit des déploiements Preview. Pousser `codex/issue-885-prizes-ux` créera donc une Preview automatique, sans déploiement de production tant que `main` n’est pas poussée/promue. `apps/web-app/vercel.json` ne contient que les tâches cron et aucune configuration n’a été changée.

Choix faits sans nouvelle instruction : traiter #806 dans la portée plus générale de #885 au lieu d’ouvrir une issue redondante ; déclencher le chargement du catalogue à l’ouverture de la bibliothèque ; ne pas refaire les zones déjà optimisées par #609. Aucun fichier suivi n’a été modifié dans le worktree initial, qui contenait des changements sans lien avec cette issue. Une première installation `npm ci` y a seulement mis à jour le `node_modules` ignoré ; l’installation et les contrôles finaux ont ensuite été faits dans le worktree dédié.

Dépendance avec le chantier #886 : la branche distincte `codex/issue-886-wizard-ux` modifie aussi `campaign-wizard.tsx`, mais uniquement les textes des étapes « Jeu » et « Promesse » ainsi que leurs assertions E2E. #885 modifie l’étape des lots et le hook partagé. Les zones sont disjointes et il n’y a pas de dépendance fonctionnelle ; le contenu non intégré de #886 n’a pas été repris dans cette branche. Si #886 s’intègre pendant cette revue, rebaser la branche restante sur `main` et relancer la CI pour vérifier leur coexistence.

## Vérifications

- E2E ciblés après rebase sur `main` : 50/50 réussis sur l’état vide, les 10 formats, la réouverture de la bibliothèque et son cache, les compositions, les trois onglets, les règles, le mode 100 % gagnant, le dépassement, les erreurs et le réessai. Le test final avec captures création/modification a aussi été rejoué : 1/1 réussi.
- E2E de non-régression du Wizard : 63/63 réussis, couvrant bibliothèque, focus/clavier, composition, réutilisation, règles, sauvegarde et responsive.
- Tests unitaires : compositions 33/33, budget 6/6, filtres de suggestions 4/4, réutilisation 8/8.
- `npm run lint:web` : réussi, 0 erreur ; 4 avertissements préexistants dans `sign-up-form.tsx`, `account-location-panel.tsx` et `location-manager.tsx`, aucun dans les fichiers modifiés.
- `npm run verify:source` : réussi (7 fichiers obligatoires, scan UTF-8).
- `npm run build:web` : réussi ; compilation et vérification TypeScript terminées.
- `git diff --check` : aucune erreur d’espacement.

Limite : conformément à #870, les scénarios navigateur utilisent la route de preuve locale, des fixtures et des API interceptées. Ils ne constituent pas une recette de bout en bout contre Supabase ou un jeu réel.

Risque résiduel : au premier accès, la bibliothèque affiche brièvement son état de chargement pendant la requête différée. Le chemin de chargement et la reprise sur erreur sont couverts par les tests.

## Fichiers modifiés

- `apps/web-app/src/components/merchant/campaign-wizard.tsx`
- `apps/web-app/src/lib/use-prize-suggestions.ts`
- `apps/web-app/e2e/wizard-prize-budget.spec.ts`
- `apps/web-app/e2e/sector-prize-compositions.spec.ts`
- `docs/releases/issue-885/rapport.md` et les captures dans `docs/releases/issue-885/screenshots/`

Commit local de l’implémentation : `93fe4f4` (`feat: simplify empty prize setup for issue 885`, rebasé sur `main`).

Le propriétaire autorise le push de `codex/issue-885-prizes-ux` et l’ouverture de la PR liée à #885. Aucun merge, promotion ou déploiement en production n’est autorisé sans accord explicite. #806 reste ouverte jusqu’à l’intégration effective de son périmètre.
