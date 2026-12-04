# Comparatif — page candidate PR #909 et maquette D+

La page candidate est implémentée dans `apps/landing-page/src/app/page.tsx` et ses composants marketing associés. La maquette D+ est un second support statique de conception dans `d-plus/mockup-complete/`. Ce document décrit l’écart de composition attendu pour une future étape de développement ; il ne signifie pas que l’intégration graphique a commencé.

## Ordre et correspondance des sections

| Page candidate #909 | Maquette D+ | Écart visuel demandé par DA-00 |
|---|---|---|
| En-tête fourni par la navigation partagée | En-tête compact inclus à part dans le prototype | Le rendu ajoute le bouton menu mobile dans les captures ; la navigation reste un composant du site à conserver lors d’une intégration future. |
| `HomeHero` + `TrustBar` | Hero D+ + repères | Recomposition prune avec un téléphone dominant, l’affiche de dessert et la confirmation du même scénario Le Bistro. Sous-titre conforme au texte approuvé. |
| `ValueBenefits` | Bénéfices asymétriques | Une photo de remise VIS-10 dominante, puis VIS-11 et une vraie capture de consentement synthétique au lieu de trois cartes de même poids. |
| `HowItWorks` | Quatre cartes illustrées | Les quatre étapes ont chacune leur capture source : éditeur, exports A4/A5, jeu, gain/retrait. Le contenu métier demeure celui de la PR. |
| `DemoExplorer compact` | Démonstration immersive | Grande scène claire ; trois états de capture cohérents. La démo réelle reste dans le candidat ; l’aperçu D+ ne contient pas son moteur. |
| `TemplateGallery multisector` | Galerie scrollable agrandie | Le premier cadrage montrait quatre modèles. La maquette actuelle en montre 11 (six roues, cinq tickets), dont Confetti pour la boutique et les deux exemples saisonniers complets présents dans les sources marketing ; filtres, rail et aperçu ont été rejoués dans le prototype statique. |
| `CompactTracking` | Bento « Votre espace marchand » | Regroupe les vraies vues de tableau de bord, éditeur, lots, affiche, gains et consentements en grille 12 colonnes avec recadrages desktop/mobile. |
| `GiftSuggestions` | Chapitre Récompenses | Dans le candidat, les suggestions précèdent `SectorExamples`. La maquette présente d’abord trois récompenses photographiées et leurs conditions, après le Bento marchand, comme demandé par D+. La logique de sélection du candidat n’est pas reproduite. |
| `SectorExamples` | Chapitre secteurs | Photos distinctes VIS-33…35 et présentation éditoriale ; les liens métiers et textes proviennent du contenu marketing existant. |
| `BreakEven` puis bloc `pricing` | Un chapitre rentabilité/tarif groupé | Simulateur et carte tarifaire sont juxtaposés sur desktop et empilés sur mobile. La formule et les informations de prix ne sont pas modifiées par la maquette. |
| FAQ avec `PageSchema` dans le candidat | FAQ statique | Le texte est repris pour revue ; le prototype n’exécute pas le composant de données structurées. La future page de production doit conserver métadonnées et schéma FAQ. |
| CTA final | CTA final immersif | Titre D+ exact, composition prune/violette, motif de fond et réassurance compacte. |
| Footer fourni par le site | Footer inclus dans le prototype autonome | Liens repris pour la revue ; le footer de l’application reste la source de vérité fonctionnelle. |

## Éléments à préserver à l’intégration

- Composants et comportements de la page PR #909, notamment `DemoExplorer`, `TemplateGallery`, `GiftSuggestions`, `BreakEven`, `PrimaryButton`, la navigation, les CTA attribués, les six combinaisons métier/mécanique, le consentement, les événements analytiques et les liens.
- Métadonnées de production et `PageSchema`, routes, textes commerciaux, prix, formulaire d’inscription et fonctionnement des composants existants.
- Indexabilité de la production. La balise `noindex, nofollow, noarchive` ne concerne que le fichier autonome de revue ; elle ne doit pas être copiée sur la page en production.

## Limites de comparaison

La maquette autonome ne charge pas les composants React/Next et ses contrôles modifient uniquement des états d’affichage. Les screenshots sont des preuves de cadrage visuel et d’assets, pas une capture de la page candidate ni un test E2E produit. Aucun fichier dans `apps/landing-page/` n’est modifié par ce lot.
