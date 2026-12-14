# Recette du Hero Creative Editorial

Date : 11 décembre 2026

PR : [#909](https://github.com/Znybnl/growth/pull/909), laissée ouverte et non fusionnée.

Commit de l’application mesuré par Lighthouse : `3521fef8cfefd24127ec472e2e5276d9911ff757`. Les commits suivants alignent les assertions E2E et ajoutent ce rapport; ils ne changent pas le rendu applicatif ni les ressources mesurées.

## Résultat

Le Hero reprend la direction Creative Editorial et la palette fournie : violet Okado `#6C00F6`, prune `#211326`, blanc chaud `#FAF7F2`, lilas `#CBB5FA`, vert acidulé `#DFFF65` et violet profond `#49128C`. La photographie éditoriale utilise des variantes desktop et mobile. La variante mobile a été ramenée de 1152 × 941 px / 182 758 octets à 768 × 627 px / 61 376 octets (−66,4 %), sans recadrage. Manrope est chargée localement et limitée au Hero; les typographies des autres chapitres restent inchangées.

Le titre, les CTA, les éléments de réassurance et les transitions s’adaptent aux formats desktop, tablette et mobile. La destination et le tracking du CTA principal restent inchangés. Le CTA secondaire mène à `#fonctionnement` et émet `explore_product` à l’emplacement `hero`. Aucun changement n’a été apporté aux autres chapitres de la page.

## Correction finale du masque et du halo — 12 décembre 2026

Commit applicatif testé et capturé : `a43525c4c47a5fc44eee9830b3bfc75790c7ac55`.

La recette du 12 décembre a remplacé le masque SVG opaque par un `clipPath` SVG fermé, en `objectBoundingBox`, appliqué au conteneur de la photographie. La forme Bézier conserve le bord gauche asymétrique et les courbes organiques en haut et en bas; le bord droit reste vertical, sans rayon, et rejoint le bord de l’écran. Le halo est une ellipse SVG indépendante, entièrement arrondie et empilée derrière la photographie. Le titre, les CTA, la navigation, la palette, le tracking et les autres sections n’ont pas été modifiés.

- [Comparatif avant / maquette approuvée / après la correction](captures/comparison-hero-mask-desktop.png)
- [Avant, 1440 × 900](captures/after-hero-1440x900.png) — rendu du commit `d2b2971`, avant la correction du masque.
- [Maquette approuvée](reference/creative-editorial-target.png)
- [Après, 1440 × 900](captures/mask-fix-hero-1440x900.png)
- Captures après correction : [1920 × 1080](captures/mask-fix-hero-1920x1080.png), [1440 × 900](captures/mask-fix-hero-1440x900.png), [1280 × 720](captures/mask-fix-hero-1280x720.png), [1280 × 600](captures/mask-fix-hero-1280x600.png), [1152 × 900](captures/mask-fix-hero-1152x900.png), [1024 × 900](captures/mask-fix-hero-1024x900.png), [768 × 1024](captures/mask-fix-hero-768x1024.png), [390 × 844](captures/mask-fix-hero-390x844.png), [320 × 844](captures/mask-fix-hero-320x844.png).

La recette finale a réussi : lint et build de `@okado/landing-page`; E2E ciblés Chromium **3/3**, dont axe-core, avec vérification des neuf formats ci-dessus; smoke Playwright du masque dans Chromium, Firefox et WebKit, **27/27** contrôles réussis. Chaque moteur a chargé la photographie, confirmé le `clipPath` `objectBoundingBox`, vérifié le rayon nul, le bord droit à la largeur du viewport, l’absence de débordement horizontal et la position du titre sous l’en-tête.

## Comparatifs et captures

- [Comparatif desktop avant / référence / après](captures/comparison-hero-desktop.png)
- [Comparatif mobile avant / après](captures/comparison-hero-mobile.png) — le panneau avant est en 320 × 740 et le panneau après en 320 × 844; les hauteurs sont indiquées dans l’image.
- [Référence approuvée](reference/creative-editorial-target.png)

Captures après modification : [1920 × 1080](captures/after-hero-1920x1080.png), [1440 × 900](captures/after-hero-1440x900.png), [1280 × 720](captures/after-hero-1280x720.png), [1280 × 600](captures/after-hero-1280x600.png), [1024 × 900](captures/after-hero-1024x900.png), [768 × 1024](captures/after-hero-768x1024.png), [390 × 844](captures/after-hero-390x844.png), [320 × 844](captures/after-hero-320x844.png). Captures de référence avant : [1440 × 900](captures/before-hero-1440x900.png), [320 × 740](captures/before-hero-320x740.png).

## Vérifications

| Vérification | Résultat |
|---|---|
| Lint landing | Réussi après actualisation des tests E2E (`npm run lint --workspace=@okado/landing-page`) |
| Build landing | Réussi sur le commit applicatif mesuré avec clé PostHog synthétique réservée au build/test local; le contrôle CI de build du commit suivant a aussi réussi |
| E2E Header, Hero, menu mobile et axe-core | Réussi, 3/3 après remplacement des assertions liées à l’ancien Hero; largeurs 1920, 1440, 1280, 1024, 768, 390 et 320 px |
| E2E espace marchand et récompenses | Réussi, 1/1 sur les points de rupture 1920 à 320 px; ressources, données, absence de débordement et consentement refusé vérifiés |
| E2E accueil et site-refresh | Réussi, 5/5; axe-core et responsive inclus |
| E2E CTA et consentement | Réussi, 3/3, avec interception des requêtes analytiques; attribution UTM conservée, aucune donnée personnelle ajoutée |
| E2E responsive de la démonstration | Réussi, 1/1, aux largeurs 320, 390, 768, 1280 et 1440 px |
| Préversion | HTTP 200; Hero attendu; `X-Robots-Tag: noindex` présent, conformément à la politique de prévisualisation |
| Quality Gate GitHub | Tous les jobs requis réussis sur le commit `80d7e6192aadf1340e8711a3bb72d1096f85be51` : landing, build source/web, PostHog/consentement et contrôles visuels. [Run #48866685886](https://github.com/Znybnl/growth/actions/runs/48866685886). Le commit documentation `df4af8edf36baef7508c3c46427a94b249228a54` a également passé les quatre jobs requis. [Run #48871094161](https://github.com/Znybnl/growth/actions/runs/48871094161) |
| Scénarios E2E visuels web en CI | 195/195 réussis : 133 à 1280 px, 6 mobiles, 49 templates saisonniers, 4 parcours Halloween/grattage et 3 parcours affiliation |

Le premier Quality Gate a révélé des assertions E2E obsolètes : il attendait une seconde image, Playfair Display et l’ancien visuel de jeu. Les assertions ont été remises en cohérence avec le Hero Creative Editorial (une photo éditoriale, Manrope, conditions d’essai et cadrage sans superposition). Le run de reprise [#48866685886](https://github.com/Znybnl/growth/actions/runs/48866685886) est entièrement vert sur `80d7e6192aadf1340e8711a3bb72d1096f85be51`. Le commit documentation `df4af8edf36baef7508c3c46427a94b249228a54` a ensuite passé les quatre jobs requis dans le run [#48871094161](https://github.com/Znybnl/growth/actions/runs/48871094161); il ne modifie ni l’application ni les tests.

## Lighthouse comparatif

Le premier comparatif sur `8e5479f` (run [#48857130762](https://github.com/Znybnl/growth/actions/runs/48857130762)) a révélé un surcoût mobile de l’image du Hero : performance médiane 83 contre 94 en production, LCP 4 368 ms contre 2 659 ms, transfert 724 Ko contre 382 Ko. La trace désignait l’image du Hero, téléchargée à 183 Ko pour un rendu proche de 412 × 349 px. La ressource mobile a été réduite, puis le benchmark relancé sur `3521fef`.

Le run final DA-14 [#48862904236](https://github.com/Znybnl/growth/actions/runs/48862904236) utilise cinq passages alternés par cible et profil, avec environnements de build/caches isolés : Node 22.23.5, Chrome for Testing 152.0.7977.82, Lighthouse 13.4.1 et Ubuntu 24.04. Aucun choix de consentement n’a été effectué dans la série principale. Les destinations PostHog et Vercel Live ont été bloquées de manière identique pour les deux cibles. Un diagnostic séparé de trois passages a vérifié le cookie de refus et le blocage des requêtes analytiques. [Rapports et traces](https://github.com/Znybnl/growth/actions/runs/48862904236/artifacts/16563003367).

| Cible | Profil | Performance | Accessibilité | Bonnes pratiques | SEO Lighthouse | LCP médian | TBT médian | CLS | Transfert |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Production (`3760f58`) | Mobile | 95 (94–95) | 100 | 100 | 100 | 2 849,93 ms | 112,5 ms | 0 | 382 320 o |
| Candidat (`3521fef`) | Mobile | 88 (88–93) | 100 | 100 | 100 | 3 811,88 ms (3 095,55–3 837,92) | 89,54 ms | 0 | 602 446 o |
| Production (`3760f58`) | Desktop | 100 | 100 | 100 | 100 | 629,03 ms | 0 ms | 0 | 485 971 o |
| Candidat (`3521fef`) | Desktop | 100 (99–100) | 100 | 100 | 100 | 790,83 ms (788,36–832,24) | 0 ms (0–7,5) | 0 | 612 472 o |

La réduction de l’image a économisé environ 121 Ko sur son transfert mobile et amélioré le LCP du premier candidat de 556 ms; la performance mobile est passée de 83 à 88. Il reste toutefois, face à la production, un écart mobile de −7 points, +961,95 ms de LCP (+33,8 %) et +220 126 octets transférés (+57,6 %). Sur desktop, le score reste à 100; le LCP augmente de 161,8 ms (+25,7 %) et le transfert de 126 501 octets (+26,0 %). Face au candidat précédent de la PR (`f9d456a`, 90 points, 3 483 ms, 539 236 octets sur mobile), le Hero final mesure −2 points, +328,9 ms de LCP (+9,4 %) et +63 210 octets (+11,7 %). Ces écarts résiduels sont conservés dans le compte rendu pour arbitrage propriétaire.

Le diagnostic séparé après refus de consentement a obtenu un score mobile de 88 sur le candidat; le cookie de refus était stocké, l’interface de consentement masquée et les requêtes analytiques bloquées. Le rapport de scan des preuves a contrôlé 106 fichiers (~120 Mo) sans contenu ressemblant à des identifiants. Le score SEO Lighthouse à 100 ne prouve pas l’indexabilité : `noindex` est volontaire sur la préversion; la canonical pointe vers `https://www.okado.app`.

## Préversion et état de livraison

La préversion correspondant au commit de correction des tests, déploiement READY, est [le site Okado](https://okado-index-p7q4ol5tr-pierrehbrunelle-8100s-projects.vercel.app/). Contrôle externe : HTTP 200, contenu du nouveau Hero présent, canonical vers `https://www.okado.app`, et en-tête `X-Robots-Tag: noindex` présent.

- Aucun déploiement de production ni merge n’a été déclenché.
- Aucun défaut fonctionnel bloquant du Hero n’a été identifié dans les scénarios terminés.
- La PR #909 reste ouverte et attend la validation propriétaire.
- La publication ne doit pas s’appuyer sur les captures antérieures comme preuves du commit actuel; les comparatifs joints sont les captures du Hero Creative Editorial réalisé le 11 décembre.
