# Issue #882 — Lisibilité et ergonomie de la liste des campagnes

**Issue :** [#882 — Optimiser la lisibilité et l’ergonomie de la liste des campagnes](https://github.com/Znybnl/growth/issues/882)

**Branche locale :** `codex/issue-882-campaign-list`

**Commit d’implémentation et preuves :** `c518c54` (`Improve campaign list readability (#882)`)

**État de publication :** local uniquement, aucun push, PR, merge ou déploiement.

## Analyse de l’existant

La page avait déjà la recherche par titre et sous-titre, les filtres de statut, leurs compteurs, la pagination, les cartes mobiles, l’accès QR direct, le bouton Modifier et le menu contextuel. Les chantiers #748 (charge de la liste), #760 (mobile), #870 (audit responsive/accessibilité) et #873 (QR direct) sont conservés ; leurs fonctionnalités n’ont pas été réécrites.

Le problème visible était concentré sur l’identité des campagnes : à 1280 px, la première colonne ne mesurait que 192 px et le titre disposait généralement de 115 à 130 px après le badge. Les titres desktop étaient réduits à une ligne avec ellipse. Une colonne Jeu séparée répétait sur mobile un type déjà utile pour identifier la campagne. Les indicateurs numériques étaient aussi moins directement alignés avec leurs en-têtes.

La page réelle reste un Server Component et conserve le même chargement de données, la même pagination et les mêmes calculs. La fixture existante `/dev/campaign-list-proof`, inaccessible hors développement, a été enrichie de titres accentués/longs et d’un scénario vide pour rendre les cas vérifiables.

## Enseignements du benchmark

| Produit | Pratique observée utile | Application retenue |
|---|---|---|
| [Shopify Admin](https://help.shopify.com/en/manual/products/searching-filtering) | Recherche et filtres aident à retrouver une ressource dans une liste de gestion. | Conserver la recherche, les filtres et leurs paramètres existants ; ne pas ajouter un second système. |
| [Linear](https://linear.app/docs/display-options) | La densité et la hiérarchie de liste facilitent le balayage rapide. | Donner la priorité visuelle au nom et garder les métriques compactes. Pas de colonnes configurables. |
| [Stripe Dashboard](https://docs.stripe.com/dashboard/search) | La recherche permet d’atteindre directement des ressources nommées. | Préserver le filtre local titre/sous-titre et ses combinaisons. |
| [Typeform](https://help.typeform.com/hc/en-us/articles/360029612971-Workspaces) | Les listes organisent clairement les formulaires dans leur contexte de travail. | Garder une identité de campagne identifiable avec son type à proximité. |
| [Brevo](https://help.brevo.com/hc/en-us/articles/4411394977810-Send-to-new-contacts-resend-resume-duplicate-and-archive-email-campaigns) | Les opérations restent liées à chaque campagne dans son contexte. | Préserver le menu existant, le bouton Modifier et le QR direct. |

## Solution intégrée

- **Ordinateur :** la grille devient `Campagne | Participations | Gagnants | Lots utilisés | Taux de consommation | Actions`. L’identité reçoit l’espace disponible ; les quatre indicateurs et les actions gardent des largeurs dédiées. En-têtes et valeurs numériques sont alignés à droite.
- **Identité :** le badge Active/En pause reste textuel et utilise le composant/couleur existant. Il est placé dans la ligne du titre sans créer de nouveaux états. Le titre peut occuper deux lignes et ne dépend pas d’un survol pour être lu ; même un mot sans espace se replie sans débordement.
- **Type et sous-titre :** le type de jeu passe sous le titre, à côté du sous-titre secondaire. Le sous-titre complet reste dans le DOM, dans la recherche et dans l’attribut `title`; son rendu desktop est limité à une ligne, comme auparavant. Sur mobile, il reste masqué conformément à la direction de #760. Cette décision conserve la densité et l’information exploitable, mais le sous-titre long n’est pas entièrement affiché en permanence.
- **Mobile :** la carte montre titre, statut, type, participations, gagnants et les actions QR/Modifier/menu. La métrique Jeu séparée est supprimée, car le type est désormais dans l’identité ; les indicateurs Lots utilisés et Taux de consommation restent masqués comme avant.
- **Fonctions inchangées :** recherche et filtres, compteurs, pagination, statuts, calculs (`calculateCampaignConsumptionMetrics`), aides du taux, routes d’édition, menu, permissions et chargement différé du QR.

Aucune dépendance, route API, requête Supabase, migration, donnée enregistrée, règle métier ou événement analytics n’a été ajouté ou modifié.

## Mesures avant / après

Mesures sur une fixture locale de même volume (40 campagnes ; 10 lignes par page). Les titres synthétiques ont été enrichis après pour exercer les cas longs et accentués.

| Mesure | Avant | Après | Résultat |
|---|---:|---:|---|
| Largeur de la cellule d’identité (1280 px) | 192 px | 368 px | +92 % |
| Largeur utile du titre | 115–130 px | 291–306 px | environ +135 à +153 % |
| Titres longs | une ligne, ellipse | deux lignes complètes | pas de scroll horizontal ni de clipping mesuré |
| Ligne courte desktop | 67 px | 70 px | +3 px |
| Ligne à titre long desktop | 67 px | 87 px | +20 px ; environ 4 lignes complètes et le début de la suivante à 720 px, contre environ 5 avant |
| Carte mobile courte | 200 px | 170 px | −30 px |
| Carte mobile longue | 218 px | 188 px | −30 px |
| HTML de la fixture locale | 139 440 octets | 140 613 octets | +1 173 octets (+0,84 %) |

L’augmentation du HTML mesuré vient du texte plus long des scénarios synthétiques. Ce nombre ne mesure ni le RSC de la page marchande réelle ni son temps réseau/rendu. Le changement de présentation n’introduit aucun chargement de données ; les tests QR vérifient le parcours et l’ouverture à la demande.

Les tests de débordement ont couvert **320×640, 360×800, 390×844, 414×844, 768×900, 1024×900, 1100×900, 1200×900, 1280×600, 1280×720 et 1440×900**. Aucun débordement horizontal n’a été observé.

## Captures avant/après

Captures stockées dans ce dossier :

- Desktop : [avant](before/campaigns-desktop-1280x720.png) · [après](after/campaigns-desktop-1280x720.png)
- Mobile : [avant](before/campaigns-mobile-390x844.png) · [après](after/campaigns-mobile-390x844.png)
- Titres et recherche : [avant](before/campaigns-title-filter-1280x720.png) · [après](after/campaigns-title-filter-1280x720.png)
- État sans résultat : [avant](before/campaigns-no-results-1280x720.png) · [après](after/campaigns-no-results-1280x720.png)
- État sans campagne (fixture vide) : [après](after/campaigns-empty-1280x720.png). Le rendu partagé `EmptyState` n’a pas été modifié.
- Menu : [avant](before/campaign-menu-open-1280x720.png) · [après](after/campaign-menu-open-1280x720.png)
- QR : [avant desktop](before/qr-dialog-direct-1280x720.png) · [après desktop](after/qr-dialog-direct-1280x720.png) · [avant mobile](before/qr-dialog-direct-390.png) · [après mobile](after/qr-dialog-direct-390.png)

La capture avant de l’état « aucune campagne » n’a pas été produite séparément ; son composant et son style ne changent pas. Le scénario vide a été exercé après le changement.

## Évaluation UX/UI comparative

Notes subjectives sur 10, selon les pondérations demandées. La revue porte sur les captures et le comportement testé ; la note accessibilité ne remplace pas un audit complet.

| Critère | Poids | Avant | Après | Justification après |
|---|---:|---:|---:|---|
| Lisibilité des campagnes | 25 % | 4 | 9 | Titres longs complets, largeur utile plus que doublée. |
| Hiérarchie des informations | 15 % | 5 | 8 | Titre, statut et détails secondaires distingués. |
| Simplicité des actions | 15 % | 8 | 8 | Actions conservées dans leur organisation connue. |
| Densité / espace | 15 % | 8 | 7 | Cartes mobiles plus basses ; rangées desktop légèrement plus hautes. |
| Expérience mobile | 15 % | 7 | 9 | Type regroupé avec le nom, plus de métrique « Jeu » répétée, cartes −30 px. |
| Qualité esthétique | 10 % | 7 | 8 | Colonnes équilibrées, chiffres alignés, hiérarchie plus nette. |
| Accessibilité | 5 % | 6 | 7 | Texte complet du titre dans le DOM, statut textuel, rôles/en-têtes maintenus. |
| **Total pondéré** | **100 %** | **6,2/10** | **8,2/10** | |

## Vérifications

- `npm run test:e2e --workspace @okado/web-app -- e2e/campaign-list-issue-882.spec.ts` — **1 réussi** : titres accentués/longs et sans espaces, filtres titre/statut/sous-titre, état sans résultat, fixture vide, vues responsive.
- `… e2e/campaign-list-qr-shortcut.spec.ts` — **1 réussi** : QR direct/menu, actions et vues responsive.
- `… e2e/campaign-list-mobile-pagination.spec.ts` — **2 réussis** : filtres, recherche et pagination mobiles.
- `npm run test:metrics --workspace @okado/web-app` — **21 réussis**.
- `npm run test:page-performance --workspace @okado/web-app` — **17 réussis**, dont les gardes et périmètres déjà couverts par #748.
- `npx tsc --noEmit -p apps/web-app/tsconfig.json` — réussi.
- `npm run lint:web` — **0 erreur**, 4 avertissements `window.location.assign()` dans `sign-up-form.tsx`, `account-location-panel.tsx` et `location-manager.tsx`, hors fichiers modifiés.
- `npm run verify:source` — réussi (7 fichiers obligatoires, contrôle UTF-8).
- `npm run build --workspace @okado/web-app` — réussi avec Next.js 16.4.6.
- `git diff --check` — réussi.

Les tests navigateur emploient uniquement des données synthétiques et bloquent les requêtes HTTPS sortantes. Aucun compte réel, jeu réel ou événement analytics n’a été utilisé. L’E2E authentifié et une mesure sur réseau/données marchands réels n’ont pas été exécutés, car l’isolation de cet environnement n’est pas confirmée. Le log navigateur montre aussi un avertissement d’hydratation préexistant sur l’attribut `caret-color` du champ de recherche dans `MerchantShell`, sans échec du test.

## Modifications volontairement écartées et risques résiduels

- Pas de nouveau filtre, recherche, KPI, tri, vue sauvegardée, pagination, menu ni refonte du tableau de bord.
- Pas de nouvelle logique de statut, de permissions, de sélection multisite ou de données marchandes.
- Le sous-titre long reste visuellement sur une ligne au desktop et masqué en mobile, conformément au comportement et à la décision mobile existants. Il reste dans le DOM et la recherche ; le titre principal, lui, est rendu sans troncature.
- La densité desktop baisse légèrement pour les noms longs. La validation visuelle propriétaire reste souhaitable sur les campagnes habituelles de l’équipe.
- Les tests synthétiques ne certifient pas une session authentifiée multisite ni la performance réelle d’un compte marchand. Le code de récupération des données et les gardes d’accès sont toutefois hors diff.

## Fichiers et décisions

Code :

- `apps/web-app/src/components/merchant/campaign-list-table.tsx`
- `apps/web-app/src/components/merchant/campaign-list.module.css`
- `apps/web-app/src/app/dev/campaign-list-proof/page.tsx` (fixture de preuve uniquement)
- `apps/web-app/e2e/campaign-list-issue-882.spec.ts`

Preuves : captures avant/après sous `docs/qa/issue-882/`.

Décisions prises pour réaliser la demande : placer le type sous le titre, garder le sous-titre comme métadonnée secondaire, répartir l’espace récupéré sur l’identité et les KPI, et garder l’aperçu du sous-titre compact. Aucun choix métier ou de conformité n’a été introduit.

Les indicateurs, leurs sources/calculs, les données, les règles métier, le menu et ses actions, le QR, les permissions et le chargement existant sont préservés dans le périmètre vérifié. L’issue reste ouverte pour validation propriétaire ; les changements sont locaux sur la branche dédiée.
