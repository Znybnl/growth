# Reprise Creative Gallery — PR #909

**Commit applicatif testé :** `6cc058d5599a657cd2c0a2b3e34146eb61ea672e`

**Branche de la PR :** `codex/issue-908-homepage`

**État :** préversion publiée, PR ouverte et non fusionnée.

## Résultat

La section « Les modèles Okado » est recomposée en trois parties rapprochées : introduction éditoriale sur fond blanc chaud, barre d’exploration compacte, puis vitrine commune prune. Les modèles réels sont désormais les principaux éléments visuels de la section.

- Les rectangles pastel et les halos individuels historiques ont été retirés de la galerie. La cascade a été nettoyée sans `!important`.
- Le fond commun utilise `gallery-editorial-stage-v2.svg` : prune, halo diffus et vague basse discrète.
- L’activité est choisie dans une liste accessible ; le filtre de mécanique reste indépendant. Compteur, navigation et état vide reflètent la sélection.
- Le rail conserve les **40 modèles existants** (20 roues et 20 tickets), leur ordre, leurs proportions, leurs noms, leurs catégories et leurs aperçus. Aucune ressource de jeu n’a été modifiée.
- Les téléphones reposent directement sur la scène. Quatre modèles sont visibles à 1440 px, deux à 768 px et un avec un aperçu du suivant sur mobile. Les cadres et ombres restent légers.
- « Voir le modèle » rend l’ouverture de l’aperçu explicite sans ajouter de bouton imbriqué.
- Les commandes répondent au clavier et au tactile ; le mouvement respecte `prefers-reduced-motion`.

## Comparatifs

Les deux comparatifs ont été produits à partir des captures du lot B A+ et des captures du candidat `6cc058d`.

![Galerie desktop avant et après](captures/creative-gallery-retake-6cc058d/comparatif-desktop-avant-apres.webp)

![Galerie mobile avant et après](captures/creative-gallery-retake-6cc058d/comparatif-mobile-avant-apres.webp)

## Captures du candidat

Le script navigateur `apps/landing-page/scripts/capture-creative-gallery.mjs` a produit les captures du commit indiqué ci-dessus. Il utilise le refus réel du consentement pour la recette graphique et conserve une capture séparée de première visite.

| Viewport de recette | Capture de la galerie |
|---|---|
| 1920 × 1080 | [capture](captures/creative-gallery-retake-6cc058d/galerie-1920x1080.webp) |
| 1440 × 900 | [capture](captures/creative-gallery-retake-6cc058d/galerie-1440x900.webp) |
| 1280 × 720 | [capture](captures/creative-gallery-retake-6cc058d/galerie-1280x720.webp) |
| 1152 × 900 | [capture](captures/creative-gallery-retake-6cc058d/galerie-1152x900.webp) |
| 1024 × 900 | [capture](captures/creative-gallery-retake-6cc058d/galerie-1024x900.webp) |
| 768 × 1024 | [capture](captures/creative-gallery-retake-6cc058d/galerie-768x1024.webp) |
| 390 × 844 | [capture](captures/creative-gallery-retake-6cc058d/galerie-390x844.webp) |
| 320 × 844 | [capture](captures/creative-gallery-retake-6cc058d/galerie-320x844.webp) |

Autres états : [activité Beauté](captures/creative-gallery-retake-6cc058d/activite-beaute-1440x900.webp), [Boutiques](captures/creative-gallery-retake-6cc058d/activite-boutiques-1440x900.webp), [Restaurants](captures/creative-gallery-retake-6cc058d/activite-restaurants-1440x900.webp), [Voyages](captures/creative-gallery-retake-6cc058d/activite-voyages-1440x900.webp), [roue](captures/creative-gallery-retake-6cc058d/mecanique-roue-1440x900.webp), [ticket à gratter](captures/creative-gallery-retake-6cc058d/mecanique-ticket-a-gratter-1440x900.webp), [résultat vide](captures/creative-gallery-retake-6cc058d/resultat-vide-1440x900.webp), [premier groupe](captures/creative-gallery-retake-6cc058d/premier-groupe-1440x900.webp), [dernier groupe](captures/creative-gallery-retake-6cc058d/dernier-groupe-1440x900.webp), [premier aperçu](captures/creative-gallery-retake-6cc058d/apercu-premier-modele-1440x900.webp), [dernier aperçu mobile](captures/creative-gallery-retake-6cc058d/apercu-dernier-modele-390x844.webp), [première visite avec consentement](captures/creative-gallery-retake-6cc058d/premiere-visite-consentement.webp).

Les dimensions indiquées sont celles du viewport navigateur ; les captures de galerie cadrent le bloc de la section, tandis que les deux captures pleine page permettent de contrôler les sections adjacentes : [desktop](captures/creative-gallery-retake-6cc058d/accueil-pleine-page-1440x900.webp) et [mobile](captures/creative-gallery-retake-6cc058d/accueil-pleine-page-390x844.png). La galerie et les états représentatifs ont été inspectés visuellement, notamment sur desktop, tablette, 390 px et 320 px.

## Recette réalisée

- `npm run lint --workspace=@okado/landing-page` — réussi.
- `npm run build --workspace=@okado/landing-page` — réussi avec des variables PostHog de fixture locales, sans modification de `.env`.
- `npm run check:homepage-gallery --workspace=@okado/landing-page` — réussi : 40 modèles, répartition 20/20, ressources synchronisées.
- E2E ciblés galerie — 60 réussis, 24 ignorés, 0 échec.
- Suite E2E complète : `npm run test:e2e --workspace=@okado/landing-page` — **302 réussis, 74 ignorés, 0 échec** sur les projets desktop, tablette, mobile et petit mobile.
- Capture navigateur : images décodées, Manrope chargée, aucune erreur JavaScript, aucun débordement horizontal du document ; les 40 modèles ont été parcourus pour vérifier l’absence de fonds artificiels.
- Comparatifs et captures de référence inspectés visuellement.

La PR #909 indique actuellement deux checks Vercel réussis pour ce commit. Les conflits avec `main` dans les fixtures de rendu restent suivis séparément dans [l’issue #1002](https://github.com/Znybnl/growth/issues/1002), qui demeure ouverte. Aucun conflit n’a été résolu dans cette reprise graphique.

## Lighthouse

Le [workflow reproductible DA-14](https://github.com/Znybnl/growth/actions/runs/49106278590) a réussi le 13 décembre 2026. Il a comparé cinq premières visites par profil et cible, puis trois mesures séparées après refus du consentement. Les trois builds sont exécutés avec `VERCEL_ENV=production`; le `noindex` de la préversion ne fausse donc pas le score SEO. Le benchmark contient **39 audits valides**; Lighthouse 13.4.1, Chrome 152.0.7977.82 et Ubuntu 24.04 ont été épinglés.

| Cible | Profil | Performance | Accessibilité | Bonnes pratiques | SEO | LCP médian | LCP min–max | TBT médian | CLS | Transfert médian |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Production `727bdf3` | Mobile | 95 | 100 | 100 | 100 | 2 838 ms | 2 831–2 857 ms | 104 ms | 0 | 382 333 o |
| Lot A final `802e016` | Mobile | 88 | 100 | 100 | 100 | 3 757 ms | 3 613–3 769 ms | 112 ms | 0 | 554 306 o |
| Candidat `6cc058d` | Mobile | 87 | 100 | 100 | 100 | 3 892 ms | 3 315–3 913 ms | 103 ms | 0 | 561 245 o |
| Production `727bdf3` | Desktop | 100 | 100 | 100 | 100 | 629 ms | 612–631 ms | 0 ms | 0 | 486 009 o |
| Lot A final `802e016` | Desktop | 100 | 100 | 100 | 100 | 750 ms | 736–902 ms | 0 ms | 0 | 539 757 o |
| Candidat `6cc058d` | Desktop | 100 | 100 | 100 | 100 | 783 ms | 777–787 ms | 0 ms | 0 | 546 696 o |

Écart du candidat à la référence lot A : **−1 point mobile** (plages de scores qui se recouvrent), **+135 ms de LCP mobile** et **+6 939 octets transférés**; desktop reste à 100, avec **+32 ms de LCP** et les mêmes +6 939 octets. Ce sont des écarts modestes, sans dégradation des autres catégories ni déplacement du CLS. Le delta plus marqué entre le candidat et la production (mobile −8 points et +1 054 ms de LCP) est associé à la refonte antérieure; il ne doit pas être imputé à cette reprise de galerie seule. Les CSV, rapports individuels, traces et mesures de consentement sont conservés dans l’artefact [da14-lighthouse-49106278590-1](https://github.com/Znybnl/growth/actions/runs/49106278590).

## Préversion et SEO

Préversion Vercel de la PR : <https://okado-index-mn1u4jjgr-pierrehbrunelle-8100s-projects.vercel.app/>. Le déploiement `okado-index` est **READY**, associé à `6cc058d5599a657cd2c0a2b3e34146eb61ea672e`, répond HTTP 200 et retourne `X-Robots-Tag: noindex`. Aucune publication en production n’a été effectuée.

## Écarts et suite

- Le contrôle GitHub signale que la PR n’est pas fusionnable avec `main` en raison des conflits suivis par l’issue #1002. Ce travail est hors du périmètre de la galerie.
- La revue de la galerie n’entraîne ni fusion, ni clôture d’issue, ni lancement du lot C.
- Les SVG reçus pour des compositions d’autres sections ne sont pas inclus dans ce changement limité à la galerie.

## Dernières finitions — 13 décembre 2026

**Commit applicatif :** `1bafd6497a757ff8844257867c7f361cf79430f5`.

La [préversion Vercel de ce commit](https://okado-index-qh82j8bkr-pierrehbrunelle-8100s-projects.vercel.app/) est READY, répond HTTP 200 et conserve `X-Robots-Tag: noindex`.

- `.homepageGallery` est transparente : sa règle ne déclare aucun fond et aucune media query ne le réintroduit. Le fond prune et le SVG `gallery-editorial-stage-v2.svg` sont préservés sur toutes les largeurs mesurées.
- À 390 px, les deux sélecteurs sont côte à côte. À 320 px, ils restent empilés; les libellés, les interactions et les zones de saisie restent lisibles. Aucun débordement horizontal du document n’a été détecté.
- Le script de recette vérifie les styles calculés de `.homepageGallery` et `.homeModelStage`, la répartition des colonnes à 390/320 px, le chargement des images, les 40 modèles et l’absence de fonds pastel.
- Nouvelle recette navigateur : 34 états capturés après refus réel du consentement; un état séparé conserve la première visite. Les captures responsive demandées et la continuité avec les sections adjacentes ont été inspectées visuellement.

| Viewport | Galerie |
|---|---|
| 1440 × 900 | [capture](captures/creative-gallery-finish-1bafd64/galerie-1440x900.webp) |
| 768 × 1024 | [capture](captures/creative-gallery-finish-1bafd64/galerie-768x1024.webp) |
| 390 × 844 | [capture](captures/creative-gallery-finish-1bafd64/galerie-390x844.webp) |
| 320 × 844 | [capture](captures/creative-gallery-finish-1bafd64/galerie-320x844.webp) |

[Transition entre les sections précédente, galerie et espace marchand](captures/creative-gallery-finish-1bafd64/continuite-sections-1440x1700.webp) · [manifeste des 34 états](captures/creative-gallery-finish-1bafd64/manifest.json).

Vérifications de cette itération : lint réussi, build Next.js réussi, inventaire cohérent (40 modèles, 20 roues, 20 tickets), E2E ciblés **5 réussis, 3 ignorés par configuration de projets, 0 échec**. La suite E2E complète reste verte sur l’itération précédente : 302 réussis, 74 exclusions prévues, 0 échec; elle n’a pas été relancée pour ces deux ajustements CSS.
