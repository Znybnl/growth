# DA-00 D+ — maquette complète pour revue propriétaire

> Archive des itérations précédentes. La version interactive et ses preuves figurent dans la [recette finale DA-00](recette-finale-da00.md).

**État :** maquette statique haute fidélité D+ mise à jour le 4 décembre 2026 à partir des retours propriétaire. La direction D+, Playfair Display pour les grands titres, Inter et les visuels restent ceux validés. Cette livraison n’engage pas DA-01. La PR #909 et l’issue #914 restent ouvertes et non fusionnées.

## Livrables principaux

- [Prototype statique complet](mockup-complete/index.html) · [guide d’ouverture et limites](mockup-complete/README.md)
- [Capture pleine page — desktop, 1440 px](mockup-complete/screenshots/full/page-1440.webp) · [tablette, 768 px](mockup-complete/screenshots/full/page-768.webp) · [mobile, 390 px](mockup-complete/screenshots/full/page-390.webp) · [contrôle 320 px](mockup-complete/screenshots/full/page-320.jpg)
- [Trois états de démonstration desktop/mobile](mockup-complete/screenshots/demo/) · [14 sections desktop/mobile](mockup-complete/screenshots/sections/)
- [Compte rendu des retours propriétaire](rapport-retours-proprietaire-2026-12-04.md) · [arbitrages des modèles et captures marchandes](rapport-arbitrages-modeles-espace-marchand-2026-12-04.md) · [recette de conception](recette-conception.md) · [conformité SFD](rapport-conformite-sfd.md) · [comparatif avec la page candidate #909](comparatif-candidat-pr909.md) · [écarts résiduels](ecarts-residuels.md)
- [Aperçus des modèles et de l’espace marchand — desktop](mockup-complete/screenshots/sections/gallery-1440.webp) · [mobile](mockup-complete/screenshots/sections/gallery-390.webp) · [espace marchand desktop](mockup-complete/screenshots/sections/merchant-1440.webp) · [mobile](mockup-complete/screenshots/sections/merchant-390.webp)
- [Inventaire VIS-01 à VIS-38](../inventaire-visuels.md) · [ressources, textes alternatifs et limites](resources/README.md)
- [Manifeste des ressources](resources/asset-manifest.json) · [provenance et droits](resources/provenance.md) · [méthode de capture](resources/methode-de-capture.md)
- [Archive ZIP téléchargeable](mockup-complete-review.zip)

## États de démonstration

Le prototype reprend la roue du restaurant Le Bistro, le ticket à gratter boutique et l’écran de confirmation du gain. Le détail est en [captures desktop et mobile](mockup-complete/screenshots/demo/). Les trois onglets ne changent que l’image affichée : ce n’est ni le moteur de jeu ni une nouvelle version de `DemoExplorer`.

## Ressources et garde-fous

- Les scènes VIS-10, VIS-11 et VIS-30 à VIS-35 sont illustratives. Les interfaces VIS-24 à VIS-29 et les états de démo proviennent de vrais composants ou écrans de test Okado, avec données synthétiques.
- Les images utilisées par le prototype sont locales. Aucun PNG source, planche contact ni archive de ressource n’est ajouté aux actifs de l’application.
- Le prototype porte `noindex, nofollow, noarchive` et n’est pas publié comme route Vercel. La page de production demeure sous le contrôle de son implémentation actuelle.
- Aucun code applicatif, fonctionnalité, prix, consentement, analytique, URL ou destination d’inscription n’a été modifié.
- Les issues #910 à #913 restent des évolutions distinctes, non bloquantes et ouvertes. #914 attend la décision du propriétaire sur la maquette. Aucun merge ou déploiement n’est demandé par cette livraison.
