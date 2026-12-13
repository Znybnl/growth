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

Le protocole reproductible du dépôt a été lancé sur le commit applicatif exact avec le workflow « DA-14 Lighthouse diagnostic » : production `727bdf3f8b16e78ade10d3ff5673741a8c96d903`, candidat `6cc058d5599a657cd2c0a2b3e34146eb61ea672e`, référence lot A `802e0163121e6d2decbd3579ce9a00f030011296`. Les builds de comparaison et les profils alternés sont en cours ; les scores et éventuels écarts seront ajoutés ici après la fin du workflow. Le `noindex` de la préversion n’est pas assimilé à un défaut de SEO de la production.

## Préversion et SEO

Préversion Vercel de la PR : <https://okado-index-mn1u4jjgr-pierrehbrunelle-8100s-projects.vercel.app/>. Le déploiement `okado-index` est **READY**, associé à `6cc058d5599a657cd2c0a2b3e34146eb61ea672e`, répond HTTP 200 et retourne `X-Robots-Tag: noindex`. Aucune publication en production n’a été effectuée.

## Écarts et suite

- Le contrôle GitHub signale que la PR n’est pas fusionnable avec `main` en raison des conflits suivis par l’issue #1002. Ce travail est hors du périmètre de la galerie.
- La revue de la galerie n’entraîne ni fusion, ni clôture d’issue, ni lancement du lot C.
- Les SVG reçus pour des compositions d’autres sections ne sont pas inclus dans ce changement limité à la galerie.
