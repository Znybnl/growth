# UX Writing de l’espace marchand

[Issue #896](https://github.com/Znybnl/growth/issues/896) · Base locale `6756c96` · Branche `codex/merchant-ux-writing`

## Harmonisation finale validée

- **Jeu** désigne l’animation individuelle dans les titres, actions, filtres, menus, confirmations, compteurs, tableaux et noms accessibles. La rubrique latérale garde le nom « Campagnes ».
- **Modèle** désigne le choix d’apparence dans le Wizard et l’éditeur classique. Les noms propres, les ancres et identifiants, les valeurs et les contenus enregistrés sont conservés.
- **Lots retirés** désigne les retraits confirmés dans Accueil, Campagnes et Résultats. L’Accueil et Campagnes utilisent `calculateCampaignConsumptionMetrics`, qui renvoie le total reçu dans `redeemed`. Résultats affiche `kpis.redeemed` pour le total et la date effective pour la série quotidienne. Les périmètres, filtres et périodes de chaque écran continuent de s’appliquer. Les modes de calcul, le taux de consommation et « Lots retirés par jour » sont conservés.
- **Campagnes sans jeu** affiche « Aucun jeu créé » lorsque la liste source est vide. Une liste source non vide dont aucun jeu ne reste après filtrage affiche « Aucun jeu ne correspond à vos filtres ». La distinction réutilise la liste déjà chargée et la gestion des échecs de chargement est conservée.
- **Export** conserve « Exporter les contacts ». L’aide précise que le CSV contient tous les contacts du jeu, y compris lorsque la recherche filtre le tableau.
- **Onboarding #880 / PR #881**. La tête `c199d62` utilise déjà « Votre code PIN marchand » et explique que l’équipe confirme la remise d’un cadeau. À intégrer dans ce chantier si le texte évolue encore, « Ce code permet à votre équipe de valider la remise des gains en établissement. » Conserver l’aide existante sur la personnalisation, Mon compte et le préremplissage. Cette branche ne reprend aucun changement d’onboarding.

Les cinq corrections initiales et l’audit ont été approuvés avant cette passe. Le tableau des propositions ci-dessous conserve la trace du premier arbitrage. La décision finale sur l’indicateur retient « Lots retirés », y compris sur l’Accueil et Campagnes.

### Comparatif de l’harmonisation

Captures Chromium sur données fictives, avec `4e91511` comme référence avant. Aucun des cinq écrans capturés ne dépasse la largeur de la fenêtre.

| Écran | Avant | Après |
| --- | --- | --- |
| Accueil à 1 280 px | [Avant](harmonisation/accueil-1280-avant.png) | [Après](harmonisation/accueil-1280-apres.png) |
| Campagnes à 1 280 px | [Avant](harmonisation/campagnes-1280-avant.png) | [Après](harmonisation/campagnes-1280-apres.png) |
| Campagnes filtrées à 390 px | [Avant](harmonisation/campagnes-filtres-390-avant.png) | [Après](harmonisation/campagnes-filtres-390-apres.png) |
| Résultats à 1 280 px | [Avant](harmonisation/resultats-1280-avant.png) | [Après](harmonisation/resultats-1280-apres.png) |
| Apparence du Wizard à 390 px | [Avant](harmonisation/wizard-390-avant.png) | [Après](harmonisation/wizard-390-apres.png) |

Les [observations techniques](ANOMALIES-TECHNIQUES.md) consignent séparément le débordement du Wizard sur une autre fixture et l’avertissement de style observé pendant une capture.

### Recette finale

- Lint et TypeScript réussis. Le lint signale quatre avertissements Next.js dans les mêmes fichiers hors diff. Le build web Next.js 16.4.6 réussit.
- Les suites métier de métriques, d’actions marketing et de duplication réussissent leurs 30 tests. La revue du diff confirme les routes, paramètres, événements, calculs, contrats et règles métier.
- La recette Chromium couvre notamment les filtres et la pagination, le QR code, les états vides, les actions et validations du Wizard, le rendu responsive et la compacité des KPI. Les relances ciblent les sélecteurs devenus ambigus après le changement de texte. La relance du scénario mobile « Gérer les cookies » avec les paramètres fictifs de la CI réussit.
- Les parcours nécessitant un compte E2E authentifié sont ignorés par la configuration locale. Les captures et les tests de fixtures utilisent des réponses locales et des données fictives.
- Sur les 120 scénarios de la passe élargie, 105 réussissent en comptant les relances, 9 sont ignorés et 6 échouent à l’identique sur `4e91511` et sur la branche candidate. Le scénario de capture marketing ajouté à la recette après cette passe réussit également. [Détail des six échecs préexistants](ANOMALIES-TECHNIQUES.md#échecs-playwright-reproduits-sur-la-base).

## Audit et corrections

Les constats portent sur les composants et pages de `main` après la fusion de la PR #895. L’audit repose sur les sources et les parcours de démonstration disponibles.

| Interface | Texte actuel | Problème | Proposition et bénéfice | Priorité | Risque |
| --- | --- | --- | --- | --- | --- |
| Campagnes · en-tête | Retrouvez vos jeux en cours et terminés, comparez leurs performances et accédez à leur paramétrage. | « Terminés » suggère une fin définitive, alors que la liste affiche aussi des jeux en pause. | « Comparez les performances de vos jeux et modifiez leurs réglages. » Deux possibilités concrètes, sans supposer le statut. | P2 | Faible. Mêmes actions et mêmes statuts. |
| Campagnes · compteur après recherche | 0 résultats / 1 résultats | Accord incorrect dans le contexte. | « 0 résultat », « 1 résultat », « 2 résultats ». Le compteur conserve son périmètre de recherche. | P2 | Faible. Valeurs et filtres identiques. |
| Campagnes · pagination | Voir les 1 suivantes | Pluriel avec une seule campagne restante. | « Voir la suivante ». Le pluriel et le nombre restent affichés dans les autres cas. | P2 | Faible. Même lien et même page. |
| Wizard · identité | Ce nom vous permet de retrouver votre jeu dans votre espace marchand. | L’aide peut être plus courte sur mobile. | « Pour retrouver votre jeu dans l’espace marchand. » Le champ suivant garde son indication sur le texte affiché au client. | P2 | Faible. Valeur et aide fonctionnelle préservées. |
| Wizard · action marketing | Réponse d’enregistrement invalide. Réessayez. | Décrit un détail technique et incite à répéter une écriture qui a pu aboutir. | « Impossible de confirmer l’enregistrement du lien. » L’incertitude est explicite. | P2 | Faible. Même erreur affichée, mêmes validations et même action. |

## Propositions de l’audit initial

| Interface | Texte actuel | Problème | Proposition et bénéfice | Priorité | Risque |
| --- | --- | --- | --- | --- | --- |
| Campagnes, Wizard et éditeur classique | Toutes vos campagnes, Créer une campagne, Rechercher une campagne, Ajuster votre campagne, Publier la campagne | Alternance de « campagne » et « jeu » pour la même animation. | Employer « Vos jeux », « Créer un jeu », « Rechercher un jeu », « Modifier le jeu », « Publier le jeu ». Garder « Campagnes » comme nom de rubrique et aligner les noms accessibles, filtres et références textuelles de test lors de la même passe. | P2 | Moyen. Plusieurs textes issus de chantiers récents. |
| Wizard et éditeur classique · apparence | Templates, Templates Voyage, Ce template utilise sa propre palette | Anglicisme sur des écrans qui utilisent aussi « modèle ». | Employer « Modèles », « Modèles Voyage » et « Ce modèle utilise sa propre palette » pour les aides marchandes. Conserver les noms propres des modèles. | P2 | Faible. Renommage transverse, sélecteurs textuels à mettre à jour. |
| Accueil, Campagnes et Résultats | Lots consommés, Lots utilisés, Lots retirés | Les totaux emploient trois formulations pour des retraits confirmés. La série par jour porte en plus une notion temporelle. | Première étape proposée, « Lots utilisés » sur l’Accueil. Garder le libellé validé des KPI Résultats et « Lots retirés par jour » pour la série temporelle. Le calcul commun rapporte les retraits confirmés aux lots gagnés. | P2 | Moyen. Libellés statistiques sensibles. |
| Campagnes · liste vide | Aucune campagne trouvée. Modifiez votre recherche ou créez une nouvelle campagne. | L’invite à modifier la recherche apparaît aussi sur un compte sans jeu. | Utiliser le total chargé et les filtres existants pour distinguer « Aucun jeu créé » et « Aucun jeu ne correspond à vos filtres ». | P2 | Faible. Déclinaison d’un état d’interface existant, à valider avec le vocabulaire de la rubrique. |
| Résultats · export | Exporter tous les contacts de la campagne au format CSV | Le bouton est déjà explicite. L’aide emploie encore « campagne » pour un jeu. | Conserver « Exporter les contacts » et la mention CSV. Aligner « du jeu » avec la passe terminologique. | P2 | Faible. Format et périmètre de l’export à conserver. |
| Onboarding · accompagnement | Cadrez votre dispositif avant la première campagne. Un onboarding en 3 étapes pour renseigner le profil, les liens marketing et le code de retrait. | Le titre et le jargon décrivent mal les réglages. Le code cité désigne un gain joueur dans le glossaire, alors que l’étape configure le PIN marchand. | Reprendre le libellé dans le cadre de #880 après vérification de sa dernière version. Proposition si le texte subsiste, « Préparez votre espace marchand » et « Renseignez votre profil, vos liens marketing et votre PIN marchand. » | P2 | Moyen. Vocabulaire de retrait sensible et chantier concurrent. |

Le changement généralisé de vocabulaire, les KPI et les formulations commerciales de l’essai sont écartés de cette intégration locale. La proposition sur les indicateurs porte sur leurs libellés, avec les définitions métier en référence. Les périodes, agrégations et filtres de chaque écran continuent de s’appliquer.

## Textes et parcours examinés

- **Accueil** — Les états adaptatifs reflètent la présence d’un jeu, les participations et le stock. La vérification n’utilise aucun signal de téléchargement ni hypothèse sur l’identité des joueurs.
- **Campagnes et diffusion** — QR directement accessible, actions « Modifier », statuts « Actif » et « En pause », filtres et titres longs conservés. Les outils de téléchargement et les confirmations gardent leurs conséquences et instructions.
- **Wizard, lots et bibliothèque** — Cinq étapes, distinction entre identité interne et promesse joueur, « Que souhaitez-vous faire gagner ? », « Trouver des idées de lots », « Créer un lot » et indication des chances de gain conservées. Les limites, stocks et valeurs par défaut sont hors des modifications.
- **Éditeur classique, affiche, e-mail de gain** — Relecture des champs, réglages et commandes de sauvegarde. « Télécharger le PNG » précise le format sur l’écran d’affiche. Les modèles générés et les textes des jeux personnalisés restent hors périmètre.
- **Actions marketing et Résultats** — Relecture des avertissements Google, conditions de validation et libellés de contacts. Les clics mesurent des ouvertures. Les six KPI, « Coût estimé / participation », la distinction historique/récent et les infobulles restent tels qu’intégrés dans #895.
- **Dialogues et Mon compte** — « Quitter l’éditeur ? », les confirmations de diffusion/enregistrement et les réglages de compte, de stock et de retrait gardent leurs textes validés. L’abonnement et l’essai gardent les informations sur l’échéance, le prix et les conséquences de suspension.
- **Authentification et onboarding** — Relecture de l’inscription, de la connexion, de la récupération et de l’onboarding présents sur la base. Le formulaire compact et les messages génériques de sécurité sont préservés.

Issues fermées sur GitHub le 30 novembre 2026 au moment de la vérification, #871, #873, #875, #882, #884, #885, #886, #890 et #891. Les issues #877, #878, #880 et #894 sont ouvertes. Le changement #878 figure sur `main` au commit `38ccf6f`. Les dernières révisions de #880 identifiées sur sa branche dédiée ne sont pas dans la base. La PR #895 est fusionnée, commit `6756c96`. #894 reste suivi séparément.

## Références éditoriales

- Nommer l’action et expliquer l’effet d’une erreur côté marchand. [Shopify Polaris](https://polaris-site-prod-kit.shopify.prod.shopifyapps.com/content/error-messages)
- Donner une correction concrète pour les erreurs de validation liées à un champ. [GOV.UK Design System](https://design-system.service.gov.uk/components/error-message/)
- Adapter l’étape suivante à la certitude sur le résultat de l’opération. [Stripe](https://docs.stripe.com/declines/codes)
- Préférer les mots familiers et une terminologie constante. [Mailchimp](https://styleguide.mailchimp.com/tldr/)
- Aider à choisir le bon format de réponse au moment de saisir le texte. [Typeform](https://help.typeform.com/hc/en-us/articles/360051789692-Question-types)

Les [conventions éditoriales](../../PRODUCT.md#rédaction-de-lespace-marchand) complètent la documentation produit. Le glossaire garde ses définitions officielles.

## Évaluation comparative

Évaluation éditoriale du lot corrigé, sans mesure d’usage ni test auprès de marchands.

| Critère | Poids | Avant / 10 | Après / 10 | Justification |
| --- | ---: | ---: | ---: | --- |
| Clarté et compréhension | 25 % | 7,5 | 8 | La description de Campagnes annonce deux actions concrètes. |
| Cohérence terminologique | 20 % | 7 | 7 | Les incohérences entre écrans restent à valider. |
| Concision | 15 % | 7,5 | 8 | L’en-tête et l’aide du nom sont raccourcis. |
| Exactitude métier | 15 % | 8 | 8,5 | La description ne qualifie plus les jeux en pause de jeux terminés. |
| Clarté des actions | 10 % | 8 | 8,5 | La pagination annonce correctement l’élément restant. |
| Professionnalisme | 5 % | 8 | 8,5 | Les accords et l’erreur technique sont corrigés. |
| Lisibilité mobile | 5 % | 8 | 8 | Les textes s’inscrivent dans les interfaces existantes. |
| Aides et erreurs | 5 % | 7,5 | 8 | Le message exprime l’incertitude sur l’enregistrement du lien. |
| **Total pondéré** | **100 %** | **7,58** | **7,95** | Amélioration locale. |

## Vérifications et recette

Le diff préserve les fonctionnalités, les données, les règles métier et les interfaces récemment optimisées dans le périmètre vérifié. Le nombre restant pour la pagination est calculé à partir du dernier index déjà disponible. Les autres corrections portent sur des chaînes présentées à l’utilisateur.

| Contrôle | Résultat |
| --- | --- |
| `npm run lint -w @okado/web-app` | Réussi. Quatre avertissements Next.js existants dans des fichiers hors diff. |
| `node node_modules/typescript/bin/tsc --noEmit -p apps/web-app/tsconfig.json` | Réussi. |
| `npm run build -w @okado/web-app` | Réussi sous Next.js 16.4.6. |
| `test:metrics`, `test:wizard-marketing-actions`, `test:campaign-duplication` | 30 tests réussis. |
| Playwright, Campagnes, Résultats et navigation du Wizard | 12 tests réussis après actualisation de l’assertion sur l’aide du Wizard. Contrôles de largeur à 320, 390, 768, 1024, 1280 et 1440 px selon l’écran. |
| Playwright, bibliothèque d’actions marketing | 20 tests réussis. |
| Revue source | Routes, paramètres, validations, types, calculs, appels réseau et identifiants de tracking conservés. |

Les parcours navigateur utilisent Chromium, les fixtures de développement et des réponses d’API simulées. Le parcours authentifié sur données réelles reste hors de cette recette. Des diagnostics Next.js et un avertissement d’hydratation sur un attribut de style dans la fixture Campagnes ont été observés pendant la recette. Les assertions concernées ont réussi. La vérification sur téléphone physique reste ouverte.

Le comparatif de l’en-tête Campagnes réutilise son JSX exact sur fixture avec des compteurs calculés sur des jeux fictifs. Les recadrages du Wizard montrent le vrai composant. Le contrôle complémentaire à 1 280 px de la fixture Wizard avec le modèle de ticket a révélé un débordement horizontal de 24 px à l’étape d’identité, identique avant et après, après redimensionnement et à l’ouverture directe. Le test de navigation bureau existant utilise une autre configuration et réussit. Le défaut reste un risque résiduel distinct des libellés.

### Captures avant et après

| Interface | Avant | Après |
| --- | --- | --- |
| Campagnes, en-tête à 390 px | [Avant](entete-390-avant.png) | [Après](entete-390-apres.png) |
| Campagnes, en-tête à 1 280 px | [Avant](entete-1280-avant.png) | [Après](entete-1280-apres.png) |
| Campagnes, pagination à 390 px | [Avant](pagination-390-avant.png) | [Après](pagination-390-apres.png) |
| Wizard, identité à 390 px | [Avant](identite-390-avant.png) | [Après](identite-390-apres.png) |
| Wizard, action marketing à 390 px | [Avant](action-marketing-390-avant.png) | [Après](action-marketing-390-apres.png) |

Recette proposée avec des données de test. Rechercher un jeu qui donne un résultat, puis rechercher un nom absent. Sur une liste de onze jeux, ouvrir la dernière page depuis « Voir la suivante ». Dans le Wizard, comparer les aides du nom et de la promesse, puis simuler une réponse incomplète à l’enregistrement du lien marketing.

## Fichiers

- `apps/web-app/src/app/(merchant)/campaigns/page.tsx`
- `apps/web-app/src/components/merchant/campaign-list-pagination.tsx`
- `apps/web-app/src/components/merchant/campaign-wizard.tsx`
- `apps/web-app/src/components/merchant/marketing-actions-step.tsx`
- `apps/web-app/e2e/wizard-mobile-navigation.spec.ts` pour l’assertion textuelle existante.
- `docs/PRODUCT.md` et le présent rapport.

Retour arrière local par réversion du commit de cette branche. Les décisions éditoriales prises dans l’intégration sont la formulation courte de l’aide, le singulier à zéro et le message d’incertitude sans invitation à répéter l’écriture.
