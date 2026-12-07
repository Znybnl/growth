# DA-13 / DA-14 — Rapport de recette finale

Ce rapport reflète la réception propriétaire de DA-13 et l’état de vérification de DA-14.

## État de la livraison

- PR [#909](https://github.com/Znybnl/growth/pull/909) : ouverte et non fusionnée. Aucun déploiement de production n’a été déclenché.
- Le code livré ici est le head final de la PR #909 ; son SHA complet et le Quality Gate correspondant sont référencés dans la description actualisée de la PR. Le build Lighthouse local est le même code applicatif que ce head.
- Les captures approuvées dans le dossier restent celles du build visuel `5227dd1`. DA-14 ne change ni contenu ni géométrie des chapitres ; les nouvelles captures pleine page de Playwright ne sont pas utilisées comme preuves visuelles, car `content-visibility:auto` y laisse des sections hors écran en réserve.
- Production actuelle vérifiée via Vercel : commit `bca3066ea282fdba186fff7c07a8be5c756df62b`, déploiement READY. La préversion du commit final est indiquée dans la description de la PR ; elle reste protégée par Vercel Authentication.
- La PR #909 reste ouverte, sans fusion ni auto-merge. Aucun déploiement production n’a été déclenché.
- Les issues de réception prévues restent ouvertes. #914 a été clôturée par le propriétaire le 4 décembre après réception de DA-00 ; aucune issue n’a été clôturée automatiquement.

## Lot DA-13 — Finitions et cohérence responsive

- **DA-06, démonstration :** les six combinaisons restaurant, beauté et boutique × roue et ticket restent pilotables. La roue, le ticket à gratter, le résultat, la confirmation, l’e-mail simulé, le CTA et le redémarrage sont couverts. Aucun jeu réel, e-mail ou contact n’est créé.
- **DA-07, galerie :** les 39 modèles réels sont conservés (19 roues et 20 tickets), avec filtres, défilement et aperçus agrandis. Le canevas sous la hauteur du jeu « Vert bouteille & rubans » utilise le vrai fond produit `#f5eddd` déclaré par le catalogue. Le remplissage blanc provenait du wrapper de capture ; il n’a pas été remplacé par une couleur inventée. Les modèles et compositions ne sont pas recadrés différemment.
- **DA-08, espace marchand :** les captures existantes et compositions mixtes sont conservées. VIS-25 montre le jeu et les commandes authentiques ; VIS-26 garde le nom du lot lisible ; VIS-27 conserve les vraies affiches ; Playfair Display, « Indicateurs illustratifs » et les améliorations VIS-28/29 sont présents.
- **DA-09, récompenses :** le visuel produit VIS-31 du coffret de soins, issu de la maquette D+ approuvée, et le cadrage mobile VIS-30 sont conservés. VIS-31 est une photographie éditoriale générée pour la maquette, sans marque ni attribution à un marchand réel. Les sélecteurs et compositions sont harmonisés ; `GiftSuggestions` et ses données ne changent pas.
- **DA-10 / issue #942, secteurs :** les visuels VIS-33/34/35 et destinations déjà disponibles sont intégrés. Le texte présente la visibilité locale et la découverte facultative de la fiche Google comme bénéfices. Un avis Google n’est une condition ni de participation ni de gain.
- **DA-11 / issue #943, rentabilité et tarifs :** `BreakEven`, ses formules, paramètres métier et quatre champs numériques sont conservés ; les quatre curseurs sont synchronisés avec les champs. Les prix proviennent de `LocalizedPrice` et conservent les montants localisés France et Canada.

## Recette fonctionnelle et technique

| Contrôle sur le candidat final | Résultat |
|---|---|
| `npm run lint` | Réussi, 0 erreur. Le lint de la web-app conserve 4 avertissements ESLint préexistants sur `window.location.assign`, hors fichiers modifiés. |
| `npm run build:landing` | Réussi avec Next.js 16.4.6 ; TypeScript réussi, 74 routes statiques/prérendues. |
| E2E ciblés `homepage-final.spec.ts` et `mobile-performance.spec.ts`, quatre profils | 12/12 réussis sur desktop, tablette, mobile et petit mobile. Galerie 39 modèles, simulateur, axe-core, consentement, CTA analytique et qualité des miniatures vérifiés. |
| Suite E2E complète de la landing, 344 cas découverts | 276 réussis, 68 skips prévus par profil, 0 échec ; 35 min 30 s. Run terminé avec code de sortie 0 sur le build final local. |

Le contrôle des miniatures teste le `currentSrc` au DPR mobile et la définition de l’aperçu agrandi. Les rapports Lighthouse ne bloquent que PostHog et Vercel Live ; les E2E valident séparément les consentements accepté/refusé, l’absence d’envoi après refus, la démonstration et les CTA. Aucun jeu réel, e-mail ou contact n’est créé.

## Captures et inspection

- [Captures pleine page, sections, consentement et manifeste](captures/da14-final-reviewed-5227dd1/) — 115 fichiers, 27 Mo.
- [Douze états de démo à 390 px](captures/da14-final-reviewed-5227dd1/demo-states-390/) et [douze états à 320 px](captures/da14-final-reviewed-5227dd1/demo-states-320/) : confirmation et e-mail simulé pour les six combinaisons.
- [Comparatifs D+ / ancienne version / nouvelle version](COMPARATIFS.md).
- Le manifeste associe les captures au commit `5227dd1`, sans erreur JavaScript. Aux huit largeurs 1920, 1440, 1280×720, 1280×600, 1024, 768, 390 et 320 px, les 64 images observées sont chargées, Inter et Playfair Display sont chargées, et `scrollWidth` est égal à la largeur du viewport. Les consentements accepter/refuser ont également été capturés.
- Inspection visuelle des pleines pages desktop, tablette, 390 et 320 px : pas de débordement horizontal constaté ; l’espace marchand reste complet ; les curseurs et champs du simulateur sont visibles ; le téléphone de la démo conserve ses proportions et la galerie défile.

## Analytics, consentement et SEO

- Les E2E conservent les scénarios avec consentement accepté/refusé ; aucun nouveau champ personnel n’est collecté. La démonstration n’envoie pas ses valeurs de test.
- Production recontrôlée en lecture seule après le déploiement `bca3066` : HTTP 200, aucun en-tête `X-Robots-Tag`, `robots.txt` autorise `/` et pointe vers le sitemap, canonical `https://www.okado.app`, un seul nœud FAQPage avec neuf questions.
- Un ancien déploiement preview du build `5227dd1` avait été contrôlé en lecture seule avec `X-Robots-Tag: noindex` et une FAQPage à dix questions. Le preview final est protégé par Vercel Authentication ; son en-tête ne peut pas être recontrôlé sans accès autorisé. Aucun lien de contournement n’a été créé.
- Le noindex des previews doit rester en place. L’indexabilité du prochain déploiement production devra être vérifiée après fusion et avant toute conclusion de publication ; aucun déploiement production n’a eu lieu dans cette tâche.

## DA-14 — Lighthouse : comparaison locale achevée, objectifs partiellement atteints

### Protocole reproductible

Les vingt rapports initiaux du 7 décembre sont conservés sans modification. Une comparaison locale contrôlée a ensuite été exécutée deux fois : cinq passages alternés par cible et profil avant optimisation (`production bca3066` ↔ `application 5227dd1`), puis cinq nouveaux passages alternés après optimisation (`production bca3066` ↔ `candidat DA-14 final`). Aucun build, test ou capture n’a été lancé pendant chacune des deux séries.

- Lighthouse 13.4.1 ; Chrome 152.0.7977.65 ; Windows ; Node 24.15.0.
- Vrais builds `next build` servis par `next start`, worktrees indépendants et `npm ci` exécuté pour chaque lockfile. Les versions landing comparées sont Next 16.4.6, React et React DOM 19.2.4.
- Profil mobile : viewport 412 × 823, DPR 1,75, simulation réseau/CPU Lighthouse. Desktop : 1350 × 940, DPR 1, simulation desktop. Cache et stockage remis à zéro à chaque exécution ; premier chargement sans choix de consentement.
- Les deux cibles bloquent les mêmes hôtes externes (`eu.i.posthog.com`, `vercel.live`). Les rapports finaux ne contiennent que des requêtes vers les deux serveurs localhost. PostHog n’a donc pas envoyé d’événement pendant les mesures.
- Le commit de production a été vérifié avec Vercel : `bca3066ea282fdba186fff7c07a8be5c756df62b`. La préversion Vercel reste protégée ; les mesures ci-dessous sont exclusivement locales et ne simulent ni le CDN Vercel ni sa couche distante d’optimisation d’images.
- Les 20 rapports initiaux `okado-da14-(production|preview)-*.json` restent dans le dossier Downloads. Les 20 rapports contrôlés avant optimisation et les 20 rapports finaux sont dans `C:\Users\PBRUNELLE\Downloads\okado-da14-local-controlled-20261207`. Le [CSV des 40 passages](LIGHTHOUSE-LOCAL-RUNS.csv) consigne les valeurs brutes de chaque run, scores, FCP/LCP/TBT/CLS, octets transférés, Style/Layout, script et tâches longues. Les rapports Lighthouse JSON complets restent locaux et ne sont pas ajoutés au dépôt.

### Diagnostic et optimisations mesurées

- **39 modèles :** le `sizes` initial surestimait la largeur des cartes sur mobile. Les tailles de slot sont maintenant basées sur le rendu mesuré (158, 174 ou 182 px). En navigation normale, les 39 cartes sélectionnent `w=320` à 320/412 px, `w=384` à 390 px, et `w=256` à 768/1440 px. Aucun transfert ne choisit `w=3840` ; cette valeur n’apparaissait que dans l’attribut `src` de secours et dans l’ancien script de capture. Le poids cumulé de galerie baisse d’environ 58 % à 320 et 412 px, 47 % à 390 px, 26 % à 768 px ; il était déjà dimensionné correctement à 1440 px.
- **Récompenses et secteurs :** les six visuels mobiles VIS-30 à VIS-35 passent par les variantes Next responsives avec `sizes` adapté et qualité 82 ; les fichiers sources et compositions restent inchangés. À 412 px / DPR 1,75, leur transfert cumulé passe d’environ 783 Ko à 89 Ko (−89 %). VIS-11 mobile est également servie avec une taille responsive.
- **Police :** Playfair Display conserve le même fichier de police et ses glyphes ; le TTF de 123 240 octets est livré en WOFF2 de 42 532 octets (−65 %).
- **Sections hors écran :** `content-visibility:auto` est appliqué aux chapitres mesurés. Les valeurs de `contain-intrinsic-block-size` ont été recalculées en taille de contenu, padding et bordures exclus. À 320, 390, 412 et 768 px, les réservations reproduisent les hauteurs développées ; à 1440 px l’écart maximal mesuré est de 2 px. CLS demeure à 0. Les interactions E2E font apparaître les sections en défilement normal.
- **Coût de rendu :** sur cinq rapports finaux, la médiane Style/Layout du candidat est 586 ms mobile et 272 ms desktop ; avant optimisation elle était de 748 ms et 813 ms, soit −22 % et −67 %. Le DOM reste plus grand que la production actuelle (environ 1 532 éléments contre 640) parce que la refonte fournit davantage de chapitres et les 39 aperçus. Les tâches longues non attribuées par Lighthouse apparaissent sur les deux cibles et contribuent à la forte dispersion.

### Résultats avant / après optimisation du candidat

| Profil | Candidat avant : Performance | LCP | TBT | Style/Layout | Transfert total | Candidat final : Performance | LCP | TBT | Style/Layout | Transfert total |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Mobile | 79 (54–83) | 4 500 ms | 267 ms | 748 ms | 585 566 o | 82 (57–85) | 4 324 ms | 183 ms | 586 ms | 551 050 o |
| Desktop | 68 (67–99) | 988 ms | 620 ms | 813 ms | 615 307 o | 76 (72–99) | 1 020 ms | 497 ms | 272 ms | 601 759 o |

Les octets transférés sont réduits de 6 % en mobile et 2 % en desktop par rapport au candidat avant optimisation. Le TBT et le score médians s’améliorent en mobile ; le Style/Layout s’améliore nettement aux deux profils. Le LCP mobile s’améliore de 176 ms. Le LCP desktop augmente de 32 ms et reste sous 1,1 s. La médiane TBT desktop demeure élevée et instable.

### Comparaison finale production / candidat

Les chiffres sont des médianes de cinq exécutions, avec leur étendue. Temps en millisecondes, transfert en octets.

| Cible | Profil | Performance | Accessibilité | Bonnes pratiques | SEO local | FCP | LCP | TBT | CLS | Transfert total |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Production `bca3066` | Mobile | 87 (62–89) | 100 | 100 | 100 | 1 063 | 3 687 | 180 (99–2 086) | 0 | 378 089 |
| Candidat final | Mobile | 82 (57–85) | 100 | 100 | 100 | 1 216 | 4 324 | 183 (90–2 373) | 0 | 551 050 |
| Production `bca3066` | Desktop | 94 (79–99) | 100 | 100 | 100 | 296 | 905 | 179 (0–435) | 0 | 455 631 |
| Candidat final | Desktop | 76 (72–99) | 100 | 100 | 100 | 298 | 1 020 | 497 (0–664) | 0 | 601 759 |

Les objectifs Lighthouse de l’issue #954 ne sont donc pas atteints : Performance médiane 82/90 mobile et 76/95 desktop ; LCP mobile 4,32 s / 2,5 s. Accessibilité, bonnes pratiques et CLS satisfont leurs seuils dans les rapports locaux ; le TBT médian mobile est sous 300 ms, mais sa dispersion atteint 2,37 s. Le score SEO local à 100 ne valide pas l’indexabilité d’un déploiement Vercel.

La comparaison à la production montre un écart substantiel : −5 points de Performance et +637 ms de LCP mobile ; −18 points et +115 ms de LCP desktop. Le transfert total est supérieur de 46 % mobile et de 32 % desktop, avec une page qui contient davantage de sections et 2,4 fois plus de nœuds DOM. Le TBT médian final est presque identique en mobile (+2 ms), mais supérieur de 318 ms en desktop, avec des étendues larges et inversées selon le passage. Il n’est pas légitime d’écarter cet écart ; il ne faut pas non plus le présenter comme une mesure terrain ou comme une comparaison Vercel.

Le LCP mobile est le paragraphe de consentement PostHog dans les cinq rapports de production comme dans les cinq rapports du candidat. Ce composant est aussi l’élément LCP de production desktop ; sur le candidat desktop, l’affiche du Hero devient l’élément LCP. Les tâches longues incluent jusqu’à environ 2 s d’activité que Lighthouse ne peut attribuer à un script de page ; les médianes et étendues sont conservées au lieu de choisir les meilleurs passages. Le code et l’apparence de consentement ne sont pas masqués pour atteindre le seuil.

### Vercel, SEO et limites restantes

Le déploiement de production actuel est READY sur `bca3066`. La préversion finale sera associée au SHA final de la PR #909 et reste protégée par Vercel Authentication. Aucun bypass, lien de partage temporaire ou secret n’a été créé. La mesure Lighthouse du vrai déploiement Vercel n’a pas été effectuée. Le contrôle final de `X-Robots-Tag: noindex` reste à faire via un accès autorisé à cette préversion ; le noindex vérifié sur l’ancien déploiement reste préservé et aucun code de protection n’a été modifié. La directive noindex ne doit pas être retirée des previews. La production actuelle a été vérifiée indexable ; aucun déploiement production n’a eu lieu.

Les captures automatiques Playwright `fullPage` ne sont pas présentées comme des preuves visuelles : `content-visibility:auto` reporte le rendu des chapitres hors écran et le screenshot pleine page ne simule pas un défilement. Les tests fonctionnels traversent ces chapitres ; les captures visuelles précédemment approuvées restent la référence, sans duplication inutile.

**Recommandation :** garder #909 et #954 ouvertes et ne pas fusionner en l’état sans arbitrage propriétaire sur les objectifs de performance résiduels. Une prochaine optimisation devrait viser le coût Style/Layout et le rendu initial de la page enrichie, avec traces attribuables, tout en préservant les chapitres, la démonstration, les modèles, les contrôles de consentement et l’accessibilité. La recette applicative et les gains de chargement des visuels sont validés ; la conformité Lighthouse ne l’est pas.

## CI, issues et retour arrière

- La description de la PR #909 référence le commit final, le statut du Quality Gate et les contrôles Vercel déclenchés sur ce même head. L’absence de mesures Vercel authentifiées est explicitement signalée ; aucune prévision de succès CI n’est faite avant réception des checks.
- Les issues #916, #917, #918, #924, #925, #942, #943, #952, #953 et #954 restent ouvertes. #916 demeure séparée dans la PR #944 ; l’audit npm reste actif, DOMPurify reste sur le correctif déjà présent dans main et PostHog n’a pas été mis à jour.
- Retour arrière : après validation propriétaire et fusion, annuler l’intégralité de la PR #909 par revert du squash/merge commit complet, ou de tous ses commits en ordre inverse. Vérifier le rollback avec lint, build, recette ciblée et préversion avant tout déploiement. Aucun merge ni déploiement production n’a été fait ici.
