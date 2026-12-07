# DA-13 / DA-14 — Rapport de recette finale

Ce rapport reflète la réception propriétaire de DA-13 et la dernière recette DA-14, après synchronisation de la branche avec `main` au commit `bca3066`.

## État de la livraison

- PR [#909](https://github.com/Znybnl/growth/pull/909) : ouverte et non fusionnée. Aucun déploiement de production n’a été déclenché.
- Le SHA complet du head final de la PR #909 et le Quality Gate correspondant sont référencés dans la description de la PR. Le dernier échantillon Lighthouse a été exécuté sur le même arbre applicatif que ce head ; la mise à jour de ce rapport ne modifie pas l’application.
- Les captures approuvées dans le dossier restent celles du build visuel `5227dd1`. DA-14 ne change pas la direction artistique ni la géométrie des chapitres. La galerie reflète maintenant aussi le modèle produit `Signature Glossy`, ajouté sur `main` après l’inventaire initial ; les nouvelles captures pleine page de Playwright ne sont pas utilisées comme preuves visuelles, car `content-visibility:auto` y laisse des sections hors écran en réserve.
- Production actuelle vérifiée via Vercel : commit `bca3066ea282fdba186fff7c07a8be5c756df62b`, déploiement READY. La préversion du commit final est indiquée dans la description de la PR ; elle reste protégée par Vercel Authentication.
- La PR #909 reste ouverte, sans fusion ni auto-merge. Aucun déploiement production n’a été déclenché.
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
| `npm run build:landing` avec le fixture public de consentement | Réussi avec Next.js 16.4.6 ; TypeScript réussi, 74 routes statiques/prérendues. |
| `npm run build:web` après synchronisation avec `main` | Réussi ; TypeScript réussi, 104 routes. |
| `check:homepage-gallery` | Réussi : catalogue source cohérent, 40 modèles, 20 roues, 20 tickets, 4 729 580 octets d’aperçus. |
| `template-modal-catalog.spec.ts` | 1/1 réussi ; les 40 aperçus agrandis s’ouvrent, gardent le ratio mobile et rendent le focus à leur commande. |
| `homepage-final.spec.ts` et `mobile-performance.spec.ts`, quatre profils | 12/12 réussis sur desktop, tablette, mobile et petit mobile. Galerie 40 modèles, simulateur, axe-core, consentement, CTA analytique et qualité des miniatures vérifiés. Le build local utilisait uniquement `phc_consent_fixture`, comme la CI. |
| Suite E2E complète de la landing, run antérieur sur `5227dd1` avant l’ajout produit de `Signature Glossy` | 276 réussis, 68 skips prévus par profil, 0 échec ; 35 min 30 s. Cette suite est conservée comme preuve du build antérieur, pas présentée comme un run du dernier arbre. |

Le contrôle des miniatures teste le `currentSrc` au DPR mobile et la définition de l’aperçu agrandi. Les rapports Lighthouse ne bloquent que PostHog et Vercel Live ; les E2E valident séparément les consentements accepté/refusé, l’absence d’envoi après refus, la démonstration et les CTA. Aucun jeu réel, e-mail ou contact n’est créé.

## Captures et inspection

- [Captures pleine page, sections, consentement et manifeste](captures/da14-final-reviewed-5227dd1/) — 115 fichiers, 27 Mo. Les quatre nouvelles planches de galerie à 20 roues et 20 tickets sont dans [`da-08-09/galerie`](../da-08-09/galerie/).
- [Douze états de démo à 390 px](captures/da14-final-reviewed-5227dd1/demo-states-390/) et [douze états à 320 px](captures/da14-final-reviewed-5227dd1/demo-states-320/) : confirmation et e-mail simulé pour les six combinaisons.
- [Comparatifs D+ / ancienne version / nouvelle version](COMPARATIFS.md).
- Le manifeste associe les captures au commit `5227dd1`, sans erreur JavaScript. Aux huit largeurs 1920, 1440, 1280×720, 1280×600, 1024, 768, 390 et 320 px, les 64 images observées sont chargées, Inter et Playfair Display sont chargées, et `scrollWidth` est égal à la largeur du viewport. Les consentements accepter/refuser ont également été capturés.
- Inspection visuelle des pleines pages desktop, tablette, 390 et 320 px : pas de débordement horizontal constaté ; l’espace marchand reste complet ; les curseurs et champs du simulateur sont visibles ; le téléphone de la démo conserve ses proportions et la galerie défile.

## Analytics, consentement et SEO

- Les E2E conservent les scénarios avec consentement accepté/refusé ; aucun nouveau champ personnel n’est collecté. La démonstration n’envoie pas ses valeurs de test.
- Production recontrôlée en lecture seule après le déploiement `bca3066` : HTTP 200, aucun en-tête `X-Robots-Tag`, `robots.txt` autorise `/` et pointe vers le sitemap, canonical `https://www.okado.app`, un seul nœud FAQPage avec neuf questions.
- Un ancien déploiement preview du build `5227dd1` avait été contrôlé en lecture seule avec `X-Robots-Tag: noindex` et une FAQPage à dix questions. Le preview du dernier commit est protégé par Vercel Authentication ; son en-tête ne peut pas être recontrôlé sans accès autorisé. Aucun lien de contournement n’a été créé.
- Le noindex des previews doit rester en place. L’indexabilité du prochain déploiement production devra être vérifiée après fusion et avant toute conclusion de publication ; aucun déploiement production n’a eu lieu dans cette tâche.

## DA-14 — Lighthouse : comparaison locale achevée, objectifs partiellement atteints

### Protocole reproductible

Les vingt rapports initiaux du 7 décembre sont conservés sans modification. Trois séries locales contrôlées de cinq passages alternés par cible et profil sont maintenant documentées : candidat initial `5227dd1`, candidat optimisé à 39 modèles (`ed7b5cf`), puis arbre final à 40 modèles après synchronisation de `main`. La production comparée est le build `bca3066` dans les trois séries. Aucun build, test ou capture n’a été lancé pendant une série.

- Lighthouse 13.4.1 ; Chrome 152.0.7977.65 ; Windows ; Node 24.15.0.
- Vrais builds `next build` servis par `next start`, worktrees indépendants et `npm ci` exécuté pour chaque lockfile. Les versions landing comparées sont Next 16.4.6, React et React DOM 19.2.4.
- Profil mobile : viewport 412 × 823, DPR 1,75, simulation réseau/CPU Lighthouse. Desktop : 1350 × 940, DPR 1, simulation desktop. Cache et stockage remis à zéro à chaque exécution ; premier chargement sans choix de consentement.
- Les deux cibles bloquent les mêmes hôtes externes (`eu.i.posthog.com`, `vercel.live`). Les rapports finaux ne contiennent que des requêtes vers les deux serveurs localhost. PostHog n’a donc pas envoyé d’événement pendant les mesures.
- Le premier passage mobile production de la série finale a donné 50 points et 4 893 ms de TBT ; il a été conservé comme le run 1, suivi immédiatement du candidat, puis des paires desktop. Aucun passage valide n’a été retiré des cinq runs.
- Le commit de production a été vérifié avec Vercel : `bca3066ea282fdba186fff7c07a8be5c756df62b`. La préversion Vercel reste protégée ; les mesures ci-dessous sont exclusivement locales et ne simulent ni le CDN Vercel ni sa couche distante d’optimisation d’images.
- Les 20 rapports initiaux `okado-da14-(production|preview)-*.json` restent dans Downloads. Les 60 rapports contrôlés sont dans `C:\Users\PBRUNELLE\Downloads\okado-da14-local-controlled-20261207`. Le [CSV des 60 passages](LIGHTHOUSE-LOCAL-RUNS.csv) consigne les scores, FCP/LCP/TBT/CLS, octets transférés, Style/Layout, script et tâches longues run par run. Les rapports Lighthouse JSON complets restent locaux et ne sont pas ajoutés au dépôt.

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

| Profil | Candidat avant : Performance | LCP | TBT | Style/Layout | Transfert total | Candidat final : Performance | LCP | TBT | Style/Layout | Transfert total |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Mobile | 79 (54–83) | 4 500 ms | 267 ms | 748 ms | 585 566 o | 82 (57–85) | 4 324 ms | 183 ms | 586 ms | 551 050 o |
| Desktop | 68 (67–99) | 988 ms | 620 ms | 813 ms | 615 307 o | 76 (72–99) | 1 020 ms | 497 ms | 272 ms | 601 759 o |

Les octets transférés sont réduits de 6 % en mobile et 2 % en desktop par rapport au candidat avant optimisation. Le TBT et le score médians s’améliorent en mobile ; le Style/Layout s’améliore nettement aux deux profils. Le LCP mobile s’améliore de 176 ms. Le LCP desktop augmente de 32 ms et reste sous 1,1 s. La médiane TBT desktop demeure élevée et instable.

Ces résultats sont ceux du candidat optimisé `ed7b5cf`, avant l’ajout au catalogue de `Signature Glossy` sur la branche synchronisée avec `main`. Ils restent utiles pour isoler les gains des optimisations DA-14 ; la comparaison de l’arbre final figure ci-dessous.

### Comparaison finale production / candidat

Les chiffres sont des médianes de cinq exécutions, avec leur étendue. Temps en millisecondes, transfert en octets.

| Cible | Profil | Performance | Accessibilité | Bonnes pratiques | SEO local | FCP | LCP | TBT | CLS | Transfert total |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Production `bca3066` · série finale | Mobile | 53 (49–72) | 100 | 100 | 100 | 1 474 | 4 447 | 2 668 (582–4 893) | 0 | 378 089 |
| Candidat final · 40 modèles | Mobile | 52 (47–71) | 100 | 100 | 100 | 1 246 | 4 941 | 2 263 (466–4 941) | 0 | 551 237 |
| Production `bca3066` · série finale | Desktop | 96 (70–99) | 100 | 100 | 100 | 393 | 952 | 117 (40–695) | 0–0,0008 | 455 631 |
| Candidat final · 40 modèles | Desktop | 78 (68–99) | 100 | 100 | 100 | 325 | 1 090 | 454 (13–750) | 0 | 601 946 |

Les objectifs Lighthouse de l’issue #954 ne sont pas atteints : Performance médiane 52/90 mobile et 78/95 desktop ; LCP mobile 4,94 s / 2,5 s. Accessibilité, bonnes pratiques et CLS satisfont leurs seuils dans ces rapports locaux. Le TBT médian dépasse la cible de 300 ms en mobile et desktop. Le score SEO local à 100 ne valide pas l’indexabilité d’un déploiement Vercel.

Par rapport à la production dans cette série, le candidat mesure −1 point de Performance et +494 ms de LCP mobile ; −18 points et +138 ms de LCP desktop. Le transfert total est supérieur de 46 % mobile et de 32 % desktop. Le TBT médian est inférieur de 405 ms en mobile et supérieur de 337 ms en desktop. Cette comparaison reste locale, pas une mesure terrain ou Vercel.

Le LCP mobile est le paragraphe de consentement PostHog dans les cinq rapports de chaque cible ; il l’est aussi en desktop sur la production. Sur le candidat desktop, l’affiche du Hero est l’élément LCP. Le délai de rendu de cet élément atteint une médiane d’environ 1,42 s dans les deux cas desktop. Les plus longues tâches non attribuées atteignent 3,21 s en production mobile, 2,70 s en candidat mobile et 655 ms en candidat desktop. Le code et l’apparence de consentement ne sont pas masqués pour atteindre les seuils.

La série finale est nettement plus dispersée que la précédente : le même build production `bca3066` passe de 87 points et 180 ms de TBT mobile médians dans la série optimisée précédente à 53 points et 2 668 ms ici. Des tâches non attribuées et des coûts Style/Layout élevés apparaissent simultanément sur production et candidat. Cette variation indique une forte sensibilité à la charge de l’environnement local ; elle n’explique pas à elle seule l’écart desktop mesuré et ne permet pas de déclarer les objectifs atteints. Les chiffres sont rapportés intégralement, sans sélection des meilleurs runs.

### Vercel, SEO et limites restantes

Le déploiement de production actuel est READY sur `bca3066`. La préversion finale sera associée au SHA final de la PR #909 et reste protégée par Vercel Authentication. Aucun bypass, lien de partage temporaire ou secret n’a été créé. La mesure Lighthouse du vrai déploiement Vercel n’a pas été effectuée. Le contrôle final de `X-Robots-Tag: noindex` reste à faire via un accès autorisé à cette préversion ; le noindex vérifié sur l’ancien déploiement reste préservé et aucun code de protection n’a été modifié. La directive noindex ne doit pas être retirée des previews. La production actuelle a été vérifiée indexable ; aucun déploiement production n’a eu lieu.

Les captures automatiques Playwright `fullPage` ne sont pas présentées comme des preuves visuelles : `content-visibility:auto` reporte le rendu des chapitres hors écran et le screenshot pleine page ne simule pas un défilement. Les tests fonctionnels traversent ces chapitres ; les captures visuelles précédemment approuvées restent la référence, sans duplication inutile.

**Recommandation :** garder #909 et #954 ouvertes et ne pas fusionner sans arbitrage propriétaire sur les objectifs de performance résiduels. Les optimisations DA-14 sont mesurables dans la série précédente, mais les objectifs Lighthouse restent hors seuil dans la dernière comparaison ; aucun nouveau chantier graphique n’est engagé ici. Si l’owner choisit une optimisation supplémentaire, elle devrait viser le coût Style/Layout et le rendu initial, avec traces attribuables, tout en préservant les chapitres, la démonstration, les 40 modèles, le consentement et l’accessibilité. La recette fonctionnelle passe ; la conformité Lighthouse n’est pas validée.

## CI, issues et retour arrière

- La description de la PR #909 référence le commit final, le statut du Quality Gate et les contrôles Vercel déclenchés sur ce même head. L’absence de mesures Vercel authentifiées est explicitement signalée ; aucune prévision de succès CI n’est faite avant réception des checks.
- Les issues #916, #917, #918, #924, #925, #942, #943, #952, #953 et #954 restent ouvertes. #916 demeure séparée dans la PR #944 ; l’audit npm reste actif, DOMPurify reste sur le correctif déjà présent dans main et PostHog n’a pas été mis à jour.
- Retour arrière : après validation propriétaire et fusion, annuler l’intégralité de la PR #909 par revert du squash/merge commit complet, ou de tous ses commits en ordre inverse. Vérifier le rollback avec lint, build, recette ciblée et préversion avant tout déploiement. Aucun merge ni déploiement production n’a été fait ici.
