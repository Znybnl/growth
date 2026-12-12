# Recette finale du lot A — Creative Editorial

**Date :** 12 décembre 2026
**PR :** [#909](https://github.com/Znybnl/growth/pull/909), laissée ouverte et non fusionnée
**Code applicatif mesuré et capturé :** `802e0163121e6d2decbd3579ce9a00f030011296`
**Périmètre :** DemoExplorer, bénéfices, « Comment ça marche ».

## Résultat livré

- Le DemoExplorer réel est conservé après le Hero. Les trois secteurs et les deux mécaniques restent sélectionnables indépendamment, avec les six scénarios, le lot annoncé, la confirmation, l’e-mail simulé, le CTA d’inscription et le redémarrage cohérents.
- La démo ne déclenche ni participation réelle, ni envoi d’e-mail, ni collecte de données personnelles. PostHog et Vercel Live sont interceptés dans les contrôles locaux.
- Les bénéfices et « Comment ça marche » ont une composition plus éditoriale et des espacements resserrés sur mobile. Les textes commerciaux validés sont conservés. Les avis Google, le jeu et les gains restent indépendants.
- Les quatre étapes, leurs contenus, illustrations et liens sont conservés; l’étape 4 reste illustrée par l’e-mail, sans mockup de téléphone.
- Aucun autre chapitre n’a été modifié dans ce lot.

## Comparatifs et captures

Toutes les captures ci-dessous ont été générées depuis le code applicatif `802e016` et attendent le chargement des polices et des images.

- Comparatifs avant/après du lot : [démo desktop](captures/candidate/comparison-demo-desktop.webp), [démo mobile](captures/candidate/comparison-demo-mobile.webp), [bénéfices desktop](captures/candidate/comparison-benefices-desktop.webp), [bénéfices mobile](captures/candidate/comparison-benefices-mobile.webp), [fonctionnement desktop](captures/candidate/comparison-fonctionnement-desktop.webp), [fonctionnement mobile](captures/candidate/comparison-fonctionnement-mobile.webp).
- Captures pleine page et responsive : [1440 × 900](captures/candidate/full-page-1440x900.webp), [1440](captures/candidate/demo-1440x900.webp), [768](captures/candidate/demo-768x1024.webp), [390](captures/candidate/demo-390x844.webp), [320](captures/candidate/demo-320x844.webp).
- États de la démonstration : [roue initiale](captures/candidate/demo-state-restaurant-wheel-initial.webp), [gain](captures/candidate/demo-state-restaurant-wheel-gain.webp), [e-mail](captures/candidate/demo-state-restaurant-wheel-email.webp), [grattage](captures/candidate/demo-state-retail-scratch-play.webp), [gain du grattage](captures/candidate/demo-state-retail-scratch-gain.webp), [e-mail du grattage](captures/candidate/demo-state-retail-scratch-email.webp), [CTA d’inscription](captures/candidate/demo-state-signup-cta.webp).
- Captures individuelles des bénéfices et des étapes : 1440 × 900, 768 × 1024, 390 × 844 et 320 × 844 dans [`captures/candidate`](captures/candidate/).
- [Manifeste des captures](captures/candidate/capture-manifest.json) et [captures de référence avant lot A](../../baseline/creative-editorial-lot-a-before-c66b254/).

## Vérifications

| Contrôle | Résultat observé |
|---|---|
| Lint landing | Réussi |
| Lint racine | Réussi; 4 avertissements préexistants dans des fichiers web hors périmètre |
| Build landing | Réussi avec une clé PostHog synthétique locale et `VERCEL_ENV=production` |
| E2E complet des six scénarios | 24/24 réussis après correction de la largeur stable du téléphone de démo |
| E2E responsive de la démo | Réussi à 320, 390, 768, 1280 et 1440 px |
| Recette responsive du lot | Neuf largeurs inspectées; images et polices chargées, pas de débordement horizontal intentionnel |
| Axe-core | Aucune violation dans les régions contrôlées |
| Consentement / analytics | Refus mémorisé, interface de consentement masquée après refus, requêtes analytiques bloquées; la série principale conserve l’état sans décision |
| Quality Gate GitHub | [Réussi, 4/4 jobs sur le commit applicatif](https://github.com/Znybnl/growth/actions/runs/48982431972) |

La dernière exécution locale de la suite large a rapporté **291 réussis, 71 ignorés et 10 échecs**. Six échecs concernaient la largeur de la démo; après correction, la matrice ciblée est passée à 24/24. Les quatre autres échecs sont des assertions de ratio d’image dans la modale de la galerie, hors du périmètre de ce lot et sans changement applicatif correspondant. La suite entière n’a pas été relancée après la correction ciblée; ces quatre assertions restent donc un écart local documenté. Elles ne sont pas présentées comme réussies.

## Lighthouse — mesure comparative locale

### Protocole et portée

La comparaison contient **cinq passages alternés par cible et profil** (30 audits principaux), puis trois diagnostics séparés de refus du consentement par cible (9 audits). Les cibles sont : production `4f7fea71d047a76e4f821c2999a30617938896cd`, référence avant lot A `c66b25435ded359f106a66428f8c588309e36274` et candidat `802e0163121e6d2decbd3579ce9a00f030011296`.

Les installations npm et caches de dépendances, les builds Next et les profils Chrome étaient isolés par cible; aucun build, test ou capture ne tournait en parallèle. Le navigateur était Chrome for Testing **152.0.7977.82**, avec Lighthouse **13.4.1** et Node **22.23.5**. Les hôtes PostHog et Vercel Live étaient bloqués de manière identique. La série principale n’enregistrait aucun choix de consentement. Le diagnostic distinct utilisait un cookie local synthétique de refus et confirme que le refus est conservé et les requêtes bloquées.

Cette exécution s’est déroulée sur le poste local **Windows 11 x64**, et non sur le runner GitHub Ubuntu utilisé par le workflow précédent. Elle est complète et les 39 résultats bruts sont conservés, mais la forte variation observée sur l’hôte interdit de la qualifier de mesure de performance reproductible au niveau CI. Deux tentatives du workflow DA-14 sur ce commit se sont arrêtées avant la création de jobs et n’ont fourni aucun rapport; elles ne sont pas comptées comme des mesures réussies.

### Scores et métriques

Scores et LCP sont donnés en médiane; les intervalles sont min–max sur cinq passages. Le transfert est la médiane des octets rapportés.

| Cible | Profil | Performance | Accessibilité | Bonnes pratiques | SEO Lighthouse | LCP (ms) | TBT (ms) | CLS | Transfert |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Production `4f7fea7` | Mobile | 88 (64–93) | 100 | 100 | 100 | 2 880,27 (2 614,66–3 396,41) | 226,67 (174–2 006,52) | 0 | 382 340 o |
| Avant lot A `c66b254` | Mobile | 83 (61–89) | 100 | 100 | 100 | 3 857,58 (3 410,27–4 068,50) | 268,55 (68,50–1 548,63) | 0 | 605 302 o |
| Candidat `802e016` | Mobile | 86 (63–88) | 100 | 100 | 100 | 3 802,88 (3 646,48–3 902,81) | 178,03 (99–1 395,89) | 0 | 554 316 o |
| Production `4f7fea7` | Desktop | 100 (100–100) | 100 | 100 | 100 | 630,74 (614,57–658,82) | 3,50 (0–19) | 0 | 486 035 o |
| Avant lot A `c66b254` | Desktop | 99 (94–100) | 100 | 100 | 100 | 830,22 (738,86–929,53) | 51 (0–186) | 0 | 612 878 o |
| Candidat `802e016` | Desktop | 100 (90–100) | 100 | 100 | 100 | 777,47 (746,64–1 128,69) | 27,50 (0–197,50) | 0 | 539 767 o |

### Écarts et limites

- Face à la référence avant lot A, le candidat gagne **3 points mobile** et **1 point desktop** en performance médiane. Le LCP médian baisse de 54,70 ms sur mobile et 52,75 ms sur desktop; le transfert baisse de 50 986 o (8,4 %) et 73 111 o (11,9 %). Les médianes ne montrent donc pas de régression significative imputable au lot A; les intervalles, notamment ceux de TBT et des scores desktop, restent larges.
- Face à la production, la comparaison porte sur **toute la refonte de la PR**, pas uniquement sur ce lot : le candidat mobile est à −2 points, avec +922,61 ms de LCP (+32,0 %) et +171 976 o transférés (+45,0 %). Sur desktop, le score médian reste à 100, avec +146,73 ms de LCP (+23,3 %) et +53 732 o (+11,1 %). Cet écart absolu doit rester visible dans la validation propriétaire.
- L’image du Hero reste l’élément LCP détecté sur mobile. Lighthouse estime 43 610 o d’économie potentielle sur une source de 739 × 627 affichée autour de 428 × 349. Le Hero est hors du périmètre du lot A; aucun changement d’image ou de cadrage n’a été apporté ici.
- Un rapport local donne un détail de décomposition LCP qui ne se réconcilie pas avec son LCP total. Les métriques totales et les rapports bruts restent disponibles, mais ce diagnostic détaillé n’est pas utilisé pour conclure.
- Les scores SEO de Lighthouse sont des contrôles sur des builds locaux. Ils ne prouvent pas l’indexabilité de la préversion, qui doit conserver `X-Robots-Tag: noindex`.

### Preuves brutes

Les 39 rapports Lighthouse et traces sont archivés avec leur CSV, JSON de mesures, résumé et protocole : [`lighthouse/802e016`](lighthouse/802e016/). L’archive [`lighthouse-reports-and-traces-802e016.zip`](lighthouse/802e016/lighthouse-reports-and-traces-802e016.zip) contient les rapports bruts; [`runner-and-protocol.json`](lighthouse/802e016/runner-and-protocol.json) précise l’environnement réellement utilisé.

## Préversion et état de PR

- Le dernier déploiement vérifié pour le code applicatif `802e016` est [la préversion Vercel](https://okado-index-lfxvmf6h1-pierrehbrunelle-8100s-projects.vercel.app/), état **READY**. Il conserve la protection d’accès et `X-Robots-Tag: noindex`; aucun lien de contournement n’a été créé.
- La PR [#909](https://github.com/Znybnl/growth/pull/909) reste ouverte et non fusionnée. Aucun déploiement de production n’a été déclenché.
- Les issues [#910 à #913](https://github.com/Znybnl/growth/issues/910), ainsi que [#917](https://github.com/Znybnl/growth/issues/917), [#918](https://github.com/Znybnl/growth/issues/918), [#924](https://github.com/Znybnl/growth/issues/924) et [#925](https://github.com/Znybnl/growth/issues/925), restent des évolutions distinctes et ouvertes.

## Retour arrière

Après validation du propriétaire et en cas de besoin, annuler le commit de merge/squash complet de la PR #909, ou réverter tous les commits de la PR en ordre inverse. Ce retour arrière couvre l’ensemble de la refonte, les ressources et le tracking; le chantier de sécurité #916 intégré indépendamment à `main` reste distinct.
