# DA-13 / DA-14 — Rapport de recette finale

## État de la livraison

- PR [#909](https://github.com/Znybnl/growth/pull/909) : ouverte et non fusionnée. Aucun déploiement de production n’a été déclenché.
- Commit applicatif capturé et testé : `5227dd1b0c06082b7503975d13c213001527d0e0`.
- Les captures de cette recette ont été prises en local depuis ce build de production, avec les requêtes analytics interceptées. Elles ne sont pas présentées comme des captures Vercel.
- Préversion Vercel du commit applicatif : https://okado-index-o3gnlyuaa-pierrehbrunelle-8100s-projects.vercel.app/ (protégée par Vercel Authentication).
- Les issues de réception et le chantier séparé de sécurité demeurent ouverts. Aucune issue n’a été clôturée.

## Lot DA-13 — Finitions et cohérence responsive

- **DA-06, démonstration :** les six combinaisons restaurant, beauté et boutique × roue et ticket restent pilotables. La roue, le ticket à gratter, le résultat, la confirmation, l’e-mail simulé, le CTA et le redémarrage sont couverts. Aucun jeu réel, e-mail ou contact n’est créé.
- **DA-07, galerie :** les 39 modèles réels sont conservés (19 roues et 20 tickets), avec filtres, défilement et aperçus agrandis. Le canevas sous la hauteur du jeu « Vert bouteille & rubans » utilise le vrai fond produit `#f5eddd` déclaré par le catalogue. Le remplissage blanc provenait du wrapper de capture ; il n’a pas été remplacé par une couleur inventée. Les modèles et compositions ne sont pas recadrés différemment.
- **DA-08, espace marchand :** les captures existantes et compositions mixtes sont conservées. VIS-25 montre le jeu et les commandes authentiques ; VIS-26 garde le nom du lot lisible ; VIS-27 conserve les vraies affiches ; Playfair Display, « Indicateurs illustratifs » et les améliorations VIS-28/29 sont présents.
- **DA-09, récompenses :** la vraie photographie VIS-31 du coffret de soins et le cadrage mobile VIS-30 sont conservés. Les sélecteurs et compositions sont harmonisés ; `GiftSuggestions` et ses données ne changent pas.
- **DA-10 / issue #942, secteurs :** les visuels VIS-33/34/35 et destinations déjà disponibles sont intégrés. Le texte présente la visibilité locale et la découverte facultative de la fiche Google comme bénéfices. Un avis Google n’est une condition ni de participation ni de gain.
- **DA-11 / issue #943, rentabilité et tarifs :** `BreakEven`, ses formules, paramètres métier et quatre champs numériques sont conservés ; les quatre curseurs sont synchronisés avec les champs. Les prix proviennent de `LocalizedPrice` et conservent les montants localisés France et Canada.

## Recette fonctionnelle et technique

| Contrôle | Résultat |
|---|---|
| `npm run lint -w @okado/landing-page` | Réussi, aucune erreur |
| `npm run lint -w @okado/web-app` | Réussi, 0 erreur et 4 avertissements ESLint préexistants sur `window.location.assign` dans des fichiers hors périmètre |
| `npm run build -w @okado/landing-page` | Réussi ; Next.js 16.4.6, TypeScript réussi, 74 routes statiques/prérendues |
| `npm run build -w @okado/web-app` | Réussi ; TypeScript réussi et 104 routes générées |
| `npm run check:homepage-gallery -w @okado/landing-page` | Réussi ; catalogue cohérent, 39 modèles, 19 roues, 20 tickets |
| E2E complet `PLAYWRIGHT_BASE_URL=http://localhost:3200 npm run test:e2e -w @okado/landing-page -- --reporter=dot` | **276 réussis, 68 ignorés par profil, 0 échec**, 17 min 36 s (344 cas découverts) |
| E2E ciblé `e2e/homepage-da13.spec.ts --project=desktop` | **6/6 réussis**, y compris le fond réel de la galerie et axe-core |

Les skips correspondent aux tests réservés à un profil responsive et aux gestes tactiles ignorés sur les profils sans écran tactile. Le premier lancement complet avait révélé uniquement un sélecteur incorrect dans le nouveau test galerie ; il a été interrompu, corrigé, vérifié en ciblé, puis la suite complète a été relancée jusqu’à sa réussite. Ce run interrompu n’est pas compté dans les résultats ci-dessus.

Les contrôles E2E couvrent la navigation, le consentement, les événements analytiques, la démonstration, la galerie, les filtres et agrandissements, le simulateur, les prix, le clavier et axe-core. Les scénarios de démonstration utilisent des données de test ; les requêtes analytiques sont bloquées pendant les captures et aucun jeu ou e-mail réel n’est déclenché.

## Captures et inspection

- [Captures pleine page, sections, consentement et manifeste](captures/da14-final-reviewed-5227dd1/) — 115 fichiers, 27 Mo.
- [Douze états de démo à 390 px](captures/da14-final-reviewed-5227dd1/demo-states-390/) et [douze états à 320 px](captures/da14-final-reviewed-5227dd1/demo-states-320/) : confirmation et e-mail simulé pour les six combinaisons.
- [Comparatifs D+ / ancienne version / nouvelle version](COMPARATIFS.md).
- Le manifeste associe les captures au commit `5227dd1`, sans erreur JavaScript. Aux huit largeurs 1920, 1440, 1280×720, 1280×600, 1024, 768, 390 et 320 px, les 64 images observées sont chargées, Inter et Playfair Display sont chargées, et `scrollWidth` est égal à la largeur du viewport. Les consentements accepter/refuser ont également été capturés.
- Inspection visuelle des pleines pages desktop, tablette, 390 et 320 px : pas de débordement horizontal constaté ; l’espace marchand reste complet ; les curseurs et champs du simulateur sont visibles ; le téléphone de la démo conserve ses proportions et la galerie défile.

## Analytics, consentement et SEO

- Les E2E conservent les scénarios avec consentement accepté/refusé ; aucun nouveau champ personnel n’est collecté. La démonstration n’envoie pas ses valeurs de test.
- Préversion du commit `5227dd1` contrôlée en lecture seule : HTTP 200, `X-Robots-Tag: noindex`, canonical `https://www.okado.app`, un nœud `FAQPage` avec dix questions.
- Production contrôlée en lecture seule : HTTP 200, sans `X-Robots-Tag`, même canonical et un nœud `FAQPage` avec neuf questions correspondant à la version actuellement publiée. Aucun déploiement en production n’a eu lieu.
- La préversion reste volontairement non indexable ; la directive ne doit pas être retirée côté preview. L’indexabilité du prochain déploiement production devra être contrôlée après fusion et avant toute conclusion de publication.

## DA-14 — Performance : mesure encore manquante

La série Lighthouse comparable **n’a pas pu être réalisée sur cette version exacte**. La préversion Vercel est protégée ; la session CLI locale est déconnectée. Le connecteur Vercel a permis de lire le HTML et les en-têtes, mais ne fournit pas de session navigateur que Lighthouse puisse mesurer. Je n’ai ni désactivé la protection, ni créé de lien temporairement public, ni mesuré la page de connexion comme si c’était la landing.

Il n’y a donc **aucun score Performance, Accessibilité, Bonnes pratiques ou SEO mobile/desktop à attribuer au commit `5227dd1`**, ni de conclusion nouvelle sur une régression Lighthouse. Les chiffres historiques de la série `93095f4` cités dans [le rapport du lot F](../lot-f-final/REPORT.md) ne constituent pas une mesure de DA-13/14 et ne servent pas à valider cette livraison. Le noindex volontaire de la preview reste à prendre en compte dans le futur score SEO.

Cette réserve empêche de déclarer le critère performance de l’issue [#954](https://github.com/Znybnl/growth/issues/954) vérifié et la recette DA-14 entièrement terminée. Une mesure reproductible sur les deux cibles, cinq passages alternés par profil, reste à fournir avant la fusion ou la mise en production.

## CI, issues et retour arrière

- Le Quality Gate GitHub [#1431](https://github.com/Znybnl/growth/actions/runs/47760206207) est réussi **4/4 jobs** sur le head `2bae3a8` : landing/axe, PostHog/consentement, source/build web et vérifications visuelles 1280 px avec les parcours mobiles. Les checks Vercel `growth` et `okado-index` sont également verts sur ce head.
- Le commit applicatif testé et capturé reste `5227dd1`. Le commit documentaire qui suit n’apporte aucune modification applicative ; les checks de son head seront contrôlés séparément avant la validation finale de la PR.
- Les issues [#916](https://github.com/Znybnl/growth/issues/916), [#917](https://github.com/Znybnl/growth/issues/917), [#918](https://github.com/Znybnl/growth/issues/918), [#924](https://github.com/Znybnl/growth/issues/924), [#925](https://github.com/Znybnl/growth/issues/925), [#942](https://github.com/Znybnl/growth/issues/942), [#943](https://github.com/Znybnl/growth/issues/943), [#952](https://github.com/Znybnl/growth/issues/952), [#953](https://github.com/Znybnl/growth/issues/953) et [#954](https://github.com/Znybnl/growth/issues/954) sont ouvertes. #916 reste séparée dans la PR [#944](https://github.com/Znybnl/growth/pull/944) ; l’audit n’a pas été désactivé et PostHog n’a pas été mis à jour.
- Retour arrière : après validation propriétaire et fusion, annuler l’intégralité de la PR #909 par revert du squash/merge commit complet, ou de tous ses commits en ordre inverse ; vérifier le rollback avec lint, build, recette ciblée et préversion avant tout déploiement. Aucun merge ni déploiement de production n’a été fait ici.

## Réserves avant fusion

1. Obtenir une mesure Lighthouse comparable du commit final sans modifier la protection de la préversion.
2. Vérifier le Quality Gate GitHub et les deux checks Vercel du dernier head documentaire, puis revalider que les issues restent ouvertes et que la PR n’est pas fusionnée.
