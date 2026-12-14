# Comparatifs DA-13 / DA-14 — D+ / avant / après

Les captures de la maquette sont les références D+ approuvées. Les captures « avant » viennent du snapshot de production `024e7f4` conservé avant les changements de ce lot. Les comparatifs D+ / avant / après ci-dessous proviennent du build applicatif `5227dd1b0c06082b7503975d13c213001527d0e0` (`5227dd1`) et restent la comparaison visuelle complète de référence. Ils ne sont pas présentés comme des captures Vercel ni comme des captures du commit actuel. Le contrôle visuel et leurs manifestes sont disponibles dans [la recette finale](REPORT-FINAL.md).

## Pages complètes

| Largeur | Maquette D+ | Avant, production `024e7f4` | Après, build final `5227dd1` |
|---:|---|---|---|
| 1440 px | [D+](../d-plus/mockup-complete/screenshots-final/full/page-1440.webp) | [Avant](captures/production-024e7f4/full-1440x900.jpg) | [Après](captures/da14-final-reviewed-5227dd1/full-1440x900.jpg) |
| 768 px | [D+](../d-plus/mockup-complete/screenshots-final/full/page-768.webp) | [Avant](captures/production-024e7f4/full-768x1024.jpg) | [Après](captures/da14-final-reviewed-5227dd1/full-768x1024.jpg) |
| 390 px | [D+](../d-plus/mockup-complete/screenshots-final/full/page-390.jpg) | [Avant](captures/production-024e7f4/full-390x844.jpg) | [Après](captures/da14-final-reviewed-5227dd1/full-390x844.jpg) |
| 320 px | [D+](../d-plus/mockup-complete/screenshots-final/full/page-320.jpg) | [Avant](captures/production-024e7f4/full-320x844.jpg) | [Après](captures/da14-final-reviewed-5227dd1/full-320x844.jpg) |

## Compositions clés

| Section | D+ approuvée | Avant production | Après DA-13/14 |
|---|---|---|---|
| Démonstration à 390 px | [D+](../d-plus/mockup-complete/screenshots-final/sections/demo-390.webp) | [Avant](captures/production-024e7f4/section-demo-390.jpg) | [Après](captures/da14-final-reviewed-5227dd1/section-demo-390.jpg) |
| Galerie à 390 px | [D+](../d-plus/mockup-complete/screenshots-final/sections/gallery-390.webp) | [Avant](captures/production-024e7f4/section-modeles-390.jpg) | [Après](captures/da14-final-reviewed-5227dd1/section-modeles-390.jpg) |
| Espace marchand à 768 px | [D+](../d-plus/mockup-complete/screenshots-final/sections/merchant-768.webp) | [Avant](captures/production-024e7f4/section-cas-usage-768.jpg) | [Après](captures/da14-final-reviewed-5227dd1/section-suivi-768.jpg) |
| Tarification à 390 px | [D+](../d-plus/mockup-complete/screenshots-final/sections/pricing-390.webp) | [Avant](captures/production-024e7f4/section-tarifs-390.jpg) | [Après](captures/da14-final-reviewed-5227dd1/section-tarifs-390.jpg) |

## États de démonstration

Les états de confirmation et les e-mails simulés des six combinaisons sont capturés au commit applicatif final : [390 px](captures/da14-final-reviewed-5227dd1/demo-states-390/) et [320 px](captures/da14-final-reviewed-5227dd1/demo-states-320/). La version d’avant ne comportait pas ces interactions complètes ; ces captures n’ont donc pas d’équivalent « avant ».

## Autres captures finales

Le dossier [da14-final-reviewed-5227dd1](captures/da14-final-reviewed-5227dd1/) inclut les pleines pages aux largeurs 1920, 1440, 1280×720, 1280×600, 1024, 768, 390 et 320 px, chaque section aux largeurs desktop, tablette et mobile, les états FAQ et consentement, et le [manifeste de recette](captures/da14-final-reviewed-5227dd1/manifest.json).

Les mesures Lighthouse locales historiques et l’échec du benchmark indépendant sont documentés dans le [rapport final DA-13/DA-14](REPORT-FINAL.md#da-14--lighthouse--mesures-historiques-campagne-independante-non-concluante). Elles ne remplacent pas une mesure du déploiement Vercel, qui reste protégé.

## Dernière vérification visuelle DA-14

Après synchronisation main jusqu’au commit applicatif `6da24f1`, huit nouvelles captures de sections ont été prises depuis un build de production local, avec défilement normal avant les captures des chapitres hors écran : [Hero desktop](captures/da14-final-candidate-6da24f1/hero-desktop-1440x900.png), [Hero mobile](captures/da14-final-candidate-6da24f1/hero-mobile-390x844.png), [espace marchand tablette](captures/da14-final-candidate-6da24f1/merchant-tablet-768.png), [galerie desktop](captures/da14-final-candidate-6da24f1/gallery-desktop-1440.png), [galerie mobile](captures/da14-final-candidate-6da24f1/gallery-mobile-390.png), [simulateur mobile](captures/da14-final-candidate-6da24f1/simulator-mobile-390.png), [CTA final desktop](captures/da14-final-candidate-6da24f1/final-cta-desktop-1440.png) et [première visite mobile](captures/da14-final-candidate-6da24f1/consent-first-visit-mobile-390.png). Le [manifeste](captures/da14-final-candidate-6da24f1/manifest.json) indique les dimensions et l’absence d’erreur JavaScript.

Cette série confirme l’absence de régression visuelle évidente après les merges main et les optimisations DA-14. Elle ne refait pas les quatre comparatifs pleine page : ceux-ci sont restés sur `5227dd1`, les nouvelles captures se limitent aux sections utiles à cette réception.
