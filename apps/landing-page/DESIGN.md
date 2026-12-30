---
name: Okado — Site marketing
description: Identité du site public, de ses pages métiers et de sa démonstration.
colors:
  brand-violet: "#6c00f6"
  editorial-paper: "#faf7f2"
  editorial-plum: "#211326"
  editorial-lime: "#dfff65"
  text-secondary: "#475569"
  surface: "#ffffff"
  border: "#e5e7eb"
typography:
  hero-heading:
    fontFamily: "Manrope, sans-serif"
    fontWeight: 800
    letterSpacing: "-0.075em"
  site-copy:
    fontFamily: "Inter, Inter Fallback, ui-sans-serif, system-ui, sans-serif"
rounded:
  brand-mark: "8px"
  primary-action: "10px"
  hero-action: "999px"
  card: "20px"
  feature-panel: "24px"
spacing:
  action-gap: "8px"
  section-gutter: "20px"
components:
  primary-button:
    backgroundColor: "{colors.brand-violet}"
    textColor: "{colors.surface}"
    rounded: "{rounded.primary-action}"
    padding: "12px 20px"
  hero-button:
    backgroundColor: "{colors.brand-violet}"
    textColor: "{colors.surface}"
    rounded: "{rounded.hero-action}"
  brand-mark:
    backgroundColor: "{colors.brand-violet}"
    textColor: "{colors.surface}"
    rounded: "{rounded.brand-mark}"
    size: "36px"
  gallery-card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
---

# Système de design — Site marketing Okado

## Overview

L'accueil Creative Editorial montre le jeu en situation avec photos, affiches, modèles et cas clients. L'étoile et le violet signent la marque. La [fiche produit](../../docs/PRODUCT.md) définit les publics. Le [référentiel de l'application](../web-app/DESIGN.md) couvre les jeux réels.

## Colors

Le violet signale l'action et le focus. L'accueil combine papier chaud, prune et accents lilas ou citron dans ses illustrations. Les exemples métiers et les modèles gardent leurs propres couleurs. [Styles Creative Editorial](src/components/marketing/showcase.module.css) · [Aperçus métiers](src/components/marketing/product-proof.module.css)

## Typography

Manrope structure les titres fluides et les textes de l'accueil Creative Editorial. Inter reste la base des autres pages et de la navigation. [Styles globaux](src/app/globals.css)

## Layout

La navigation commune utilise un cadre de 1 200 px et un menu à ouverture explicite sur mobile. L'accueil adapte le hero, les galeries et les cas clients à la largeur disponible. Garder les contrôles du rail de modèles visibles et le défilement dans son conteneur. [Navigation](src/components/marketing/site-navigation.tsx) · [Accueil](src/app/page.tsx)

## Elevation & Depth

Le relief accompagne les actions et les aperçus. Les photos et jeux présentés gardent le cadrage et les traitements de leur composition.

## Shapes

Le cartouche de l'étoile, le bouton standard et les boutons en pilule du hero ont des arrondis propres à leur rôle. La galerie standard et les téléphones de l'accueil ont des cadres distincts.

## Components

- [`BrandMark`](src/components/marketing/brand-mark.tsx), `SiteHeader` et `SiteFooter` assurent le repère de marque. Conserver le lien d'évitement et les libellés de navigation.
- [`PrimaryButton`](src/components/marketing/primary-button.tsx) fournit les variantes principale, secondaire et textuelle. Les actions du hero ont leurs propres dimensions. Conserver des libellés explicites, le focus visible et des retours de survol.
- [`TemplateGallery`](src/components/marketing/template-gallery.tsx) propose le catalogue de modèles et son aperçu. Préserver les filtres, le retour du focus et la lisibilité du téléphone.
- [`DemoExplorer`](src/components/marketing/demo-explorer.tsx) présente une simulation de jeu. `MerchantOverview` et les cas clients présentent le point de vue du commerce. Distinguer les résultats observés des exemples fictifs.

## Do's and Don'ts

- Réutiliser les primitives marketing et vérifier le rendu sur mobile et ordinateur.
- Vérifier le clavier, le focus, le contraste et la réduction des animations. WCAG 2.2 AA est l'objectif formel de la refonte. [Exigences d'accessibilité](../../docs/PRODUCT.md#accessibilité-et-ergonomie)
