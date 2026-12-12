# Comparatifs DA-12 — D+ / avant / après

## Pleine page desktop

Les trois captures montrent respectivement la maquette approuvée, l’application avant DA-12 et la préversion du commit PR `b61465056cea01ce7351b807f5fbfc4d2e4608b2`. Le code applicatif rendu est `044c40d856309096b8d2da00683b73450d6593ce`. Le head PR `3c777328bf2d3455a0d6aee1e4821a4c5d39f899` a ensuite servi une préversion `READY` ([ouvrir la landing](https://okado-index-5cttsje70-pierrehbrunelle-8100s-projects.vercel.app/)) sans modification applicative ; les comparatifs restent donc fidèles à la même version du produit.

| Maquette D+ approuvée | Application avant DA-12 | Application DA-12 |
|---|---|---|
| [Ouvrir la capture D+ 1440 px](../d-plus/mockup-complete/screenshots-final/full/page-1440.webp) | [Ouvrir la capture lot F 1440 px (`93095f4`)](../lot-f-final/captures/app-final-93095f4/full-page-1440.png) | [Ouvrir la préversion 1440 px (`b614650`, app `044c40d`)](captures/vercel-pr-b614650/full-1440x900.jpg) |

## Pleine page mobile

| Maquette D+ approuvée | Application avant DA-12 | Application DA-12 |
|---|---|---|
| [Ouvrir la capture D+ 390 px](../d-plus/mockup-complete/screenshots-final/full/page-390.jpg) | [Ouvrir la capture lot F 390 px (`93095f4`)](../lot-f-final/captures/app-final-93095f4/full-page-390.png) | [Ouvrir la préversion 390 px (`b614650`, app `044c40d`)](captures/vercel-pr-b614650/full-390x844.jpg) |

## FAQ, CTA final et footer

La maquette D+ possède des captures individuelles pour ces trois compositions. Les captures applicatives DA-12 viennent du même déploiement Vercel que la pleine page ci-dessus.

| Composition | D+ approuvée | Avant DA-12 | DA-12 (preview `b614650`, app `044c40d`) |
|---|---|---|---|
| FAQ desktop | [1440 px](../d-plus/mockup-complete/screenshots-final/sections/faq-1440.webp) | Voir [pleine page 1440 px](../lot-f-final/captures/app-final-93095f4/full-page-1440.png) | [Section 1440 px](captures/vercel-pr-b614650/section-faq-1440.jpg) |
| FAQ mobile | [390 px](../d-plus/mockup-complete/screenshots-final/sections/faq-390.webp) | Voir [pleine page 390 px](../lot-f-final/captures/app-final-93095f4/full-page-390.png) | [Section 390 px](captures/vercel-pr-b614650/section-faq-390.jpg) · [focus clavier 320 px](captures/vercel-pr-b614650/faq-keyboard-focus-320.jpg) |
| CTA final desktop | [1440 px](../d-plus/mockup-complete/screenshots-final/sections/final-cta-1440.webp) | Voir [pleine page 1440 px](../lot-f-final/captures/app-final-93095f4/full-page-1440.png) | [Section 1440 px](captures/vercel-pr-b614650/section-final-cta-title-1440.jpg) |
| CTA final mobile | [390 px](../d-plus/mockup-complete/screenshots-final/sections/final-cta-390.webp) | Voir [pleine page 390 px](../lot-f-final/captures/app-final-93095f4/full-page-390.png) | [Capture 390 px](captures/vercel-pr-b614650/final-cta-390x844.jpg) |
| Footer desktop | [1440 px](../d-plus/mockup-complete/screenshots-final/sections/footer-1440.webp) | Voir [pleine page 1440 px](../lot-f-final/captures/app-final-93095f4/full-page-1440.png) | [Capture 1440 px](captures/vercel-pr-b614650/footer-1440x900.jpg) |
| Footer mobile | [390 px](../d-plus/mockup-complete/screenshots-final/sections/footer-390.webp) | Voir [pleine page 390 px](../lot-f-final/captures/app-final-93095f4/full-page-390.png) | [Capture 390 px](captures/vercel-pr-b614650/footer-390x844.jpg) |

## Autres largeurs DA-12

Les captures applicatives sont toutes horodatées par le manifeste sur le commit servi. Elles comprennent :

- [1920 × 1080](captures/vercel-pr-b614650/full-1920x1080.jpg)
- [1440 × 900](captures/vercel-pr-b614650/full-1440x900.jpg)
- [1280 × 720](captures/vercel-pr-b614650/full-1280x720.jpg)
- [1280 × 600](captures/vercel-pr-b614650/full-1280x600.jpg)
- [1024 × 900](captures/vercel-pr-b614650/full-1024x900.jpg)
- [768 × 1024](captures/vercel-pr-b614650/full-768x1024.jpg)
- [390 × 844](captures/vercel-pr-b614650/full-390x844.jpg)
- [320 × 844](captures/vercel-pr-b614650/full-320x844.jpg)

Pour les autres sections, FAQ ouverte, consentements et résultats de chargement, consulter [le dossier de captures DA-12](captures/vercel-pr-b614650/) et son [manifeste](captures/vercel-pr-b614650/manifest.json).

## Limite du comparatif

La capture applicative antérieure vient du commit `93095f4`. Le commit technique lot F `562fdc1` qui a suivi n’a modifié que la configuration du test de navigation, la documentation et les artefacts de recette ; il n’a pas changé le rendu de la page. Les captures D+ restent celles de la maquette statique approuvée et ne sont pas des captures d’un déploiement applicatif.
