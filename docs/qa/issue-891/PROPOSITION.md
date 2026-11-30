# Issue #891 — Revue visuelle actualisée et proposition

> Ce dossier est une preuve de revue ponctuelle, pas un référentiel graphique supplémentaire. La source normative est [`docs/DESIGN_REFERENCE.md`](../../DESIGN_REFERENCE.md).

## Base et méthode

- Branche isolée `codex/ux-ui-design-system`, basée sur `main` au commit `22e2e0eb8ef3ea3d1d80221d03f6cb909735fd02`.
- Captures réalisées le 30 novembre 2026 avec Chromium et les routes de preuve locales existantes. Résolutions principales : 1440×1000, 1280×720 et 390×844 ; les scénarios existants couvrent aussi 320 px, 600 px, 720 px, 768 px et 1024 px.
- Fixtures locales uniquement ; les appels API sont interceptés et les accès HTTPS sortants bloqués dans les captures. Aucune session, base ou donnée de production n’a été utilisée. Le QR illustré dans les captures est une image synthétique de test ; seule la présentation de la modale est évaluée.
- Pour les captures initiales, l’indicateur de développement Next.js a été masqué et aucun code applicatif n’avait encore été modifié. Les captures KPI avant/après documentent ensuite la correction autorisée.
- L’espace libre était de 9,00 Go avant `npm ci` du seul workspace web, 8,27 Go après installation et 7,95 Go avant le serveur local. Le lockfile et les manifests n’ont pas changé.
- Les six suites E2E visuelles ciblées ont terminé avec **20 tests réussis**. Aucun lint/build complet n’a été lancé : cette phase n’a modifié que la documentation et les captures.

## Planche graphique de référence

Cette planche reprend les décisions du document canonique ; elle n’ajoute pas de nouvelle palette ni de nouvelle règle.

| Rôle | Couleur ou forme de référence |
| --- | --- |
| Action principale | Aubergine `#611F69` |
| Fond de page | `#FEFBFF` |
| Texte principal | `#1D1C1D` |
| Typographie SaaS | Inter |
| Bouton | Rayon `4px` |
| Champ | Rayon `12px` |
| Carte de section | Rayon `16px` |
| Carte compacte | Rayon `8px` |
| Modale | Rayon `32px` |

### Accueil

Le titre et l’action principale se repèrent vite. Les valeurs des quatre KPI sont alignées. Les libellés courts en capitales restent lisibles ; aucun changement recommandé.

![Accueil, bureau, 1440×1000](captures/accueil-bureau-1440x1000.png)

![Accueil, mobile, 390×844](captures/accueil-mobile-390x844.png)

### Campagnes

La capture actuelle montre les en-têtes corrigés et l’accès QR direct. La version mobile garde les informations essentielles et expose les statuts « Active » et « En pause » sans débordement. La correction récemment livrée dans #892 est conservée et exclue de toute modification.

![Campagnes, bureau, 1280×720](captures/campagnes-bureau-1280x720.png)

![Campagnes, mobile, 390×844](captures/campagnes-mobile-390x844.png)

### Résultats

Les contrastes, les titres et la hiérarchie des graphiques sont lisibles. Le point à corriger est limité aux libellés des six KPI et à l’alignement de leurs valeurs ; il est détaillé plus bas.

![Résultats, bureau, 1280×720](captures/resultats-bureau-1280x720.png)

![Résultats, mobile, 390×844](captures/resultats-mobile-390x844.png)

### Wizard

L’étape courante reste identifiable sur bureau et téléphone. Les réglages avancés sont rendus ouverts dans l’étape Apparence ; sur mobile, le contenu reste accessible par défilement. La barre d’actions bureau occupe deux rangées sans couper les libellés. La compacité mobile est satisfaisante.

![Wizard, Apparence, bureau, 1280×720](captures/wizard-apparence-bureau-1280x720.png)

![Wizard, Apparence, mobile, 390×844](captures/wizard-apparence-mobile-390x844.png)

![Wizard, réglages avancés, bureau, 1280×720](captures/wizard-reglages-avances-bureau-1280x720.png)

![Wizard, réglages avancés, mobile, 390×844](captures/wizard-reglages-avances-mobile-390x844.png)

### Mon compte

Les champs, onglets et cartes restent lisibles à 390 px. Les abréviations de certains onglets sont visibles mais restent compréhensibles dans la fixture ; aucune modification de terminologie n’est proposée.

![Mon compte, bureau, 1280×720](captures/compte-bureau-1280x720.png)

![Mon compte, mobile, 390×844](captures/compte-mobile-390x844.png)

### Modales et panneau d’édition

Les modales QR et aperçu reprennent les arrondis attendus. La modale QR tient dans le viewport mobile. Le panneau d’édition du lot est un panneau latéral existant et conserve ses champs et actions.

![QR code, bureau, 1280×720 — QR synthétique de fixture](captures/modal-qr-bureau-1280x720.png)

![QR code, mobile, 390×844 — QR synthétique de fixture](captures/modal-qr-mobile-390x844.png)

![Aperçu du jeu, bureau, 1280×720](captures/modal-apercu-bureau-1280x720.png)

![Édition d’un lot, bureau, 1280×720](captures/modal-edition-lot-bureau-1280x720.png)

## Inventaire des incohérences observées

| Zone | Observation actuelle | Conclusion |
| --- | --- | --- |
| Accueil | Hiérarchie du titre, action, KPI et graphique nette ; les quatre libellés courts en capitales tiennent sur une ligne. | Conserver. |
| Campagnes | En-têtes lisibles depuis la livraison #892 ; statuts distingués par couleurs sémantiques ; cartes mobiles compactes et QR accessible directement. | Conserver. Ne pas reproduire ni annuler #892. |
| Résultats | Plusieurs libellés KPI longs sont en capitales et passent sur deux lignes. Les valeurs ne partent pas toutes de la même ligne, surtout en grille desktop à six colonnes. | Défaut visuel réel ; correction locale proposée ci-dessous. |
| Wizard | Barre d’actions en deux rangées sur bureau, sans chevauchement ; barre mobile réduite et lisible. Les réglages avancés sont ouverts par défaut. | Conserver la densité et les comportements. |
| Mon compte | Champs et boutons ont des hauteurs cohérentes ; les onglets restent contenus à 390 px. | Conserver. |
| Modales | Modale QR et aperçu arrondis à 32 px ; le QR synthétique permet de juger le cadre, pas son contenu. | Conserver. |

Les champs observés sont proches de 44 px et les boutons utilisent les tailles existantes. Les espacements de section et les titres restent cohérents sur les captures. Les statuts Active, En pause et Abonnement actif sont immédiatement distinguables. Les captures de Campagnes comprennent des titres et chiffres de stress test ; notamment `12345678` est une valeur de fixture et n’est pas un défaut de production.

La route de preuve Résultats rend les composants de contenu avec des données synthétiques mais sans `MerchantShell`. Elle permet d’examiner les KPI et graphiques, pas de conclure sur l’en-tête de navigation de la page authentifiée.

## Proposition mise en œuvre — KPI de Résultats

| Point | Constat et décision |
| --- | --- |
| Défaut observé avant correction | Les libellés en capitales avec espacement marqué se cassaient sur plusieurs lignes. Les valeurs ne partageaient pas la même ligne de base, y compris dans une rangée desktop de six cartes. Les icônes d’aide apparaissaient à des hauteurs différentes. |
| Interfaces concernées | Les six KPI de Résultats uniquement. Les essais couvrent 320, 390, 768, 1024, 1280 et 1440 px. À partir de 1024 px, la fixture sans MerchantShell réserve la largeur réelle de la navigation latérale (248 px) et les 48 px de marges intérieures de main. |
| Correction appliquée | Casse de phrase et espacement de caractères naturel, icônes d’aide calées en haut à droite du libellé, valeurs ancrées en bas de leur rangée grâce à la disposition flexible locale des cartes. La hauteur reste naturelle : aucun minimum de deux lignes n’est imposé aux libellés courts et aucune hauteur fixe n’est ajoutée. Le minimum de carte compact existant de 104 px est conservé. |
| Composants et styles | Classes appliquées uniquement aux MetricCard créées par ResultsKpis dans data-results-view.tsx. MetricCard, .okado-label, les styles globaux, les tokens et ses autres usages n’ont pas été modifiés. |
| Bénéfice attendu et obtenu | Les six valeurs sont alignées au sein de chaque rangée ; les libellés sont lisibles sans capitales forcées ; les icônes partagent un placement cohérent. La taille des valeurs et les six indicateurs, leur ordre, leurs calculs et leurs explications sont préservés. |
| Risque | Une rangée prend la hauteur naturelle de son libellé le plus long. La mesure est restée entre 104 et 124 px sur téléphone et entre 114 et 132 px avec navigation simulée sur ordinateur. Aucun impact fonctionnel observé. |

### Comparaison visuelle des KPI

Les captures avant et après sont des vrais composants ResultsKpis servis par /dev/results-proof?scenario=activity, avec les fixtures locales et sans requêtes de production. Pour les largeurs desktop, la colonne de navigation de 248 px et les 48 px de padding du contenu sont déduits du viewport ; la capture est cadrée sur la section KPI.

| Viewport | Largeur de contenu testée | Avant | Après |
| --- | ---: | --- | --- |
| 320 px | 288 px | [Avant](captures/kpi-avant/resultats-kpi-avant-320.png) | [Après](captures/kpi-apres/resultats-kpi-apres-320.png) |
| 390 px | 358 px | [Avant](captures/kpi-avant/resultats-kpi-avant-390.png) | [Après](captures/kpi-apres/resultats-kpi-apres-390.png) |
| 768 px | 720 px | [Avant](captures/kpi-avant/resultats-kpi-avant-768.png) | [Après](captures/kpi-apres/resultats-kpi-apres-768.png) |
| 1024 px | 728 px | [Avant](captures/kpi-avant/resultats-kpi-avant-1024.png) | [Après](captures/kpi-apres/resultats-kpi-apres-1024.png) |
| 1280 px | 984 px | [Avant](captures/kpi-avant/resultats-kpi-avant-1280.png) | [Après](captures/kpi-apres/resultats-kpi-apres-1280.png) |
| 1440 px | 1144 px | [Avant](captures/kpi-avant/resultats-kpi-avant-1440.png) | [Après](captures/kpi-apres/resultats-kpi-apres-1440.png) |

### Mesures après correction

| Viewport | Hauteurs des six cartes | Résultat |
| --- | --- | --- |
| 320 px | 104, 104, 106, 106, 124, 124 px | Aucun débordement ; valeurs alignées par rangée |
| 390 px | 104, 104, 106, 106, 106, 106 px | Aucun débordement ; valeurs alignées par rangée |
| 768 px | 104, 104, 104, 114, 114, 114 px | Aucun débordement ; valeurs alignées par rangée |
| 1024 px (contenu 728 px) | 104, 104, 104, 114, 114, 114 px | Largeur disponible avec navigation réservée ; rangées alignées |
| 1280 px (contenu 984 px) | 132 px chacune | Largeur disponible avec navigation réservée ; six valeurs alignées |
| 1440 px (contenu 1144 px) | 114 px chacune | Largeur disponible avec navigation réservée ; six valeurs alignées |
## Éléments volontairement écartés

- Toute modification globale de la palette, de la police ou des tokens de rayon.
- Toute retouche des en-têtes, colonnes ou actions de Campagnes livrés dans #892.
- Toute retouche de l’Accueil, du Wizard mobile, de Mon compte ou des modales lorsqu’ils sont satisfaisants.
- La navigation latérale, la terminologie générale et le consentement, traités séparément.
- La reconstruction ou la normalisation de composants partagés, y compris un changement global de `.okado-label` ou `MetricCard`.
- Les jeux publics, aperçus, règles métier, performances, routes, API, données, dépendances, migrations et infrastructure.

## Risques et signal distinct

L’erreur d’hydratation reproduite sur l’Accueil avec la fixture /dev/dashboard-activation-proof?scenario=regular est documentée dans l’[issue dédiée #894](https://github.com/Znybnl/growth/issues/894) : le details natif de ConsumptionRateInfo se retrouve sous le paragraphe de MetricCard. Campagnes et Résultats ont aussi des wrappers span à vérifier dans cette issue, mais aucun échec attribué à cette infobulle n’a été reproduit pendant la vérification des KPI. Aucun de ces usages n’a été modifié ; ce correctif attend une validation de périmètre distincte.

Le serveur de développement a aussi émis un avertissement LCP sur une image de template du Wizard. La capture locale n’est pas une mesure de performance ; aucune conclusion de performance ni modification de chargement n’est proposée ici.

## Vérifications de la correction locale

- La suite results-visual-fixture.spec.ts couvre les six largeurs ci-dessus, les valeurs des six indicateurs, les libellés, l’alignement de chaque rangée, le placement des icônes et l’absence de débordement.
- La même suite conserve les vérifications de recherche, filtres, graphiques, contacts et ouverture des infobulles au clavier et sur écran tactile.
- E2E : npm run test:e2e -w @okado/web-app -- --project=chromium e2e/results-visual-fixture.spec.ts — 7 tests réussis, dont les 6 largeurs et les vérifications existantes des filtres, graphiques, contacts et infobulles clavier/tactile.
- Lint : npm run lint -w @okado/web-app — réussi, avec 4 avertissements préexistants dans sign-up-form.tsx, account-location-panel.tsx et location-manager.tsx.
- TypeScript : npx tsc --noEmit -p apps/web-app/tsconfig.json — réussi. Vérification source : npm run verify:source — réussie. Build : npm run build -w @okado/web-app — réussi.
## Ajustements de compacité complémentaires — PR #895

À la demande du propriétaire, la proposition de compacité a été affinée sur les six KPI de Résultats uniquement.

- Le libellé visible « Coût estimé par participation » devient « Coût estimé / participation ». Les cinq autres libellés ne changent pas.
- Les explications complètes des trois infobulles restent inchangées.
- Le minimum de carte passe de 104 à 88 px ; il n’y a pas de hauteur fixe et le contenu peut grandir naturellement.
- Le padding desktop passe de 16 à 12 px. L’écart minimal entre libellé et valeur passe de 12 à 8 px.
- Un interligne local de 15 px pour les libellés (taille de police inchangée à 12 px) permet de garder les cartes de deux lignes sous 100 px.
- Les valeurs restent à 32 px et alignées par rangée. Couleurs, arrondis, icônes, calculs, ordre et comportement des KPI sont inchangés.

La capture « avant » représente l’état de la PR #895 avant cette itération ; « après » représente les nouveaux ajustements. À partir de 1024 px, les captures et mesures réservent 248 px à la navigation latérale et 48 px au padding de contenu.

| Viewport | Contenu | Hauteurs avant | Hauteurs après | Avant | Après |
| --- | ---: | --- | --- | --- | --- |
| 320 px | 288 px | 104, 104, 106, 106, 124, 124 px | 88, 88, 96, 96, 96, 96 px | [Capture](captures/kpi-avant-ajustements/avant-compaction-320.png) | [Capture](captures/kpi-apres-ajustements/apres-compaction-320.png) |
| 390 px | 358 px | 104, 104, 106, 106, 106, 106 px | 88, 88, 96, 96, 96, 96 px | [Capture](captures/kpi-avant-ajustements/avant-compaction-390.png) | [Capture](captures/kpi-apres-ajustements/apres-compaction-390.png) |
| 768 px | 720 px | 104, 104, 104, 114, 114, 114 px | 88 px chacune | [Capture](captures/kpi-avant-ajustements/avant-compaction-768.png) | [Capture](captures/kpi-apres-ajustements/apres-compaction-768.png) |
| 1024 px | 728 px | 104, 104, 104, 114, 114, 114 px | 88 px chacune | [Capture](captures/kpi-avant-ajustements/avant-compaction-1024.png) | [Capture](captures/kpi-apres-ajustements/apres-compaction-1024.png) |
| 1280 px | 984 px | 132 px chacune | 96 px chacune | [Capture](captures/kpi-avant-ajustements/avant-compaction-1280.png) | [Capture](captures/kpi-apres-ajustements/apres-compaction-1280.png) |
| 1440 px | 1144 px | 114 px chacune | 96 px chacune | [Capture](captures/kpi-avant-ajustements/avant-compaction-1440.png) | [Capture](captures/kpi-apres-ajustements/apres-compaction-1440.png) |

La suite E2E ciblée mesure les six hauteurs, les tailles de valeurs, l’alignement par rangée, les six libellés, les trois icônes et l’absence de débordement horizontal aux six largeurs.
