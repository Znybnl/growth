# DA-13 / DA-14 — Rapport de recette finale

Ce rapport reflète la réception propriétaire de DA-13 et l’état de vérification de DA-14.

## État de la livraison

- PR [#909](https://github.com/Znybnl/growth/pull/909) : ouverte et non fusionnée. Aucun déploiement de production n’a été déclenché.
- Commit applicatif capturé et testé : `5227dd1b0c06082b7503975d13c213001527d0e0`. Les commits documentaires ultérieurs ne changent pas le code de l’application.
- Les captures de cette recette ont été prises en local depuis ce build de production, avec les requêtes analytics interceptées. Elles ne sont pas présentées comme des captures Vercel.
- Préversion Vercel associée au head documentaire `f384e53a6ddb9d10e02dbfb756ce170d47c54396`, état READY : https://okado-index-7tn8adn6j-pierrehbrunelle-8100s-projects.vercel.app/ (protégée par Vercel Authentication). Le `X-Robots-Tag: noindex` a été contrôlé sur le build applicatif identique `5227dd1`; les commits depuis ce build sont documentaires.
- La production actuelle est sur `024e7f4c38d9d82a6b0e62fd29dbd1b54d5b2cb5`. La PR #909 reste ouverte sans fusion ni auto-merge.
- Les issues de réception prévues restent ouvertes. #914 a été clôturée par le propriétaire le 4 décembre après réception de DA-00 ; aucune issue n’a été clôturée automatiquement.

## Lot DA-13 — Finitions et cohérence responsive

- **DA-06, démonstration :** les six combinaisons restaurant, beauté et boutique × roue et ticket restent pilotables. La roue, le ticket à gratter, le résultat, la confirmation, l’e-mail simulé, le CTA et le redémarrage sont couverts. Aucun jeu réel, e-mail ou contact n’est créé.
- **DA-07, galerie :** les 39 modèles réels sont conservés (19 roues et 20 tickets), avec filtres, défilement et aperçus agrandis. Le canevas sous la hauteur du jeu « Vert bouteille & rubans » utilise le vrai fond produit `#f5eddd` déclaré par le catalogue. Le remplissage blanc provenait du wrapper de capture ; il n’a pas été remplacé par une couleur inventée. Les modèles et compositions ne sont pas recadrés différemment.
- **DA-08, espace marchand :** les captures existantes et compositions mixtes sont conservées. VIS-25 montre le jeu et les commandes authentiques ; VIS-26 garde le nom du lot lisible ; VIS-27 conserve les vraies affiches ; Playfair Display, « Indicateurs illustratifs » et les améliorations VIS-28/29 sont présents.
- **DA-09, récompenses :** le visuel produit VIS-31 du coffret de soins, issu de la maquette D+ approuvée, et le cadrage mobile VIS-30 sont conservés. VIS-31 est une photographie éditoriale générée pour la maquette, sans marque ni attribution à un marchand réel. Les sélecteurs et compositions sont harmonisés ; `GiftSuggestions` et ses données ne changent pas.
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
- Préversion du build applicatif `5227dd1` contrôlée en lecture seule : HTTP 200, `X-Robots-Tag: noindex`, canonical `https://www.okado.app`, un nœud `FAQPage` avec dix questions. Le code de l’application est identique sur la préversion liée au head documentaire actuel.
- Production contrôlée en lecture seule : HTTP 200, sans `X-Robots-Tag`, même canonical et un nœud `FAQPage` avec neuf questions correspondant à la version actuellement publiée. Aucun déploiement en production n’a eu lieu.
- La préversion reste volontairement non indexable ; la directive ne doit pas être retirée côté preview. L’indexabilité du prochain déploiement production devra être contrôlée après fusion et avant toute conclusion de publication.

## DA-14 — Lighthouse : série diagnostique, recette non validée

Le 7 décembre, 20 rapports Lighthouse 13.4.1 ont été produits : cinq passages par cible et profil, pour la préversion et la production, avec émulation mobile et desktop. Ces fichiers restent dans `C:\Users\PBRUNELLE\Downloads\okado-da14-*.json` ; ils ne sont pas ajoutés à la PR, car cette série ne satisfait pas le protocole de comparaison approuvé.

| Cible et profil | Performance médiane (étendue) | Accessibilité | Bonnes pratiques | SEO | LCP médian | TBT médian | CLS médian |
|---|---:|---:|---:|---:|---:|---:|---:|
| Production · mobile | 79 (71–94) | 100 | 100 | 100 | 2,28 s | 700 ms | 0 |
| Préversion · mobile | 78 (62–89) | 100 | 77 | 69 | 3,10 s | 634 ms | 0 |
| Production · desktop | 99 (88–99) | 100 | 100 | 100 | 524 ms | 119 ms | 0 |
| Préversion · desktop | 90 (77–100) | 100 | 77 | 69 | 713 ms | 246 ms | 0 |

Ces chiffres sont **diagnostiques uniquement** et ne démontrent ni conformité ni régression imputable à la PR : les requêtes n’étaient pas bloquées de manière identique (`eu.i.posthog.com` apparaît dans les 10 rapports de production ; `vercel.live` apparaît dans les 10 rapports de préversion), les exécutions desktop ne sont pas strictement alternées et les scores Performance varient fortement selon les passages. Les écarts observés de LCP (environ +826 ms mobile et +189 ms desktop sur la préversion) justifient une mesure propre ; ils ne permettent pas d’attribuer une régression au code. Le score Bonnes pratiques 77 en preview reflète notamment les cookies tiers et les problèmes signalés par les outils Vercel. Le score SEO 69 est attendu avec le `noindex` volontaire de la préversion et ne doit pas être comparé au SEO de production.

La mesure finale reproductible **n’a pas encore été exécutée**. La préversion reste protégée par Vercel Authentication. Le worktree n’est pas lié à Vercel (`.vercel/project.json` absent), le CLI Vercel n’est pas disponible localement et aucun jeton OIDC de développement n’est présent dans l’environnement. Aucun bypass public temporaire n’a été créé ; la protection Vercel et le `noindex` sont préservés. La série acceptée reste à effectuer via une session CLI authentifiée et indépendante de l’interface de l’ordinateur : cinq passages strictement alternés par profil, consentement et analytics contrôlés identiquement, puis vérification des requêtes dans chaque rapport.

En conséquence, le critère performance de l’issue [#954](https://github.com/Znybnl/growth/issues/954) demeure non vérifié et la recette DA-14 n’est pas entièrement terminée. Ne pas traiter les scores ci-dessus comme les scores finaux avant fusion.

## CI, issues et retour arrière

- Le Quality Gate GitHub [#1432](https://github.com/Znybnl/growth/actions/runs/47763177956) est réussi **4/4 jobs** sur le commit documentaire précédent `6d11271`. Le Quality Gate [#1437](https://github.com/Znybnl/growth/actions/runs/47831359800) et les deux checks Vercel ont été déclenchés sur `f384e53`; le statut du gate sera confirmé sur le head final avant soumission à validation.
- Les issues [#916](https://github.com/Znybnl/growth/issues/916), [#917](https://github.com/Znybnl/growth/issues/917), [#918](https://github.com/Znybnl/growth/issues/918), [#924](https://github.com/Znybnl/growth/issues/924), [#925](https://github.com/Znybnl/growth/issues/925), [#942](https://github.com/Znybnl/growth/issues/942), [#943](https://github.com/Znybnl/growth/issues/943), [#952](https://github.com/Znybnl/growth/issues/952), [#953](https://github.com/Znybnl/growth/issues/953) et [#954](https://github.com/Znybnl/growth/issues/954) sont ouvertes. #916 reste séparée dans la PR [#944](https://github.com/Znybnl/growth/pull/944), dont la fusion est différée comme demandé ; l’audit npm n’a pas été désactivé et PostHog n’a pas été mis à jour.
- Retour arrière : après validation propriétaire et fusion, annuler l’intégralité de la PR #909 par revert du squash/merge commit complet, ou de tous ses commits en ordre inverse ; vérifier le rollback avec lint, build, recette ciblée et préversion avant tout déploiement. Aucun merge ni déploiement de production n’a été fait ici.

## Réserves avant fusion

1. Obtenir une mesure Lighthouse comparable du commit final sans modifier la protection de la préversion.
2. Vérifier le Quality Gate GitHub sur le head final après cette mise à jour documentaire, puis revalider que les issues restent ouvertes et que la PR n’est pas fusionnée.
