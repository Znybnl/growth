# Recette du lot A — démonstration, bénéfices et fonctionnement

## Périmètre livré

- Ordre sous le Hero conservé et rendu explicite : démonstration interactive, bénéfices, puis « Comment ça marche ». La navigation et le Hero validés ne sont pas modifiés.
- Le véritable `DemoExplorer` reste utilisé. Il conserve les trois secteurs, le choix indépendant roue/grattage, les six combinaisons, les gains, la confirmation, l’aperçu d’e-mail, le CTA d’inscription et le redémarrage.
- La démo adopte le fond violet profond, les accents lilas/violet et le vert acidulé du référentiel Creative Editorial. Les commandes et textes restent lisibles sur fond sombre; à 320 px, les secteurs passent en deux colonnes puis une ligne pleine largeur.
- Les trois bénéfices sont présentés en compositions éditoriales et gardent leurs textes approuvés. La mention sur les avis Google reste facultative et indépendante du jeu et des gains; le consentement marketing ne conditionne ni le jeu ni le gain.
- « Comment ça marche » garde ses quatre intitulés, descriptions, illustrations et liens. La quatrième étape utilise l’illustration d’e-mail, sans mockup de téléphone.
- Les chapitres suivants conservent leur design. Aucun flux réel de jeu ou d’e-mail n’est appelé; la démo reste locale.

## Captures et comparatifs

La référence avant est capturée sur le commit `c66b25435ded359f106a66428f8c588309e36274`; les captures après proviennent du commit applicatif `f952a1835ab3db1387249d2ec31cd6290bfdf290`.

- [Comparatif démo — desktop](captures/candidate/comparison-demo-desktop.webp) · [mobile](captures/candidate/comparison-demo-mobile.webp)
- [Comparatif bénéfices — desktop](captures/candidate/comparison-benefices-desktop.webp) · [mobile](captures/candidate/comparison-benefices-mobile.webp)
- [Comparatif fonctionnement — desktop](captures/candidate/comparison-fonctionnement-desktop.webp) · [mobile](captures/candidate/comparison-fonctionnement-mobile.webp)
- [Capture pleine page — 1440 × 900](captures/candidate/full-page-1440x900.webp)
- Captures de la démo : [roue initiale](captures/candidate/demo-state-restaurant-wheel-initial.webp), [gain](captures/candidate/demo-state-restaurant-wheel-gain.webp), [e-mail](captures/candidate/demo-state-restaurant-wheel-email.webp), [grattage](captures/candidate/demo-state-retail-scratch-play.webp), [gain du grattage](captures/candidate/demo-state-retail-scratch-gain.webp), [e-mail du grattage](captures/candidate/demo-state-retail-scratch-email.webp), [CTA d’inscription](captures/candidate/demo-state-signup-cta.webp).
- Captures responsive complètes du simulateur de démo : 1920 × 1080, 1440 × 900, 1280 × 720, 1280 × 600, 1152 × 900, 1024 × 900, 768 × 1024, 390 × 844 et 320 × 844 dans [`captures/candidate`](captures/candidate/).
- Captures séparées des bénéfices et des étapes à 1440 × 900, 768 × 1024, 390 × 844 et 320 × 844 dans [`captures/candidate`](captures/candidate/).
- [Manifeste des captures](captures/candidate/capture-manifest.json) et [captures de référence avant](../../baseline/creative-editorial-lot-a-before-c66b254/).

Les captures ont attendu les polices et images locales, vérifié l’absence d’erreur JavaScript et de débordement horizontal, et bloqué les requêtes analytiques externes. Le cookie de consentement de test est explicitement en refus; aucun e-mail n’a été envoyé.

## Vérifications locales

| Contrôle | Résultat |
|---|---|
| `npm run lint --workspace @okado/landing-page` | Réussi |
| `npm run build --workspace @okado/landing-page -- --webpack` | Réussi avec clé PostHog synthétique locale uniquement |
| E2E ciblés landing/démo/consentement | 24 réussis, 1 ignoré (gestes tactiles natifs, non applicable au projet desktop) |
| Navigation, header, galerie et Hero | 17 réussis, 4 ignorés (scénarios visuels réservés au viewport desktop) sur desktop, mobile et petit mobile |
| Axe-core | Aucune violation dans les régions contrôlées aux tailles testées |
| Responsive et ressources | Images/polices chargées; absence de débordement horizontal aux neuf largeurs de capture |

Les scénarios E2E couvrent les six combinaisons secteur × mécanique, l’issue du gain, l’e-mail de démonstration, l’inscription, le redémarrage, la sélection indépendante de la mécanique et l’alternative accessible au grattage. Les tests de consentement vérifient le refus, le retrait et la mesure sans cookies autorisée; aucune donnée personnelle inutile n’est ajoutée.

## Lighthouse DA-14

Le commit de production réellement déployé avant la mesure est `3fff179d2d28741913b9bbbbfc5442a2b4e85e5c`, confirmé dans le déploiement Vercel de production. Le candidat applicatif est `f952a1835ab3db1387249d2ec31cd6290bfdf290`. Le fallback du workflow DA-14 a été actualisé pour viser ce SHA.

Workflow de comparaison DA-14 #12 : [run #48969339381](https://github.com/Znybnl/growth/actions/runs/48969339381) — **réussi**. Les [26 rapports Lighthouse et traces](https://github.com/Znybnl/growth/actions/runs/48969339381/artifacts/16614724093) sont conservés comme artefact du run.

Le protocole utilise cinq passages alternés par cible et profil, deux builds isolés sans cache de build, npm ci avec caches vierges séparés, un profil Chrome isolé et un reset du stockage avant chaque audit. Outils épinglés : Node 22.23.5, Chrome for Testing 152.0.7977.82, Lighthouse 13.4.1, Ubuntu 24.04. Aucune autre mesure, capture ou compilation ne tournait en parallèle. PostHog et Vercel Live sont bloqués dans les deux cibles; la série principale ne choisit pas de consentement. Un diagnostic de refus de consentement distinct (trois passages par cible) confirme que la bannière disparaît, que le refus est mémorisé et que les requêtes analytiques restent bloquées.

Scores médians des cinq passages; les étendues de performance et de LCP indiquent le minimum et le maximum observés. Les scores SEO sont des contrôles Lighthouse des builds locaux et ne prouvent pas l’indexabilité de la préversion.

| Cible | Profil | Performance | Accessibilité | Bonnes pratiques | SEO Lighthouse | LCP médian | LCP min–max | TBT médian | CLS | Transfert médian |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Production `3fff179` | Mobile | 94 (93–95) | 100 | 100 | 100 | 2 668,79 ms | 2 623,91–2 798,56 ms | 161,5 ms | 0 | 382 327 o |
| Candidat `f952a18` | Mobile | 86 (85–90) | 100 | 100 | 100 | 3 697,31 ms | 3 349,51–3 856,32 ms | 182 ms | 0 | 553 630 o |
| Production `3fff179` | Desktop | 100 (100–100) | 100 | 100 | 100 | 644,02 ms | 634,62–674,26 ms | 4 ms | 0 | 485 996 o |
| Candidat `f952a18` | Desktop | 100 (100–100) | 100 | 100 | 100 | 767,86 ms | 760,38–774,33 ms | 0 ms | 0 | 539 081 o |

**Écarts à suivre :** sur mobile, le candidat perd 8 points de performance; son LCP médian augmente de 1 028,52 ms (+38,5 %) et son transfert de 171 303 octets (+44,8 %). Sur desktop, le score reste à 100; le LCP augmente de 123,84 ms (+19,2 %) et le transfert de 53 085 octets (+10,9 %). Le TBT mobile varie de +20,5 ms, sans déplacement cumulatif (CLS 0). L’écart de poids mobile comprend 64 632 octets d’image, 51 612 octets de polices, ainsi que l’augmentation du HTML/CSS liée à la page complète. Cette comparaison porte sur toute la landing candidate, y compris les chapitres Creative Editorial antérieurs au lot A; elle est fournie au propriétaire pour décision de recette, sans prétendre que le lot A seul cause ces écarts.

Dans le diagnostic séparé avec refus mémorisé, les scores de performance mobiles sont 93 (production) et 86 (candidat); LCP 2 674,15 ms et 3 819,68 ms respectivement. Les volumes réseau et la politique de consentement restent identiques aux mesures principales, les requêtes PostHog étant interceptées.

## Préversion, CI et état de livraison

- La PR [#909](https://github.com/Znybnl/growth/pull/909) reste ouverte et non fusionnée.
- Le commit applicatif local est `f952a1835ab3db1387249d2ec31cd6290bfdf290`.
- La préversion Vercel correspondant au SHA exact est [prête](https://okado-index-916q3v2mh-pierrehbrunelle-8100s-projects.vercel.app/), état **READY**. Une requête HTTP non authentifiée reçoit une redirection 302 vers l’authentification Vercel et l’en-tête `X-Robots-Tag: noindex`; la protection n’a pas été contournée. L’accès au HTML derrière la page d’authentification n’a donc pas été testé.
- Le déploiement de `main` réellement ciblé par la recette est `3fff179d2d28741913b9bbbbfc5442a2b4e85e5c`, en état READY/production. Le diff `3760f58..3fff179` ajoute cinq commits sans fichier de landing; la PR restait mergeable et ces changements n’ont pas été fusionnés dans sa branche.
- Le Quality Gate du commit applicatif est le run [#48969300120](https://github.com/Znybnl/growth/actions/runs/48969300120) — **réussi, 4/4 jobs** : landing, source/build web, identité PostHog/consentement, et contrôles visuels à 1280 px (dont les parcours mobiles/templates). Les [preuves visuelles CI](https://github.com/Znybnl/growth/actions/runs/48969300120/artifacts/16615112604) et l’[artefact navigateur landing](https://github.com/Znybnl/growth/actions/runs/48969300120/artifacts/16614777961) sont associés au run; les captures permanentes du lot A restent dans le dépôt.
- Les issues [#917](https://github.com/Znybnl/growth/issues/917), [#918](https://github.com/Znybnl/growth/issues/918), [#924](https://github.com/Znybnl/growth/issues/924) et [#925](https://github.com/Znybnl/growth/issues/925) sont toujours ouvertes.
- Aucun changement de production ni fusion n’a été déclenché. Les fichiers locaux non suivis préexistants n’ont pas été inclus.

## Écarts résiduels

- Les comparatifs restent disponibles dans le dépôt; la préversion Vercel est protégée par l’authentification et conserve `noindex`, ce qui limite l’inspection publique de son HTML.
- La baisse Lighthouse mobile face à la production est documentée avec les chiffres et les facteurs de transfert pour validation du propriétaire.
- La canonical servie derrière la protection n’a pas pu être inspectée sans accès authentifié. Aucun lien de contournement temporaire n’a été créé.

