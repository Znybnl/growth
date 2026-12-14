# DA-00 — Arbitrage graphique final

Le sélecteur au-dessus du Hero permet de comparer H1 et H2. H1 s’affiche à l’ouverture pour faciliter la revue. Les deux propositions restent soumises à l’arbitrage du propriétaire.

| Section | Avant | Après, bureau | Après, mobile |
|---|---|---|---|
| Hero | [Le Bistro](mockup-complete/screenshots-final/sections/hero-1440.webp) | [H1](mockup-complete/screenshots-review/sections/hero-1440.webp) · [H2](mockup-complete/screenshots-review/sections/hero-h2-1440.webp) | [H1](mockup-complete/screenshots-review/sections/hero-390.webp) · [H2](mockup-complete/screenshots-review/sections/hero-h2-390.webp) |
| Bénéfices | [Avant](mockup-complete/screenshots-final/sections/benefits-1440.webp) | [Après](mockup-complete/screenshots-review/sections/benefits-1440.webp) | [Après](mockup-complete/screenshots-review/sections/benefits-390.webp) |
| Démonstration | [Avant](mockup-complete/screenshots-final/sections/demo-1440.webp) | [Après](mockup-complete/screenshots-review/sections/demo-1440.webp) | [Après](mockup-complete/screenshots-review/sections/demo-390.webp) |
| Modèles | [Avant](mockup-complete/screenshots-final/sections/gallery-1440.webp) | [Après](mockup-complete/screenshots-review/sections/gallery-1440.webp) | [Après](mockup-complete/screenshots-review/sections/gallery-390.webp) |
| Espace marchand | [Avant](mockup-complete/screenshots-final/sections/merchant-1440.webp) | [Après](mockup-complete/screenshots-review/sections/merchant-1440.webp) | [Après](mockup-complete/screenshots-review/sections/merchant-390.webp) |

## Conformité et provenance

- H1 met Beauty Pop sur une surface lavande. H2 installe le ticket Road trip dans un intérieur commercial illustratif déjà produit pour D+. Les deux jeux viennent des rendus de thèmes Okado. Les affiches utilisent le générateur réel `buildPosterSvg` avec un QR de prévisualisation et des réglages de marque propres à chaque exemple. Les confirmations compactes sont des compositions marketing.
- DA-06 place les commandes éditoriales et la scène immersive dans deux zones sur bureau. Le produit réutilisé gère les états, la roue et le grattage. Les coordonnées restent en lecture seule et l’adaptateur d’analytique reste inactif.
- DA-07 présente 39 modèles, avec une sélection d’ouverture qui alterne les univers Beauté, Voyage et saisonniers.
- VIS-12 illustre les contacts et l’accord facultatif par des cartes et un motif d’enveloppe. VIS-24 garde le tableau de bord authentique et son cadrage mobile.
- VIS-25 montre Beauty Pop sur smartphone et associe un extrait authentique des réglages Apparence. VIS-26 regroupe les trois paramètres de lots dans une illustration. VIS-27 montre deux affiches générées. VIS-28 utilise un extrait du tableau des gains. VIS-29 synthétise les deux états du consentement par des libellés, sans nom ni statistique. Les aperçus d’interface existants restent accessibles au zoom sur les cartes concernées.
- DA-11 conserve le simulateur et son calcul.

## Recette et écarts

Les captures de revue et les résultats Chromium sont répertoriés dans le [manifeste](mockup-complete/screenshots-review/render-manifest.json). Les [trois grattages tactiles](mockup-complete/screenshots-review/touch-manifest.json) ont été exercés dans Chromium avec un écran tactile émulé. La revue sur téléphone physique et au lecteur d’écran reste à faire.

Le [Quality gate précédent](https://github.com/Znybnl/growth/actions/runs/47358669575) a réussi les jobs Landing, visuel et PostHog. Le job source/build a échoué pendant l’audit des dépendances de production. L’avis sur `dompurify` relève de la dépendance existante et d’un chantier applicatif séparé. Ce lot graphique ne modifie aucun manifeste de dépendance ni la règle d’audit.

La recette finale a réussi les 24 parcours aux largeurs 1440, 768, 390 et 320 px. Elle a contrôlé la galerie, les aperçus et leur retour de focus, la navigation mobile et le simulateur. Le chargement initial ne remonte aucune violation axe-core aux quatre largeurs. Les captures n’ont relevé ni erreur de page ou de ressource ni débordement horizontal. Les quatre captures pleine page utilisent H1 comme état d’ouverture de la revue. Les deux Hero sont fournis séparément aux quatre largeurs.
