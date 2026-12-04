# Maquette complète D+ — prototype isolé

**État :** maquette complète mise à jour pour revue propriétaire, 4 décembre 2026. La direction D+, Playfair Display, Inter et les ressources visuelles suivent les validations consignées dans le dossier D+. La galerie reflète les 39 modèles présents dans les sélecteurs actuels ; Confetti reste présenté séparément comme exemple d’une campagne existante.

## Consulter la maquette

Ouvrir `index.html` dans un navigateur. Le prototype est autonome et embarque ses styles, scripts, polices, motifs et images locales dans ce dossier. Le fichier porte la directive HTML `noindex, nofollow, noarchive` ; il n’ajoute aucune route à l’application Okado.

La galerie défile horizontalement et peut être filtrée par mécanique et activité. Chaque carte ouvre un aperçu statique du rendu de jeu existant. Les textes et les lots visibles sont des données de démonstration ; le visuel Confetti est un exemple conservé de campagne existante, pas un modèle proposé aux nouvelles créations. Les contrôles de calcul et les trois onglets de démonstration changent uniquement les états graphiques. La page n’appelle aucun moteur de jeu, API, outil analytique ou service d’e-mail. Les liens d’inscription et de navigation reprennent les destinations visibles sur le site.

## Captures

### Pages entières

- [Desktop — 1440 px](screenshots/full/page-1440.webp)
- [Tablette — 768 px](screenshots/full/page-768.webp)
- [Mobile — 390 px](screenshots/full/page-390.webp)
- [Petit mobile — 320 px](screenshots/full/page-320.jpg)

### États de démonstration

| État | Desktop | Mobile |
|---|---|---|
| Roue restaurant avant participation | [1440 px](screenshots/demo/wheel-1440.webp) | [390 px](screenshots/demo/wheel-390.webp) |
| Ticket boutique avant participation | [1440 px](screenshots/demo/scratch-1440.webp) | [390 px](screenshots/demo/scratch-390.webp) |
| Confirmation du gain | [1440 px](screenshots/demo/win-1440.webp) | [390 px](screenshots/demo/win-390.webp) |

### Sections

Les pages complètes sont exportées à 1440, 768, 390 et 320 px ; les sections retouchées sont exportées à 1440 et 390 px. Les pages mobiles dépassant la limite de taille WebP sont livrées en JPEG. Le manifeste [capture-manifest.json](screenshots/capture-manifest.json) consigne les fichiers et leurs dimensions ; la dernière capture n’a relevé aucune erreur de page ou de ressource. Les mesures d’accessibilité et responsive du passage précédent sont conservées dans [render-manifest.json](screenshots/render-manifest.json) ; elles ne constituent pas une nouvelle recette des modifications présentes.

États filtrés : [roues](screenshots/states/gallery-wheels-1440.webp), [tickets](screenshots/states/gallery-scratch-1440.webp), [Beauté](screenshots/states/gallery-beauty-1440.webp) et [Voyage](screenshots/states/gallery-travel-1440.webp). Les aperçus Confetti et du tableau de bord sont aussi conservés dans le dossier `screenshots/states/`.

## Régénérer les livrables

Depuis la racine du dépôt, après installation des dépendances du workspace :

```powershell
node docs/design/homepage-redesign/d-plus/mockup-complete/scripts/prepare-assets.mjs
npm run dev -w @okado/web-app -- --webpack --port 3108
# Dans un second terminal :
node docs/design/homepage-redesign/d-plus/mockup-complete/scripts/capture-template-catalog.mjs
node docs/design/homepage-redesign/d-plus/mockup-complete/scripts/refresh-resource-manifest.mjs
node docs/design/homepage-redesign/d-plus/mockup-complete/scripts/capture-static-prototype.mjs
```

La capture des modèles utilise la route de preuve déjà réservée au développement local, puis écrit des WebP autonomes dans `assets/gallery/`. La page statique ne fait aucune requête vers cette route une fois les images générées. La capture du prototype démarre un serveur HTTP de boucle locale éphémère ; elle ne contacte aucun service externe. Le compte rendu des choix de modèles et des six captures marchandes est dans le [rapport d’arbitrages](../rapport-arbitrages-modeles-espace-marchand-2026-12-04.md). Les autres pièces figurent dans [le rapport de retours](../rapport-retours-proprietaire-2026-12-04.md), [la recette de conception](../recette-conception.md), [le rapport SFD](../rapport-conformite-sfd.md), le [comparatif avec #909](../comparatif-candidat-pr909.md), les [écarts résiduels](../ecarts-residuels.md) et l’[inventaire VIS-01…38](../../inventaire-visuels.md).

## Contenu

- `index.html`, `styles.css`, `app.js` : page statique de revue.
- `assets/` : images WebP, polices, motifs et captures locales optimisées ; `assets/gallery/catalog.json` inventorie les choix et `catalog.js` rend la page autonome.
- `screenshots/` : pages, sections et états visuels.
- `scripts/` : préparation des actifs, capture des 39 aperçus de modèles, rendu des captures statiques et recette Playwright/axe-core.
- [Archive de revue](../mockup-complete-review.zip) : copie téléchargeable du prototype et des pièces documentaires.

Les sources photo PNG, planches contact et captures originales restent dans le dossier des ressources ; elles ne sont pas incluses dans les actifs utilisés par la page.
