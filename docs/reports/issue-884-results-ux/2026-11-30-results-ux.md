# Issue #884 — Refonte UX de la page Résultats

Date : 30 novembre 2026 · [Issue #884](https://github.com/Znybnl/growth/issues/884) · [Issue complémentaire #764](https://github.com/Znybnl/growth/issues/764)

## Analyse

La page répétait le nom de campagne dans le titre et dans le sélecteur. Les six indicateurs existaient, mais des libellés courts comme « Opt-ins » et « Conversion » n’expliquaient pas leur portée. Les graphiques réservaient 240 px aux barres, affichaient un fond pour chaque jour nul et forçaient une hauteur minimale de 10 % pour les petites valeurs. L’échelle d’engagement ne prenait pas les contacts et les consentements en compte. Les actions marketing étaient nommées « Action 1 », « Action 2 ». La recherche était en haut de page, éloignée du tableau qu’elle filtre et sans libellé visible.

L’issue #764 demandait déjà de rapprocher la recherche des contacts. La recherche reste collée à la section et au tableau des contacts ; l’issue pourra être clôturée après intégration de son périmètre. Les décisions antérieures #496 et #498 fixent le sens des participations et des retraits ; #749 sépare déjà le chargement des KPI et des contacts ; #760 et #870 traitent le mobile et l’accessibilité ; #871 interdit d’assimiler les participations à des clients acquis ; #882 confirme les libellés « Active » et « En pause ».

## Benchmark et solution

Les références consultées confirment des usages récurrents : cartes de synthèse qui exposent des indicateurs nommés, séparation entre synthèse et réponses détaillées, et contexte explicite des rapports. Références officielles : [Shopify — Overview dashboard](https://help.shopify.com/en/manual/reports-and-analytics/shopify-reports/overview-dashboard/using-the-overview-dashboard), [Typeform — Response summary](https://help.typeform.com/hc/en-us/articles/360029577071-Your-Response-summary), [Square — In-app summaries and reports](https://squareup.com/help/us/en/article/5381-in-app-summaries-and-reports), [Brevo — statistiques des campagnes](https://help.brevo.com/hc/en-us/articles/208828089-Understand-and-export-the-statistics-of-your-email-campaigns) et [Mailchimp — reports](https://mailchimp.com/help/getting-started-reports/). Le changement reprend ces principes de lisibilité sans introduire de filtre, de métrique ou de calcul supplémentaire.

Ordre retenu après le dernier ajustement : titre « Résultats » et sélecteur de campagne ; lien discret vers « Contacts et gains » ; six KPI cumulés ; graphiques des participations et des retraits ; activité et engagement ; clics sur les actions marketing ; lots et stock disponible ; contacts et gains avec recherche, export et pagination ; derniers événements. Sur ordinateur, les graphiques restent en deux colonnes, ainsi que l’activité et les actions marketing lorsque la largeur le permet. La recherche est dans l’en-tête de la section des contacts, juste au-dessus du tableau. Le lien du haut est une ancre HTML simple.

| Élément | Libellé définitif / précision |
|---|---|
| KPI | Scans · Participations · Taux de conversion · Consentements marketing · Lots retirés · Coût estimé par participation |
| Aides KPI | Infobulles accessibles au clavier et au toucher pour la définition des participations, la formule de conversion et le coût estimé par participation. |
| Portée | Participations : parties commencées, anonymes incluses. Conversion : participations / scans. Retraits : retraits effectifs. |
| Recherche | « Rechercher par e-mail ou code de retrait » ; placeholder « E-mail ou code de retrait » ; bouton « Effacer ». |
| Graphiques | « Participations par jour » et « Lots retirés par jour » ; période « 7 jours · UTC ». |
| Vide, aucune activité cumulée | Message limité à la période du graphique, puis indication que les valeurs apparaîtront lorsqu’elles seront enregistrées. |
| Vide, activité cumulée historique | « Aucune participation enregistrée sur ces 7 jours » ; le total cumulé reste explicite. Les retraits suivent la même règle. |
| Actions marketing | « Clics sur les actions marketing » ; nom du réseau ou libellé configuré ; clics historiques sans attribution conservés séparément. |
| Campagne inactive | « En pause », conformément à la décision #882. |

Les barres sont proportionnelles, les zéros n’ont plus de hauteur graphique, les contacts et consentements sont inclus dans l’échelle d’engagement. La date des graphiques reste en UTC. Le coût par participation conserve exactement la formule existante.

## Captures et encombrement

Les captures « avant » reconstituent, avec les mêmes fixtures fictives, la hiérarchie présente sur `origin/main` avant cette branche. Elles comparent les premiers écrans à dimensions identiques ; elles ne proviennent pas d’une session marchand authentifiée. Les captures détaillées « après » montrent le tableau, les statuts, l’intervention e-mail, les actions de stock, le lot illimité, les actions marketing et la chronologie.

| Mobile, 390 × 844 | Ordinateur, 1280 × 720 |
|---|---|
| ![Avant, mobile](captures/before-mobile-390x844.png) | ![Avant, ordinateur](captures/before-desktop-1280x720.png) |
| ![Après, mobile](captures/after-mobile-390x844.png) | ![Après, ordinateur](captures/after-desktop-1280x720.png) |

Captures complémentaires : [page après, mobile complète](captures/after-details-mobile.png) · [page après, ordinateur complet](captures/after-details-desktop.png) · [sans activité](captures/no-activity-mobile.png) · graphiques historiques [avant](captures/historical-empty-before.png) / [après](captures/historical-empty-after.png) · [recherche sans résultat](captures/search-no-results-mobile.png) · [e-mail à traiter](captures/email-attention-mobile.png).

Captures après les derniers ajustements :

| Mobile, 390 × 844 | Ordinateur, 1280 × 720 |
|---|---|
| ![Page Résultats réorganisée, mobile](captures/final-mobile-390x844.png) | ![Page Résultats réorganisée, ordinateur](captures/final-desktop-1280x720.png) |

La [capture mobile complète avec 50 contacts affichés](captures/final-50-contacts-mobile-complete.png) montre que les graphiques, l’engagement, les actions marketing et les stocks précèdent le tableau long. La [capture de l’erreur de chargement des contacts](captures/final-contact-loading-error-mobile.png) garde les KPI et graphiques disponibles.

Les hauteurs des KPI ont été mesurées sur les captures comparables et dans Playwright. Avant le compactage, les cartes faisaient environ 172–174 px sur mobile et 172–173 px sur ordinateur ; la hauteur déclarée minimale était de 132 px et les descriptions l’augmentaient. Après, Playwright mesure 104, 104, 116, 116, 116 et 116 px à 390 px, puis 124 px pour chacune des six cartes à 1280 px. La grille mobile garde deux colonnes. Les caractères ne sont pas réduits ; les explications répétitives sont supprimées et les trois précisions nécessaires sont derrière l’aide existante, ouvrable au toucher et au clavier.

La zone de tracé passe de 240 px à 160 px sur mobile et 176 px à partir du breakpoint `sm` (respectivement −80 px et −64 px). Un graphique vide remplace les colonnes artificielles par un texte contextualisé. Sur la capture mobile, l’ancien titre de campagne prend trois lignes ; le nouveau titre stable tient sur une ligne. Aucun chiffre de hauteur totale de page n’est avancé : les captures comparables sont synthétiques, avec des jeux de données différents pour les vues complètes.

## Évaluation UX/UI comparative

Notes heuristiques sur 10, selon les pondérations de la demande. Ce ne sont pas des mesures de satisfaction utilisateur.

| Critère | Poids | Avant | Après | Motif |
|---|---:|---:|---:|---|
| Compréhension des performances | 20 % | 5 | 8 | Portée cumulative et relation conversion/participations explicitées. |
| Lisibilité des indicateurs et graphiques | 20 % | 6 | 8 | Libellés étendus, dates UTC, échelle proportionnelle, états nuls. |
| Valorisation des bénéfices commerciaux réels | 15 % | 5 | 6,5 | Contacts et retraits mieux reliés ; aucun résultat de fidélisation inventé. |
| Hiérarchie des informations | 15 % | 5 | 8 | Les analyses précèdent la longue liste ; un lien direct et sa recherche restent disponibles. |
| Simplicité des actions opérationnelles | 10 % | 6 | 7,5 | Recherche identifiable, export explicité, stock et statuts regroupés. |
| Expérience mobile | 10 % | 5,5 | 8 | Deux colonnes KPI maintenues, recherche sans débordement, titres longs renvoyés à la ligne. |
| Qualité esthétique et professionnalisme | 5 % | 6,5 | 8 | Hiérarchie plus régulière, cartes plus compactes, palette existante réutilisée. |
| Accessibilité | 5 % | 6 | 7,5 | Libellé de champ, lien d’ancre, aides au clavier/toucher et intitulé accessible des graphiques. |
| **Score pondéré** | **100 %** | **5,5 / 10** | **7,7 / 10** | Calcul pondéré des notes ci-dessus. |

La progression est une appréciation de conception, pas une hausse mesurée de fidélisation, de revenus ou d’abonnements.

## Données, performances et limites

Les lectures serveur sont inchangées : `getResultsCampaignLibrary`, la recherche de campagne conditionnelle `findMerchantLeadCampaign`, `getCampaignResultsKpis`, puis `getCampaignResults` dans la frontière de chargement existante. Le dépôt, les règles de métriques, les migrations, les routes API, les RPC, le tracking et les dépendances ne changent pas. La page conserve `requireAuthenticatedSession`. Le formulaire conserve `q`, `code`, le contexte campagne et filtre e-mail ; une recherche repart page 1 et « Effacer » retire les deux clés de recherche sans perdre les autres filtres. L’export reste limité à la campagne et à son endpoint existant.

Les timings authentifiés du sélecteur, des KPI, des graphiques, des contacts, du changement de campagne et de la recherche n’ont pas pu être mesurés : aucun compte `OKADO_E2E_EMAIL` / `OKADO_E2E_PASSWORD` n’est configuré dans cet environnement. Le test Playwright authentifié est donc sauté ; aucune donnée marchande n’a été lue pour cette revue. À la place, les composants réels ont été rendus sur fixtures synthétiques locales, dont une page de 50 contacts avec chargement retardé, et l’audit source confirme l’absence de nouvelle lecture, dépendance ou frontière bloquante. Les tests `page-performance` passent, mais ne remplacent pas une mesure RUM ou une comparaison authentifiée. Aucune opération de retrait, de stock, d’e-mail ou d’export réel n’a été exécutée.

Limites restantes : le jeu de captures est synthétique ; l’accessibilité a été contrôlée par revue du DOM et des états, sans audit automatisé axe ; la recherche réelle, les permissions multisite et les actions opérationnelles restent couvertes par les tests existants et la revue source, sans session de recette. Aucun changement de calcul, de bénéfice métier, de période, de périmètre de donnée ou de permission n’a été introduit.

## Vérifications

| Contrôle | Résultat |
|---|---|
| Lint complet `npm run lint --workspace=@okado/web-app` | Réussi, 0 erreur ; 4 avertissements préexistants `no-location-assign-relative-destination` dans l’authentification et la gestion de compte. |
| TypeScript `npx tsc --noEmit -p apps/web-app/tsconfig.json` | Réussi. |
| Build `npm run build --workspace=@okado/web-app` | Réussi avec Next.js 16.4.6. |
| Tests de présentation et recherche | 7 réussis, dont le maintien des clics historiques par identifiant stable et leur regroupement après suppression d’une action. |
| `test:metrics` | 21 réussis. |
| `test:participations` | 11 réussis. |
| `test:page-performance` | 17 réussis. |
| Playwright sur fixtures locales | 6 réussis : 320×640, 360×800, 390×844, 414×844, 768×1024, 1024×900, 1280×600, 1280×720 et 1440×900 ; vides, historique, recherche, e-mails, ancre, 50 contacts et pagination. |
| Playwright authentifié `results-loading.spec.ts` | 1 sauté, faute de compte de recette configuré. |
| `git diff --check` | Réussi. |

## Fichiers modifiés

- `apps/web-app/src/app/(merchant)/data/page.tsx` — orchestration serveur conservée, composants de présentation extraits.
- `apps/web-app/src/components/merchant/data-results-view.tsx` — nouvelle hiérarchie et rendus des résultats.
- `apps/web-app/src/components/ui/workspace.tsx` — action d’aide compacte intégrée à une carte KPI.
- `apps/web-app/src/components/merchant/consumption-rate-info.tsx` — aide existante adaptée aux explications KPI, clavier et toucher.
- `apps/web-app/src/components/merchant/data-campaign-selector.tsx` — retours à la ligne et libellé « En pause ».
- `apps/web-app/src/components/merchant/data-search-form.tsx` et `apps/web-app/src/lib/results-search.ts` — recherche accessible et paramètres conservés.
- `apps/web-app/src/lib/data-results-presentation.ts` — échelles et attribution des actions, sans lecture de données.
- `apps/web-app/src/lib/data-results-presentation.test.mjs` et `apps/web-app/src/lib/results-search.test.mjs` — tests unitaires.
- `apps/web-app/src/app/dev/results-proof/page.tsx` — fixtures locales, désactivées hors développement, avec 51 contacts paginés, latence synthétique et erreur simulée.
- `apps/web-app/src/lib/data-results-presentation.test.mjs` — attribution historique des actions modifiées ou supprimées.
- `apps/web-app/e2e/results-visual-fixture.spec.ts` et `apps/web-app/e2e/results-loading.spec.ts` — revue responsive et assertions actualisées.
- `docs/reports/issue-884-results-ux/` — ce rapport et ses captures.

## Décisions prises dans le périmètre

- Réutiliser les composants visuels du workspace et conserver la charte Okado.
- Présenter explicitement le total cumulé, la période UTC et les cas « aucune activité récente » versus « campagne sans activité cumulée ».
- Utiliser les noms d’action déjà disponibles et garder les clics historiques inconnus visibles.
- Produire des captures à partir de fixtures locales, faute d’accès de recette, sans connexion à PostHog ou Supabase.

## Confirmation de non-régression

Dans le périmètre vérifié, les six indicateurs, leurs calculs, les données, les périodes UTC, les contacts, les consentements, les paramètres d’URL, les exports, les actions opérationnelles, les permissions et les frontières de chargement sont préservés. Les lectures, routes, migrations, dépendances, tracking et intégrations externes ne changent pas. Les clics marketing restent associés à l’identifiant stable des actions ; une action supprimée reste comptée dans le groupe historique non attribué. Seule la présentation et son ordre changent.

Le code d’édition de campagne conserve les identifiants existants lorsqu’une action est modifiée ; les tests de présentation couvrent l’action modifiée et l’action supprimée. Les nouveaux scénarios de chargement restent dans la fixture de développement, sans lecture ni écriture réelle.
