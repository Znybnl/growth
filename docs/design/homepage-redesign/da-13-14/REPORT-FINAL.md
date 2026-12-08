# DA-13 / DA-14 — Rapport de recette finale

Ce rapport reflète la réception propriétaire de DA-13 et la dernière recette DA-14. L’arbre applicatif livré pour cette réception a été synchronisé avec `main` jusqu’au commit `4459ef22f2db4ef9dc86526d01e7da7b51af6a3c`.

## État de la livraison

- PR [#909](https://github.com/Znybnl/growth/pull/909) : ouverte et non fusionnée. Aucun déploiement de production n’a été déclenché par cette tâche.
- Le dernier arbre applicatif testé est `6da24f1da17a8edc8b56c911b36a79ebd0a6336f` ; il comprend les synchronisations main #957 et #965. Le commit `c3052a109870d03b2f5525b5f72d0f9e9c759cd6` corrige uniquement le runner DA-14. Le commit du présent compte rendu ne modifie que la documentation ; les checks requis seront relus sur son SHA exact après push.
- Les captures approuvées dans le dossier restent celles du build visuel `5227dd1`. DA-14 ne change pas la direction artistique ni la géométrie des chapitres. La galerie reflète maintenant aussi le modèle produit `Signature Glossy`, ajouté sur `main` après l’inventaire initial ; les nouvelles captures pleine page de Playwright ne sont pas utilisées comme preuves visuelles, car `content-visibility:auto` y laisse des sections hors écran en réserve.
- Production actuelle des projets `okado-index` et `growth` vérifiée via Vercel : commit `4459ef22f2db4ef9dc86526d01e7da7b51af6a3c`, déploiements READY. Il s’agit du déploiement automatique de main (#965), pas d’un déploiement déclenché par la PR #909.
- La PR #909 reste ouverte, sans fusion ni auto-merge. Aucun déploiement production n’a été déclenché par cette tâche.
- Les issues de réception prévues restent ouvertes. #914 a été clôturée par le propriétaire le 4 décembre après réception de DA-00 ; aucune issue n’a été clôturée automatiquement.

## Lot DA-13 — Finitions et cohérence responsive

- **DA-06, démonstration :** les six combinaisons restaurant, beauté et boutique × roue et ticket restent pilotables. La roue, le ticket à gratter, le résultat, la confirmation, l’e-mail simulé, le CTA et le redémarrage sont couverts. Aucun jeu réel, e-mail ou contact n’est créé.
- **DA-07, galerie :** les 40 modèles réels disponibles sont présentés (20 roues et 20 tickets), avec filtres, défilement et aperçus agrandis. `Signature Glossy` est rendu par le véritable composant produit après son ajout dans #955 ; les 39 autres modèles sont conservés. Le canevas sous la hauteur du jeu « Vert bouteille & rubans » utilise le vrai fond produit `#f5eddd` déclaré par le catalogue. Le remplissage blanc provenait du wrapper de capture ; il n’a pas été remplacé par une couleur inventée. Les cadrages validés restent inchangés.
- **DA-08, espace marchand :** les captures existantes et compositions mixtes sont conservées. VIS-25 montre le jeu et les commandes authentiques ; VIS-26 garde le nom du lot lisible ; VIS-27 conserve les vraies affiches ; Playfair Display, « Indicateurs illustratifs » et les améliorations VIS-28/29 sont présents.
- **DA-09, récompenses :** le visuel produit VIS-31 du coffret de soins, issu de la maquette D+ approuvée, et le cadrage mobile VIS-30 sont conservés. VIS-31 est une photographie éditoriale générée pour la maquette, sans marque ni attribution à un marchand réel. Les sélecteurs et compositions sont harmonisés ; `GiftSuggestions` et ses données ne changent pas.
- **DA-10 / issue #942, secteurs :** les visuels VIS-33/34/35 et destinations déjà disponibles sont intégrés. Le texte présente la visibilité locale et la découverte facultative de la fiche Google comme bénéfices. Un avis Google n’est une condition ni de participation ni de gain.
- **DA-11 / issue #943, rentabilité et tarifs :** `BreakEven`, ses formules, paramètres métier et quatre champs numériques sont conservés ; les quatre curseurs sont synchronisés avec les champs. Les prix proviennent de `LocalizedPrice` et conservent les montants localisés France et Canada.

## Recette fonctionnelle et technique

| Contrôle sur le candidat final | Résultat |
|---|---|
| `npm run lint` | Réussi, 0 erreur. Le lint de la web-app conserve 4 avertissements ESLint préexistants sur `window.location.assign`, hors fichiers modifiés. |
| `npm run build:landing` avec le fixture public de consentement | Réussi avec Next.js 16.4.6 ; TypeScript réussi, 75 routes statiques/prérendues. |
| `npm run build:web` après synchronisation avec `main` | Réussi ; TypeScript réussi, 104 routes. |
| `check:homepage-gallery` | Réussi : catalogue source cohérent, 40 modèles, 20 roues, 20 tickets, 4 729 580 octets d’aperçus. |
| `template-modal-catalog.spec.ts` | 1/1 réussi ; les 40 aperçus agrandis s’ouvrent, gardent le ratio mobile et rendent le focus à leur commande. |
| `homepage-final.spec.ts` et `mobile-performance.spec.ts`, quatre profils | 12/12 réussis sur desktop, tablette, mobile et petit mobile. Galerie 40 modèles, simulateur, axe-core, consentement, CTA analytique et qualité des miniatures vérifiés. Le build local utilisait uniquement `phc_consent_fixture`, comme la CI. |
| Suite E2E complète de la landing sur l’arbre applicatif `6da24f1` | 356 tests : 288 réussis, 68 skips attendus selon les profils, 0 échec ; 23 min 12 s. Les six combinaisons de démonstration, le parcours jusqu’au CTA, galerie et 40 modales, simulateur, navigation, consentement, SEO et DA-14 axe-core à quatre largeurs sont couverts. |
| E2E ciblés de la page / intégration ajoutée à main #965 | 3/3 tests Signature Glossy réussis ; les scénarios ciblés de la suite complète passent aussi. |

Le contrôle des miniatures teste le `currentSrc` au DPR mobile et la définition de l’aperçu agrandi. Les rapports Lighthouse ne bloquent que PostHog et Vercel Live ; les E2E valident séparément les consentements accepté/refusé, l’absence d’envoi après refus, la démonstration et les CTA. Aucun jeu réel, e-mail ou contact n’est créé.

## Captures et inspection

- [Captures pleine page, sections, consentement et manifeste approuvées](captures/da14-final-reviewed-5227dd1/) — 115 fichiers, 27 Mo. Les quatre planches de galerie à 20 roues et 20 tickets sont dans [`da-08-09/galerie`](../da-08-09/galerie/).
- [Dernières captures de sections du candidat `6da24f1`](captures/da14-final-candidate-6da24f1/) — huit PNG et manifeste, produits depuis le build de production local après défilement normal. Incluent Hero desktop/mobile, espace marchand tablette, galerie desktop/mobile, simulateur mobile, CTA final et consentement initial. Elles ont été inspectées ; les images et polices chargent, aucune erreur JavaScript n’est relevée, et la largeur du document reste celle du viewport. Le manifeste intercepte les destinations analytiques.
- [Douze états de démo à 390 px](captures/da14-final-reviewed-5227dd1/demo-states-390/) et [douze états à 320 px](captures/da14-final-reviewed-5227dd1/demo-states-320/) : confirmation et e-mail simulé pour les six combinaisons.
- [Comparatifs D+ / ancienne version / nouvelle version](COMPARATIFS.md).
- Le manifeste historique associe les captures pleine page au commit `5227dd1`. La dernière série DA-14 est rattachée au build applicatif `6da24f1` et documentée séparément ; elle confirme les sections principales après défilement normal sans prétendre remplacer les comparatifs historiques complets.
- Inspection visuelle des pleines pages desktop, tablette, 390 et 320 px : pas de débordement horizontal constaté ; l’espace marchand reste complet ; les curseurs et champs du simulateur sont visibles ; le téléphone de la démo conserve ses proportions et la galerie défile.

## Analytics, consentement et SEO

- Les E2E conservent les scénarios avec consentement accepté/refusé ; aucun nouveau champ personnel n’est collecté. La démonstration n’envoie pas ses valeurs de test.
- Production recontrôlée en lecture seule après le déploiement main `4459ef2` : `https://www.okado.app/` répond HTTP 200, sans `X-Robots-Tag`, avec canonical `https://www.okado.app`. `/robots.txt` et `/sitemap.xml` répondent 200 ; `/agences-voyages` répond 200, canonical correct et données structurées FAQPage présentes.
- Un ancien déploiement preview du build `5227dd1` avait été contrôlé en lecture seule avec `X-Robots-Tag: noindex` et une FAQPage à dix questions. Le preview du dernier commit est protégé par Vercel Authentication ; son en-tête ne peut pas être recontrôlé sans accès autorisé. Aucun lien de contournement n’a été créé.
- Le noindex des previews doit rester en place. L’indexabilité du prochain déploiement production devra être vérifiée après fusion et avant toute conclusion de publication ; aucun déploiement production n’a eu lieu dans cette tâche.

## DA-14 — Lighthouse : mesures historiques et campagne finale contrôlée

### Protocole reproductible

Les mesures locales consignées dans [le CSV des 60 passages](LIGHTHOUSE-LOCAL-RUNS.csv) sont historiques : le candidat de la comparaison finale correspond à l’arbre antérieur à l’intégration des commits main #957 et #965. Elles ne constituent donc pas des scores du dernier candidat `6da24f1`. Leur variabilité a motivé une campagne indépendante GitHub Actions, conformément au protocole approuvé.

- Lighthouse 13.4.1 ; Chrome 152.0.7977.65 ; Windows ; Node 24.15.0.
- Vrais builds `next build` servis par `next start`, worktrees indépendants et `npm ci` exécuté pour chaque lockfile. Les versions landing comparées sont Next 16.4.6, React et React DOM 19.2.4.
- Profil mobile : viewport 412 × 823, DPR 1,75, simulation réseau/CPU Lighthouse. Desktop : 1350 × 940, DPR 1, simulation desktop. Cache et stockage remis à zéro à chaque exécution ; premier chargement sans choix de consentement.
- Les deux cibles bloquent les mêmes hôtes externes (`eu.i.posthog.com`, `vercel.live`). Les rapports finaux ne contiennent que des requêtes vers les deux serveurs localhost. PostHog n’a donc pas envoyé d’événement pendant les mesures.
- Le premier passage mobile production de la série finale a donné 50 points et 4 893 ms de TBT ; il a été conservé comme le run 1, suivi immédiatement du candidat, puis des paires desktop. Aucun passage valide n’a été retiré des cinq runs.
- Les mesures locales ne simulent ni le CDN Vercel ni sa couche distante d’optimisation d’images. La production de ces séries était le build `bca3066`, désormais remplacé sur main par `4459ef2`.
- Les 20 rapports initiaux et les 60 rapports contrôlés restent locaux dans Downloads ; ils ne sont pas ajoutés au dépôt. Le CSV conservé ici consigne chaque score et métrique run par run. Les résultats restent utiles pour diagnostiquer la dispersion, pas pour déclarer la conformité du dernier arbre.

### Campagnes indépendantes GitHub Actions

Le run [#1456](https://github.com/Znybnl/growth/actions/runs/47928943257) avait compilé les builds et validé Chrome, puis Lighthouse avait échoué avec `Unable to connect to Chrome`. Il n’a produit aucun score exploitable. Une première reprise sur `80e9a98` avait ensuite terminé les 26 mesures, mais l’inspection de son artefact [#16164144108](https://github.com/Znybnl/growth/actions/runs/48052792098/artifacts/16164144108) a révélé que les trois motifs d’exclusion étaient envoyés à Lighthouse comme une seule chaîne CSV. Le snapshot officiel des options confirme que l’option tableau ne découpe pas une valeur contenant des virgules ([Lighthouse CLI flag snapshot](https://github.com/GoogleChrome/lighthouse/blob/main/cli/test/cli/__snapshots__/cli-flags-test.js.snap)). Cette première série est donc **remplacée et exclue des conclusions**, même si ses rapports ne montraient aucun transfert vers PostHog ou Vercel Live.

Le runner a été corrigé dans le commit `c3052a109870d03b2f5525b5f72d0f9e9c759cd6` : chaque motif passe désormais par un argument `--blocked-url-patterns` séparé. Le smoke local [#48059044847](https://github.com/Znybnl/growth/actions/runs/48059044847) a réussi avec Lighthouse 13.4.1 et un contrôle sentinelle : les quatre motifs sont conservés individuellement dans le rapport, la requête bloquée n’atteint pas le serveur (`0`), Chrome ne laisse aucun processus et son profil est supprimé. Scores smoke : Performance 100, Accessibilité 100, Bonnes pratiques 96, SEO 100 ; FCP 608 ms, LCP 755 ms, TBT 0 ms, CLS 0. Le scan de secrets a réussi avant l’upload de l’artefact [#16165124865](https://github.com/Znybnl/growth/actions/runs/48059044847/artifacts/16165124865).

La campagne finale [#48059699784](https://github.com/Znybnl/growth/actions/runs/48059699784) a réussi sur Ubuntu 24.04, Node 22.23.5, Chrome 152.0.7977.82 et Lighthouse 13.4.1. Elle compare les builds locaux exacts de la production `4459ef22f2db4ef9dc86526d01e7da7b51af6a3c` et du candidat `6da24f1da17a8edc8b56c911b36a79ebd0a6336f` : `npm ci` avec caches séparés vierges, builds Next frais sans cache, cinq passages alternés par cible et profil, et trois diagnostics de refus de consentement par cible. Les 26 rapports conservent exactement les trois motifs indépendants ; aucun rapport ne contient de requête PostHog ou Vercel Live. Le premier passage est une visite sans décision de consentement ; les diagnostics séparés confirment le cookie synthétique de refus, l’interface masquée et les requêtes analytiques bloquées. Aucun build, test ou capture ne s’est chevauché.

L’artefact final [#16167596813](https://github.com/Znybnl/growth/actions/runs/48059699784/artifacts/16167596813) contient les 26 JSON Lighthouse, leurs traces et journaux DevTools, le CSV, le résumé, le protocole et les journaux des serveurs. Le scan de secrets a réussi sur 106 fichiers (124 879 528 octets) avant l’upload. Les 26 contrôles de cycle de vie confirment Chrome arrêté, profil supprimé, zéro processus résiduel. Cette campagne est la référence DA-14 pour le candidat final.

### Analyse des vingt rapports initiaux du 7 décembre

Les 20 fichiers JSON initiaux ont été relus sans les modifier : cinq passages sur `www.okado.app` et cinq sur le déploiement Preview, pour chacun des profils mobile et desktop. Ils ne constituent pas une comparaison contrôlée : la préversion charge Vercel Live, les deux cibles n’ont pas les mêmes requêtes tierces, et la dispersion Performance/TBT est importante. Un contrôle des objets JSON n’a relevé aucun champ d’authentification, secret ou jeton, ni valeur ressemblant à un secret. Les URL contiennent des paramètres d’images Next (`url`, `w`, `q`) et des identifiants publics de déploiement ; les rapports bruts restent hors du dépôt.

| Cible | Profil | Performance (médiane, plage) | Accessibilité | Bonnes pratiques | SEO | LCP (médiane) | TBT (médiane, plage) | CLS |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Production | Mobile | 79 (71–94) | 100 | 100 | 100 | 2,279 s | 700 ms (240–1 258) | 0 |
| Préversion | Mobile | 78 (62–89) | 100 | 77 | 69 | 3,105 s | 634 ms (283–1 823) | 0 |
| Production | Desktop | 99 (88–99) | 100 | 100 | 100 | 524 ms | 119 ms (85–299) | 0 |
| Préversion | Desktop | 90 (77–100) | 100 | 77 | 69 | 713 ms | 246 ms (0–492) | 0–0,0001 |

L’élément LCP est stable au sein de chaque groupe : le paragraphe de consentement analytique sur la production mobile, le titre H1 sur la production desktop et l’affiche du Hero sur les deux profils Preview. Les audits `lcp-breakdown-insight` donnent des durées de sous-parties allant de dizaines à centaines de millisecondes, mais leur somme ne correspond pas au LCP mesuré dans plusieurs JSON. Ces sous-parties ne sont donc pas utilisées comme attribution causale. Elles indiquent néanmoins que le TTFB n’est pas dominant dans ces runs ; les délais de rendu sont récurrents. L’image LCP du Hero avait un délai de découverte faible et une durée de transfert courte dans les traces Preview.

Le travail du thread principal reflète une page applicative lourde, pas un composant nommé avec certitude : en mobile, les médianes de Script Evaluation / Style & Layout / Other étaient 1 070 / 781 / 800 ms en production, contre 778 / 1 469 / 820 ms sur la préversion. En desktop : 408 / 267 / 252 ms en production, contre 315 / 717 / 326 ms en préversion. Lighthouse a attribué les longues tâches au document Okado ou à des scripts Next, avec des tâches « Unattributable » ; le plus long échantillon attribué au document atteignait 673 ms en production mobile et 1 198 ms en Preview mobile. Les JSON ne relient pas ces tâches à `DemoExplorer`, `LandingDemo`, `TemplateGallery`, `GiftSuggestions` ou `BreakEven` individuellement ; aucune de ces frontières n’est ciblée sur cette seule base.

Les autres constats des audits initiaux :

- **Bonnes pratiques à 77 sur les dix runs Preview :** exactement deux audits échouent à chaque fois. `third-party-cookies` trouve un cookie créé par l’instrumentation de commentaires Vercel Live ; `inspector-issues` signale un problème Chrome de type Cookie lié au script de feedback `vercel.live`. Ces deux constats sont absents des dix rapports de production, tous à 100. Le score 77 vient donc de la couche de preview, pas du code Okado. Vercel Authentication et le noindex Preview sont restés actifs.
- **SEO à 69 sur Preview :** attendu avec le `noindex` de la préversion ; les dix audits SEO de production sont à 100. Aucun changement de robots ou de métadonnées n’est indiqué par ces scores.
- **Services tiers :** PostHog apparaît dans un seul petit transfert par passage de production (environ 1,4 Ko cumulés sur les cinq rapports d’un profil), sans échec Cookie ni effet sur Bonnes pratiques. Vercel Live apparaît seulement en Preview ; le desktop Preview a également transféré environ 324 Ko de ressources Vercel Live sur cinq passages. Les runs contrôlés suivants ont bloqué ces deux hôtes de manière identique et n’ont pas produit d’événements PostHog.
- **Images :** l’audit d’images estimait environ 70 Ko d’économies en Preview mobile et 33 Ko en desktop. Les trois cibles principales en mobile étaient une capture téléphone de 365×600 rendue en 233×292, une composition commerciale de 750×464 rendue en 372×248 et l’écran du téléphone Hero de 320×693 rendu en 135×292. En desktop, les estimations restantes portaient surtout sur la composition commerciale et deux petites captures de l’éditeur. Aucun gain d’image n’était signalé par l’audit sur les rapports de production. Les sondes de navigation normale et de galerie ont ensuite confirmé les tailles réellement choisies, sans requête `w=3840` ; les tailles `sizes` de galerie ont été corrigées et les visuels VIS-11 / VIS-30 à VIS-35 sont servis en variantes responsives.
- **CSS, JavaScript et polices :** l’audit estimait jusqu’à environ 37 Ko de CSS bloquant et 300 ms sur Preview mobile. Le JavaScript inutilisé représentait environ 22 Ko estimés en Preview et 70–81 Ko en production ; ces économies théoriques n’identifient pas un composant sans analyse de bundle attribuable. Aucun audit de police ne signalait de problème de `font-display`. Playfair Display a depuis été convertie du TTF 123 240 octets au WOFF2 42 532 octets (−65 %).

La lecture du score 77 et du SEO 69 ne justifie donc aucun changement produit. Le point de performance lié au code est le coût du thread principal et du rendu ; les mesures locales contrôlées et les gains mesurés après optimisation sont présentés ci-dessous.

### Diagnostic et optimisations mesurées

- **Images de galerie :** le `sizes` initial surestimait la largeur des 39 cartes d’origine sur mobile. Les tailles de slot ont été basées sur le rendu mesuré (158, 174 ou 182 px). En navigation normale, ces cartes sélectionnent `w=320` à 320/412 px, `w=384` à 390 px, et `w=256` à 768/1440 px. Aucun transfert ne choisit `w=3840` ; cette valeur n’apparaissait que dans l’attribut `src` de secours et dans l’ancien script de capture. Le poids cumulé de ces 39 aperçus baisse d’environ 58 % à 320 et 412 px, 47 % à 390 px, 26 % à 768 px ; il était déjà dimensionné correctement à 1440 px. Le 40ᵉ modèle ajouté par le produit est un rendu mobile réel de 780 × 1688 px ; il est inclus dans la génération et les tests d’agrandissement.
- **Récompenses et secteurs :** les six visuels mobiles VIS-30 à VIS-35 passent par les variantes Next responsives avec `sizes` adapté et qualité 82 ; les fichiers sources et compositions restent inchangés. À 412 px / DPR 1,75, leur transfert cumulé passe d’environ 783 Ko à 89 Ko (−89 %). VIS-11 mobile est également servie avec une taille responsive.
- **Police :** Playfair Display conserve le même fichier de police et ses glyphes ; le TTF de 123 240 octets est livré en WOFF2 de 42 532 octets (−65 %).
- **Sections hors écran :** `content-visibility:auto` est appliqué aux chapitres mesurés. Les valeurs de `contain-intrinsic-block-size` ont été recalculées en taille de contenu, padding et bordures exclus. À 320, 390, 412 et 768 px, les réservations reproduisent les hauteurs développées ; à 1440 px l’écart maximal mesuré est de 2 px. CLS demeure à 0. Les interactions E2E font apparaître les sections en défilement normal.
- **Coût de rendu :** dans la série optimisée à 39 modèles, la médiane Style/Layout du candidat était 586 ms mobile et 272 ms desktop, contre 748 ms et 813 ms avant optimisation (−22 % et −67 %). L’arbre final contient 40 aperçus. La série finale retrouve de fortes tâches « Other » et des tâches longues non attribuées sur les deux cibles ; leur dispersion empêche de les affecter avec confiance à une partie du site.

### Résultats avant / après optimisation du candidat

| Profil | Candidat initial `5227dd1` : Performance | LCP | TBT | Style/Layout | Transfert total | Candidat optimisé `ed7b5cf` : Performance | LCP | TBT | Style/Layout | Transfert total |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Mobile | 79 (54–83) | 4 500 ms | 267 ms | 748 ms | 585 566 o | 82 (57–85) | 4 324 ms | 183 ms | 586 ms | 551 050 o |
| Desktop | 68 (67–99) | 988 ms | 620 ms | 813 ms | 615 307 o | 76 (72–99) | 1 020 ms | 497 ms | 272 ms | 601 759 o |

Les octets transférés sont réduits de 6 % en mobile et 2 % en desktop par rapport au candidat avant optimisation. Le TBT et le score médians s’améliorent en mobile ; le Style/Layout s’améliore nettement aux deux profils. Le LCP mobile s’améliore de 176 ms. Le LCP desktop augmente de 32 ms et reste sous 1,1 s. La médiane TBT desktop demeure élevée et instable.

Ces résultats sont ceux du candidat optimisé `ed7b5cf`, avant l’ajout au catalogue de `Signature Glossy` sur la branche synchronisée avec `main`. Ils restent utiles pour isoler les gains des optimisations DA-14 ; ils ne décrivent pas le candidat actuel.

### Comparaison locale historique production / candidat — arbres antérieurs

Les chiffres sont des médianes de cinq exécutions, avec leur étendue. Temps en millisecondes, transfert en octets.

| Cible | Profil | Performance | Accessibilité | Bonnes pratiques | SEO local | FCP | LCP | TBT | CLS | Transfert total |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Production historique `bca3066` · local | Mobile | 53 (49–72) | 100 | 100 | 100 | 1 474 | 4 447 | 2 668 (582–4 893) | 0 | 378 089 |
| Candidat historique `49832e6` · 40 modèles | Mobile | 52 (47–71) | 100 | 100 | 100 | 1 246 | 4 941 | 2 263 (466–4 941) | 0 | 551 237 |
| Production historique `bca3066` · local | Desktop | 96 (70–99) | 100 | 100 | 100 | 393 | 952 | 117 (40–695) | 0–0,0008 | 455 631 |
| Candidat historique `49832e6` · 40 modèles | Desktop | 78 (68–99) | 100 | 100 | 100 | 325 | 1 090 | 454 (13–750) | 0 | 601 946 |

Ces scores appartiennent aux anciens arbres mesurés et ne valident pas le candidat `6da24f1`. Ils montrent que les objectifs #954 n’étaient pas atteints à cette date : Performance médiane 52/90 mobile et 78/95 desktop ; LCP mobile 4,94 s / 2,5 s ; TBT médian supérieur à 300 ms sur les deux profils. Le score SEO local à 100 ne valide pas l’indexabilité d’un déploiement Vercel.

Par rapport à la production dans cette série, le candidat mesure −1 point de Performance et +494 ms de LCP mobile ; −18 points et +138 ms de LCP desktop. Le transfert total est supérieur de 46 % mobile et de 32 % desktop. Le TBT médian est inférieur de 405 ms en mobile et supérieur de 337 ms en desktop. Cette comparaison reste locale, pas une mesure terrain ou Vercel.

Le LCP mobile est le paragraphe de consentement PostHog dans les cinq rapports de chaque cible ; il l’est aussi en desktop sur la production. Sur le candidat desktop, l’affiche du Hero est l’élément LCP. Le délai de rendu de cet élément atteint une médiane d’environ 1,42 s dans les deux cas desktop. Les plus longues tâches non attribuées atteignent 3,21 s en production mobile, 2,70 s en candidat mobile et 655 ms en candidat desktop. Le code et l’apparence de consentement ne sont pas masqués pour atteindre les seuils.

La série finale locale de ces anciens arbres était nettement plus dispersée que la précédente : le même build production `bca3066` passe de 87 points et 180 ms de TBT mobile médians dans la série optimisée précédente à 53 points et 2 668 ms ici. Ces mesures locales anciennes sont conservées sans sélection des meilleurs runs ; elles ne sont pas utilisées pour juger le candidat actuel.

### Comparaison contrôlée finale — production `4459ef2` / candidat `6da24f1`

Médianes de cinq passages et étendue observée. Temps en millisecondes ; transfert en octets. Les quatre métriques de catégorie sont les scores Lighthouse locaux. Le score SEO local ne remplace pas le contrôle d’indexabilité HTTP : le `noindex` des previews reste volontaire.

| Cible | Profil | Performance | Accessibilité | Bonnes pratiques | SEO local | LCP | TBT | CLS | Transfert total |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Production `4459ef2` | Mobile | 87 (86–89) | 100 | 100 | 100 | 3 626,62 (3 485,90–3 676,83) | 192,5 (164–211) | 0 | 381 911 |
| Candidat `6da24f1` | Mobile | 81 (81–83) | 100 | 100 | 100 | 4 475,00 (4 425,66–4 503,55) | 194,5 (146,5–218,5) | 0 | 554 930 (554 930–554 933) |
| Production `4459ef2` | Desktop | 100 (99–100) | 100 | 100 | 100 | 821,64 (788,84–925,38) | 11 (0–31) | 0 | 485 581 (485 581–485 587) |
| Candidat `6da24f1` | Desktop | 100 (99–100) | 100 | 100 | 100 | 770,85 (752,01–936,66) | 0 (0–10) | 0 | 605 639 (605 639–605 642) |

**Écart mobile significatif :** le candidat perd 6 points de Performance (plages sans recouvrement), son LCP médian augmente de 848 ms (+23,4 %) et le transfert augmente de 173 019 octets (+45,3 %). Le TBT médian diffère de 2 ms et les deux CLS restent à zéro. La série séparée avec refus de consentement confirme une performance mobile médiane de 85 sur production et 83 sur candidat ; elle n’est pas mélangée à la série principale et ne remplace pas le premier affichage sans choix.

**Desktop :** le score médian reste à 100 des deux côtés (plages 99–100). Le LCP médian du candidat s’améliore de 51 ms et le TBT baisse de 11 ms, tandis que le transfert augmente de 120 058 octets (+24,7 %). Accessibilité, bonnes pratiques, SEO local et CLS restent identiques. Les résultats mobiles ne doivent donc pas être masqués par le score desktop.

La campagne est reproductible et valide techniquement, mais révèle une régression mobile notable, sans établir à elle seule une cause attribuable à un composant précis. Elle ne justifie pas une nouvelle refonte éditoriale ; une optimisation ciblée et un nouveau benchmark contrôlé sont nécessaires avant de recommander la fusion. L’accès protégé à la preview ne change pas la validité des mesures locales ; aucun score SEO de la preview noindex n’est présenté comme un score de production.

### Vercel, SEO et limites restantes

Les déploiements de production `okado-index` et `growth` sont READY sur `4459ef2`. La préversion du commit final reste protégée par Vercel Authentication. Aucun bypass ni lien temporaire de partage n’a été créé. L’en-tête `X-Robots-Tag: noindex` a été confirmé sur une preview précédente ; il n’a pas pu être relu sur le déploiement exact final sans accès autorisé. Les tests applicatifs de robots/métadonnées passent et la production actuelle est indexable. Aucune mesure Lighthouse Vercel du candidat final n’a été obtenue.

Les captures automatiques Playwright `fullPage` ne sont pas présentées comme des preuves visuelles : `content-visibility:auto` reporte le rendu des chapitres hors écran et le screenshot pleine page ne simule pas un défilement. Les tests fonctionnels traversent ces chapitres ; les captures visuelles précédemment approuvées restent la référence, sans duplication inutile.

**Recommandation DA-14 : ne pas proposer la PR #909 à la fusion à ce stade.** La recette fonctionnelle et CI est réussie, mais la comparaison contrôlée du candidat final établit une régression mobile mesurable : −6 points de Performance, LCP +23,4 %, transfert +45,3 %. Ces écarts sont significatifs dans les cinq passages observés ; le desktop conserve son score médian et améliore le LCP, tout en transférant davantage. Les objectifs #954 ne sont pas atteints sur la mesure mobile. Garder la PR ouverte et sans auto-merge ; traiter le poids et le rendu mobile dans un changement ciblé, puis refaire une comparaison identique. Aucune refonte graphique ou éditoriale n’est proposée ici. La décision de publication reste à valider par le propriétaire.

## CI, issues et retour arrière

- Le Quality Gate #1465 a réussi ses quatre jobs sur le commit du runner `c3052a109870d03b2f5525b5f72d0f9e9c759cd6`. Le commit rapport `11041b1de8d888beb7344fe90ddbd76d76dd639a` a lui aussi réussi le Quality Gate #1466 (4/4) ; ses previews [growth](https://growth-48y8ux45r-pierrehbrunelle-8100s-projects.vercel.app/) et [okado-index](https://okado-index-9wsir2qqn-pierrehbrunelle-8100s-projects.vercel.app/) sont READY sur ce SHA. Le statut des checks et la preview du head courant sont actualisés dans la description de la PR #909. Vérifier les checks du SHA exact après chaque push avant toute validation.
- Les issues #916, #917, #918, #924, #925, #942, #943, #952, #953 et #954 restent ouvertes. #916 demeure séparée dans la PR #944 ; l’audit npm reste actif, DOMPurify reste sur le correctif déjà présent dans main et PostHog n’a pas été mis à jour.

### Réception séparée de la PR #944 / issue #916

- La PR [#944](https://github.com/Znybnl/growth/pull/944) reste ouverte et non fusionnée. Son head `872953fa966d557208d9f3fc20ead345f0fba924` est basé sur main `4459ef2`, sans conflit ; `package-lock.json` reste identique à main.
- Tests du garde-fou d’audit npm : 12/12 réussis. Les audits à cache vierge et cache restauré concordent pour production et dépendances complètes ; `check:dependencies` et `check:dependencies:all` ne relèvent aucune vulnérabilité. PostHog demeure en 1.438.11, DOMPurify en 3.5.1 ; aucun override n’a été ajouté et les audits restent actifs.
- Le Quality Gate #1463 a réussi 4/4 sur le head #944 (`48046735583`) ; les deux previews Vercel sont vertes. Les avis Picomatch GHSA-fc5q-39xc-vjpf et deepmerge GHSA-gcqx-w48m-w2h4 ont été retirés par leurs éditeurs ([Picomatch](https://github.com/advisories/GHSA-fc5q-39xc-vjpf), [deepmerge](https://github.com/advisories/GHSA-gcqx-w48m-w2h4)).
- **Recommandation séparée :** la réception technique de #944 est satisfaisante. Son merge reste différé selon l’arbitrage du propriétaire ; le merge déclencherait les déploiements Vercel des projets growth et okado-index. Aucun merge ni changement de dépendance n’a été fait.

- Retour arrière : après validation propriétaire et fusion, annuler l’intégralité de la PR #909 par revert du squash/merge commit complet, ou de tous ses commits en ordre inverse. Vérifier le rollback avec lint, build, recette ciblée et préversion avant tout déploiement. La PR #909 n’a pas été fusionnée et cette tâche n’a déclenché aucun déploiement de production.
