# Prototype D+ à ouvrir dans un navigateur

Extraire l’archive et ouvrir `index.html`. La démo réutilise DemoExplorer et les composants de jeu de la PR #909. Les six parcours utilisent des coordonnées de démonstration fixes. Le CTA d’inscription ouvre le site Okado.

- [Recette finale et écarts](../recette-finale-da00.md)
- [Captures et contrôles par largeur](screenshots-final/render-manifest.json)
- [Inventaire et arbitrages des visuels](../rapport-arbitrages-modeles-espace-marchand-2026-12-04.md)

Depuis la racine du dépôt, régénérer le bundle via `pwsh -File docs/design/homepage-redesign/d-plus/mockup-complete/scripts/build-demo.ps1`. Lancer ensuite `node docs/design/homepage-redesign/d-plus/mockup-complete/scripts/render-mockup.mjs` avec les dépendances du dépôt.
