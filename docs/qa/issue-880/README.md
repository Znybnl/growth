# Issue #880 — compte rendu UX/UI

État au 29 novembre 2026 — branche `codex/issue-880-merchant-onboarding`, rebasée sur `origin/main` (`38ccf6f`, intégration de #878). L’issue #877 reste ouverte.

## Résultat et analyse

Le parcours conserve les trois étapes et leurs IDs analytics (`profil`, `reseaux`, `pin`). Les seuls champs requis restent le nom de l’enseigne, le secteur, la ville et le PIN à quatre chiffres. Le sous-secteur Beauté, le contact et les liens restent facultatifs. Aucun champ métier, schéma, endpoint, service, événement analytics, règle d’accès, validation serveur ou intégration n’a été ajouté ou supprimé.

Les captures « avant » montrent surtout une étape Liens dense sur mobile : Google, réservation et quatre réseaux étaient présentés au même niveau. Le libellé « Référent campagne » pouvait faire croire qu’il s’agissait d’un contact de campagne, et l’étape n’expliquait pas assez clairement que chaque lien pouvait être omis et complété plus tard. La sélection Google avait aussi un libellé extérieur redondant et le cas sans résultat ne disait pas explicitement que l’on pouvait continuer.

## Changements retenus

- Progression compacte « Étape X sur 3 », dérivée de l’étape affichée et sans état de sauvegarde implicite.
- Dernier ajustement visuel : suppression de « Bienvenue » et du titre générique ; le titre spécifique de l’étape devient le seul H1, en conservant le style et la taille précédents. Le repère `* Champ obligatoire` est compact et les espaces entre progression, formulaire et actions sont réduits sans changer les champs ni leurs dimensions.
- Étape Profil : « Parlons de votre établissement », explication du secteur et exemples en placeholders uniquement. Le contact est nommé « Référent de votre établissement » et reste facultatif.
- Étape Liens marketing : « Développez votre visibilité », explication de l’usage des liens et mention immédiate que tous sont facultatifs et pourront être renseignés plus tard dans Mon compte. Les libellés ne répètent plus « facultatif » sur chaque lien, et les aides Google/réservation évitent de répéter le même message. L’impossibilité de trouver une fiche Google ne bloque pas la suite.
- Instagram reste visible. Facebook, TikTok et Tripadvisor sont regroupés derrière « Ajouter d’autres liens » ; les données déjà saisies ouvrent automatiquement le groupe et restent dans le payload de sauvegarde lorsqu’il est replié.
- Lien de réservation conservé uniquement pour Beauté. Le sélecteur Google et sa sélection explicite sont conservés.
- Étape PIN : « Sécurisez la remise des cadeaux » ; le PIN initial `0000`, la validation à quatre chiffres et le mécanisme de sauvegarde sont inchangés. L’erreur est annoncée comme alerte accessible.
- CTA : « Continuer » puis « Terminer la configuration ». La destination applicative demeure `/?welcome=1` après réussite de la sauvegarde.
- Panneau d’accompagnement : « Votre premier jeu commence ici. » avec des bénéfices réécrits pour parler d’établissement, de liens utiles et du premier jeu.
- Le panneau illustré de droite n’est pas touché par le dernier ajustement ; les tests d’inscription couvrent le formulaire et son panneau partagé.
- Si l’API renvoie l’erreur générique existante `URL invalide.` alors qu’un lien secondaire est renseigné, l’interface revient à l’étape Liens, affiche l’erreur et ouvre le groupe secondaire pour rendre la saisie accessible. La validation serveur elle-même reste inchangée.

Le choix du groupe repliable réduit la densité initiale sans retirer de champ. Un questionnaire, une étape supplémentaire, une suppression de lien, une collecte d’information et une promesse de recommandation plus large ont été écartés.

## Benchmark SaaS ciblé

Références publiques officielles consultées : [configuration initiale Shopify](https://help.shopify.com/en/manual/intro-to-shopify/initial-setup), [questionnaire de démarrage Typeform](https://help.typeform.com/hc/en-us/articles/360029264992-Create-a-Typeform-account) et [templates Notion](https://www.notion.com/en-gb/help/start-with-a-template).

Le point commun utile est de rendre les choix de configuration facultatifs ou différables, puis de garder une prochaine action claire. Ici, cela justifie une formulation explicite des liens facultatifs et une aide contextuelle courte. Le produit ne reprend ni questionnaire de profilage ni automatisation de configuration. Cette comparaison porte sur les documentations d’aide publiques, sans création de compte ni étude exhaustive des parcours connectés.

## Évaluation UX/UI comparative

Évaluation heuristique des captures, sur une échelle de 1 à 5 ; les poids ci-dessous sont la grille de comparaison utilisée pour répondre à la demande de l’issue, pas des mesures utilisateurs. Ils ne permettent aucune conclusion sur la conversion ou l’activation.

| Critère | Poids | Avant | Après |
| --- | ---: | ---: | ---: |
| Compréhension du parcours et de l’utilité des champs | 30 % | 2,5 | 4,5 |
| Clarté des champs obligatoires et facultatifs | 25 % | 2,0 | 4,5 |
| Densité et hiérarchie, surtout sur mobile | 25 % | 2,0 | 4,5 |
| Repères, interaction clavier/lecteur d’écran et adaptation responsive | 20 % | 3,0 | 4,0 |
| **Score pondéré qualitatif** | **100 %** | **2,4 / 5** | **4,4 / 5** |

La note reste une appréciation heuristique, sans étude utilisateur. L’étape Liens est encore plus longue que les autres sur téléphone ; la progression indique une position, pas une validation d’enregistrement.

## Captures

Toutes les captures utilisent la route locale de démonstration, des valeurs fictives et des réponses API interceptées. Aucune donnée de marchand ni requête externe n’a été utilisée.

| Écran | Avant ordinateur | Avant mobile | Après ordinateur | Après mobile |
| --- | --- | --- | --- | --- |
| Profil | [PNG](before/desktop-profil.png) | [PNG](before/mobile-profil.png) | [PNG](after/desktop-profil.png) | [PNG](after/mobile-profil.png) |
| Liens — Beauté, groupe replié | [PNG](before/desktop-liens.png) | [PNG](before/mobile-liens.png) | [PNG](after/desktop-liens-beaute-replie.png) | [PNG](after/mobile-liens-beaute-replie.png) |
| Liens secondaires ouverts | — | — | [PNG](after/desktop-liens-autres-ouverts.png) | [PNG](after/mobile-liens-autres-ouverts.png) |
| Liens — Restauration | — | — | [PNG](after/desktop-liens-restauration.png) | — |
| Code PIN | [PNG](before/desktop-pin.png) | [PNG](before/mobile-pin.png) | [PNG](after/desktop-pin.png) | [PNG](after/mobile-pin.png) |
| Erreur PIN sur mobile | — | — | — | [PNG](after/mobile-pin-erreur.png) |

Captures finales après le compactage, pleine page, bureau `1280 × 720` et mobile `390 × 844` :

| Étape | Bureau | Mobile |
| --- | --- | --- |
| Profil | [PNG](final-after/desktop-profil.png) | [PNG](final-after/mobile-profil.png) |
| Liens — Beauté, repliés | [PNG](final-after/desktop-liens-beaute.png) | [PNG](final-after/mobile-liens-beaute.png) |
| Liens secondaires ouverts | [PNG](final-after/desktop-liens-beaute-ouverts.png) | [PNG](final-after/mobile-liens-beaute-ouverts.png) |
| Code PIN | [PNG](final-after/desktop-pin.png) | [PNG](final-after/mobile-pin.png) |

### Hauteur des captures mobiles

Les captures pleine page sont en pixels à 390 px de large. Les hauteurs de la première refonte et de la version précédente sont celles communiquées par le propriétaire ; les dimensions finales sont lues dans les nouveaux PNG.

| Étape | Baseline avant refonte | Avant le dernier ajustement | Après le dernier ajustement | Écart final |
| --- | ---: | ---: | ---: | ---: |
| Profil | 910 px | 1 019 px | 852 px | −167 px (−16,4 %) |
| Liens marketing — Beauté | 1 369 px | 1 285 px | 1 009 px | −276 px (−21,5 %) |
| Code PIN | 852 px | 852 px | 852 px | 0 px |

Les PNG finaux mesurent respectivement `390 × 852`, `390 × 1009` et `390 × 852`. Les captures finales de bureau mesurent `1280 × 720` pour Profil et PIN, et `1280 × 893` pour Liens Beauté repliés. Le groupe ouvert mesure `390 × 1323` sur mobile et reste utilisable en défilement.

La capture de l’accueil après finalisation n’est pas disponible dans ce fixture : il ne fournit pas de session authentifiée, et la route protégée renvoie alors vers `/connexion`. Le code de redirection n’a pas été modifié. Le payload API a été vérifié avec succès dans le test isolé, y compris un lien Facebook conservé pendant que son groupe était replié.

## Vérifications

- `npx tsc --noEmit -p apps/web-app/tsconfig.json` : réussi.
- `npm run lint --workspace @okado/web-app` : 0 erreur, 4 avertissements préexistants `window.location.assign()` dans l’inscription et les composants compte/emplacement, hors fichiers modifiés.
- `npm run test:onboarding-tracking --workspace @okado/web-app` : 10/10 tests réussis.
- `npm run test:marketing-action-library --workspace @okado/web-app` : 10/10 tests réussis, dont la confirmation que la validation existante rejette les trois liens secondaires mal formés avec `URL invalide.`.
- E2E ciblés `onboarding centers`, `progress, optional links` et `secondary-link URL validation` : 3/3 réussis. Ils couvrent les titres H1, le groupe replié/ouvert et la conservation des valeurs, l’erreur d’URL secondaire, le PIN `0000`, le panneau illustré et les largeurs 320, 360, 390, 414, 768, 1280 et 1440 px sans débordement horizontal.
- `e2e/auth-public.spec.ts` : 26 réussis, 1 ignoré. Après intégration de #878, les tests confirment que les formulaires d’inscription/connexion et le panneau partagé restent utilisables aux largeurs testées.
- Suite combinée `e2e/onboarding-tracking.spec.ts e2e/auth-public.spec.ts` sur `main` incluant #878 : 29 réussis, 1 ignoré, 3 échecs historiques documentés ci-dessous.
- `npm run build --workspace @okado/web-app` : réussi avec Next.js 16.4.6.
- `git diff --check` : réussi.

Après le rebase sur #878, les trois échecs historiques persistent : absence de `$pageview`, bouton de consentement « Refuser » absent et événement `onboarding_started` indisponible avec le cookie de consentement du fixture. Ils empêchent les tests existants de suivre le flux complet dans cet environnement. Ils n’ont été ni modifiés ni contournés. #878 est maintenant intégré ; réexécuter cette suite après intégration de #877. Aucun compte réel, e-mail réel, événement PostHog réel ou appel Google Places externe n’a été utilisé.

## Risques et décisions de livraison

- Aucun conflit détecté avec les champs, valeurs enregistrées ou règles métier. Le test confirme aussi que les champs hérités `restaurantEmail` et `websiteUrl` continuent d’être transmis dans le parcours de sauvegarde existant.
- La validation d’URL secondaire existante est serveur uniquement et son erreur est générique ; quand un lien secondaire est présent, l’étape et le groupe sont maintenant affichés pour permettre la correction, sans changement de règle ni de message serveur.
- Les trois échecs E2E de consentement/pageview limitent la preuve du flux complet de tracking ; ils ne sont pas causés par cette refonte.
- Le retour réel vers l’accueil nécessite un fixture authentifié pour une validation visuelle. La cible `/?welcome=1` et le code serveur de succès sont hors diff.
- Fichiers du dernier ajustement : `apps/web-app/src/components/auth/onboarding-flow.tsx`, `apps/web-app/e2e/onboarding-tracking.spec.ts`, `apps/web-app/src/lib/marketing-action-library.test.mjs`, `docs/qa/issue-880/README.md` et les nouvelles captures `docs/qa/issue-880/final-after/`.
- Aucun changement à `docs/PRODUCT.md`, `docs/DOMAIN_RULES.md` ou au tracking : les règles produit et métier restent inchangées.
- Commits de la branche : `6944eac` (refonte), `9d6d35d` (premier compte rendu), `43dad78` (ajustement final et tests) et `088b325` (captures finales). Le rebase sur `origin/main` (`38ccf6f`) s’est terminé sans conflit.
- Aucun merge, promotion ou déploiement en production n’a eu lieu.
