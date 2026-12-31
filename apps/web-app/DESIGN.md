---
name: Okado — SaaS marchand et jeux
description: Système visuel du SaaS et règles propres aux interfaces de jeu et de retrait.
colors:
  aubergine: "#611f69"
  deep-plum: "#481a54"
  purple-haze: "#f9f0ff"
  lavender-mist: "#eac8fe"
  carbon: "#1d1c1d"
  charcoal: "#454245"
  canvas: "#fefbff"
  surface: "#ffffff"
  border: "#edeaed"
typography:
  page-title:
    fontFamily: "Inter, Inter Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 3vw, 2.25rem)"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  section-title:
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.16px"
  metric:
    fontSize: "32px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.04em"
rounded:
  button: "4px"
  control: "12px"
  card: "16px"
  modal: "32px"
spacing:
  grid-unit: "8px"
  section-gap: "24px"
components:
  button-primary:
    backgroundColor: "{colors.aubergine}"
    textColor: "{colors.surface}"
    rounded: "{rounded.button}"
    height: "44px"
    padding: "0 12px"
  button-primary-hover:
    backgroundColor: "{colors.deep-plum}"
  button-secondary:
    backgroundColor: "{colors.purple-haze}"
    textColor: "{colors.carbon}"
    rounded: "{rounded.button}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.carbon}"
    rounded: "{rounded.control}"
  modal:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.carbon}"
    rounded: "{rounded.modal}"
---

# Système de design — SaaS marchand et jeux Okado

## Overview

L'espace marchand met en évidence l'établissement actif, l'action principale et l'état du travail. Les tokens couvrent le SaaS, l'administration, l'authentification, l'onboarding et les commandes d'édition. Les interfaces de jeu suivent leurs templates et personnalisations. [Fiche produit](../../docs/PRODUCT.md)

## Colors

L'aubergine marque l'action, le focus et la navigation active. Le prune renforce le survol du bouton principal. Les surfaces claires et bordures lavande structurent le cadre. Les statuts associent libellé et couleur sémantique. [Tokens CSS](src/app/globals.css)

## Typography

Inter structure le SaaS avec titres fluides, sous-titres compacts et valeurs d'indicateur plus grandes. Les polices de jeu suivent la [configuration de texte](src/lib/format.ts) et le template.

## Layout

Le [`MerchantShell`](src/components/merchant/merchant-shell.tsx) associe une navigation claire de 248 px et une barre de contexte pour l'établissement actif. Le bouton « Créer un jeu » précède les liens marchands. La sélection associe fond lavande, libellé et repère latéral. L'administration reste conditionnée au rôle.

Le tiroir mobile conserve une zone de défilement, la fermeture clavier et le retour du focus. Préférer des cartes libellées pour les tableaux qui s'y prêtent et garder le défilement des tableaux denses local et utilisable au clavier.

## Elevation & Depth

Les fonds et bordures délimitent les surfaces. L'ombre marquée accompagne les éléments flottants. Le jeu conserve les effets du template.

## Shapes

Utiliser les rayons des primitives. Les actions ont trois hauteurs usuelles de 44, 40 et 36 px. Les champs ont une hauteur minimale de 44 px. Donner un libellé accessible aux actions représentées par une icône Lucide.

## Components

### SaaS marchand

- Réutiliser [les primitives du workspace](src/components/ui/workspace.tsx) pour en-têtes, sections, indicateurs, tableaux et barres d'action. Distinguer chargement, vide, réussite et erreur. Conserver les ajustements locaux validés, dont le QR par ligne de Mes jeux et les réglages avancés du Wizard ouverts par défaut.
- Réutiliser [`Button`](src/components/ui/button.tsx), les champs, `StatusBadge` et `RowActionsMenu`. Garder libellé, focus, erreur associée et état désactivé.
- [`DialogShell`](src/components/ui/dialog.tsx) fournit la fermeture Échap et la gestion du focus. `ValidationDialog` reprend le cadre partagé.

### Interfaces de jeu, de gain et de retrait

- La [roue](src/lib/beauty-wheel-themes.ts) et le [ticket](src/lib/beauty-scratch-templates.ts) ont leurs palettes et finitions. Préserver logo, textes, couleurs, police et fond configurés, ainsi que le contraste des libellés et du bouton.
- L'[aperçu](src/components/merchant/campaign-live-preview.tsx) reprend les composants du jeu. Garder la cohérence du template avec le jeu public, adapter le cadrage au contexte et signaler le mode test. Le cadre d'édition suit le SaaS.
- Le gain met en évidence le lot, les conditions, le QR et le code. Le [retrait public](src/components/public/express-redemption.tsx) a sa propre présentation centrée sur le lot, son statut et l'action attendue.

## Do's and Don'ts

### Accessibilité et validation

- Vérifier le SaaS à 390, 768, 1 024 et 1 440 px. Contrôler clavier, focus, contraste, formulaires, menus, modales et réduction des animations.
- Garder WCAG 2.2 AA comme cible de progression pour le SaaS et les jeux. Préserver le grattage, la rotation et les interactions des modèles. [Exigences du projet](../../docs/PRODUCT.md#accessibilité-et-ergonomie)
