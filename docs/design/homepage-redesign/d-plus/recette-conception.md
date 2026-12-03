# Recette de conception — maquette D+

**Date :** 3 décembre 2026 · **Support :** prototype statique isolé `mockup-complete/`.

## Vérifications exécutées

Commande depuis la racine du dépôt :

```powershell
node docs/design/homepage-redesign/d-plus/mockup-complete/scripts/prepare-assets.mjs
node docs/design/homepage-redesign/d-plus/mockup-complete/scripts/refresh-resource-manifest.mjs
node docs/design/homepage-redesign/d-plus/mockup-complete/scripts/render-mockup.mjs
```

Résultat final de Playwright/Chromium : réussite, sans erreur JavaScript, requête locale échouée ou ressource manquante. Les contrôles et les dimensions sont archivés dans [le manifeste de rendu](mockup-complete/screenshots/render-manifest.json).

| Largeur | Largeur du document | Débordement horizontal | Images | Inter / Playfair | Taille min. des CTA principaux |
|---:|---:|---|---:|---|---:|
| 1440 px | 1440 px | Aucun | 35/35 | Chargées | 16 px |
| 768 px | 768 px | Aucun | 35/35 | Chargées | 16 px |
| 390 px | 390 px | Aucun | 35/35 | Chargées | 16 px |
| 320 px | 320 px | Aucun | 35/35 | Chargées | 16 px |

La feuille de styles locale est chargée à chaque largeur. Les CTA principaux ont une hauteur mesurée de 46 px pour l’action compacte de l’en-tête desktop et de 54 à 56 px pour les autres CTA.

## Composition et interactions du prototype

- 14 sections capturées séparément aux largeurs 1440 et 390 px : 28 exports.
- Pages complètes exportées à 1440 (11 096 px de haut), 768 (14 005 px), 390 (18 603 px) et 320 (18 420 px). Les deux exports mobiles dépassent la limite de dimension verticale du codec WebP ; ils sont donc enregistrés en JPEG.
- Les trois états demandés de la démonstration — roue, ticket à gratter et gain — sont exportés à 1440 et 390 px. Le rendu vérifie que l’e-mail illustré n’est visible qu’à l’état de confirmation.
- Les contrôles Playwright vérifient le filtre roues (2 modèles), l’affichage de tous les modèles (4), l’aperçu Confetti, le zoom de capture marchand, le calcul de rentabilité à une valeur alternative puis le retour aux valeurs de base, et l’ouverture/fermeture du menu mobile.
- Ces contrôles ne valident que l’affichage local de la maquette. Ils ne testent pas le moteur de jeu, les inscriptions, les événements analytiques, l’envoi d’e-mails ou les services de production.

## Accessibilité statique

axe-core **4.12.1** a analysé le document à 1440, 768, 390 et 320 px avec les règles WCAG 2.0/2.1/2.2 A et AA et les bonnes pratiques : **aucune violation remontée** aux quatre largeurs. Ce résultat inclut notamment les règles disponibles de contraste, noms accessibles, structure et formulaires. Le script contrôle aussi les polices, les images et les libellés des CTA principaux.

Il s’agit d’un contrôle automatisé de prototype, pas d’une certification WCAG ni d’une recette au clavier/lecteur d’écran. L’intégration future devra reprendre une recette d’accessibilité de l’application et tester les interactions réelles.

## Contrôle visuel

Les captures ont été examinées pour le cadrage du Hero, les bénéfices, le Bento marchand, les sections tarifaires et le mobile. Deux défauts propres aux exports ont été corrigés avant le rendu final : l’élément « Aller au contenu » est masqué uniquement pendant la capture automatisée ; les mentions sur le caractère illustratif sont replacées sous les images secondaires sur mobile. Les vrais comportements de navigation et le lien d’évitement du prototype restent présents hors capture.

La confirmation du Hero montre le gain « 1 dessert » issu du scénario Le Bistro. L’affiche « Tentez de gagner un dessert ! » est un support visuel de démonstration, son QR n’est pas actif. Les textes indiquent quand les lieux, personnes, jeux et données marchandes sont fictifs.

## Hors périmètre de la recette

Pas de lint/build de l’application, de tests E2E produit ou de mesure Lighthouse dans ce lot : les seuls fichiers modifiés sont des documents, des ressources de revue et un prototype HTML/CSS/JS isolé. Les vérifications produit/CI/Lighthouse de la page PR #909 restent celles déjà consignées dans la description de la PR ; cette recette ne les remplace pas et n’affirme pas les avoir relancées.
