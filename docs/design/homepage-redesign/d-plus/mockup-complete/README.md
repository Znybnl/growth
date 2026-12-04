# Maquette complète D+ — prototype isolé

**État :** maquette complète mise à jour pour revue propriétaire, 4 décembre 2026. La direction D+, Playfair Display, Inter et les ressources visuelles suivent les validations consignées dans le dossier D+. La PR #909 et l’issue #914 restent ouvertes ; cette livraison ne lance pas DA-01.

## Consulter la maquette

Ouvrir `index.html` dans un navigateur. Le prototype est autonome et embarque ses styles, scripts, polices, motifs et images locales dans ce dossier. Le fichier porte la directive HTML `noindex, nofollow, noarchive` ; il n’ajoute aucune route à l’application Okado.

Les contrôles de galerie, d’aperçu, de calcul et les trois onglets de démonstration servent uniquement à montrer les états graphiques de la maquette. La page n’appelle aucun moteur de jeu, API, outil analytique ou service d’e-mail. Les liens d’inscription et de navigation reprennent les destinations visibles sur le site.

## Captures

### Pages entières

- [Desktop — 1440 px](screenshots/full/page-1440.webp)
- [Tablette — 768 px](screenshots/full/page-768.webp)
- [Mobile — 390 px](screenshots/full/page-390.webp)
- [Petit mobile — 320 px](screenshots/full/page-320.webp)

### États de démonstration

| État | Desktop | Mobile |
|---|---|---|
| Roue restaurant avant participation | [1440 px](screenshots/demo/wheel-1440.webp) | [390 px](screenshots/demo/wheel-390.webp) |
| Ticket boutique avant participation | [1440 px](screenshots/demo/scratch-1440.webp) | [390 px](screenshots/demo/scratch-390.webp) |
| Confirmation du gain | [1440 px](screenshots/demo/win-1440.webp) | [390 px](screenshots/demo/win-390.webp) |

### Sections

Les 14 sections (navigation, Hero, réassurance, bénéfices, étapes, démonstration, galerie, espace marchand, récompenses, secteurs, rentabilité/tarifs, FAQ, CTA final et footer) sont exportées à [1440 px](screenshots/sections/) et [390 px](screenshots/sections/). Le manifeste [render-manifest.json](screenshots/render-manifest.json) donne la liste exacte, les dimensions et les mesures responsive.

Autres états : [filtres de galerie](screenshots/states/gallery-wheels-1440.webp), [aperçu Confetti](screenshots/states/gallery-confetti-preview-1440.webp) et [zoom du tableau de bord](screenshots/states/merchant-dashboard-zoom-1440.webp).

## Régénérer les livrables

Depuis la racine du dépôt, après installation des dépendances du workspace :

```powershell
node docs/design/homepage-redesign/d-plus/mockup-complete/scripts/prepare-assets.mjs
node docs/design/homepage-redesign/d-plus/mockup-complete/scripts/refresh-resource-manifest.mjs
node docs/design/homepage-redesign/d-plus/mockup-complete/scripts/render-mockup.mjs
```

Le rendu démarre un serveur HTTP de boucle locale éphémère, vérifie les quatre largeurs et écrit les captures et manifestes dans ce dossier. Il n’effectue aucune requête vers un service externe. Les corrections, arbitrages et limites de cette reprise sont dans le [compte rendu du 4 décembre](../rapport-retours-proprietaire-2026-12-04.md). Les preuves et limites détaillées figurent aussi dans [la recette de conception](../recette-conception.md), [le rapport SFD](../rapport-conformite-sfd.md), le [comparatif avec #909](../comparatif-candidat-pr909.md), les [écarts résiduels](../ecarts-residuels.md) et l’[inventaire VIS-01…38](../../inventaire-visuels.md).

## Contenu

- `index.html`, `styles.css`, `app.js` : page statique de revue.
- `assets/` : images WebP, polices, motifs et captures locales optimisées.
- `screenshots/` : pages, sections et états visuels.
- `scripts/` : préparation des actifs, génération du manifeste et recette Playwright/axe-core.
- [Archive de revue](../mockup-complete-review.zip) : copie téléchargeable du prototype et des pièces documentaires.

Les sources photo PNG, planches contact et captures originales restent dans le dossier des ressources ; elles ne sont pas incluses dans les actifs utilisés par la page.
