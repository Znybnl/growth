# Comparaison des compositions par section

Cette comparaison décrit l’actuelle page candidate de PR #909 et la proposition B dans [la maquette complète](mockups/recommended.html). Les textes et les faits commerciaux restent ceux de la page actuelle ; la proposition modifie seulement leur hiérarchie visuelle et leur composition. Les vues sources sont dans [le manifeste des captures](baseline/sections-manifest.json).

| Unité visuelle | Page candidate PR #909 | Proposition B — desktop | Proposition B — 768 px | Proposition B — 390 px |
|---|---|---|---|---|
| 1. Hero | Promesse, CTA, photo et exemples de jeux en deux colonnes. | Promesse à gauche ; téléphone produit dominant à droite ; affiche et confirmation en surfaces secondaires. | Message et CTA au-dessus de la scène, visuels empilés sans superposition dense. | Message et CTA avant la scène ; téléphone dominant, affiche et confirmation contenus dans le cadre. |
| 2. Repères de confiance | Trois arguments proches du hero. | Bande horizontale séparée, trois repères courts. | Trois éléments alignés dans une ligne respirante. | Trois lignes simples, icône et texte, sans mini-colonnes. |
| 3. Bénéfices | Trois cartes de bénéfices. | Chapitre lavande et trois textes aérés, avec numéros plutôt que cartes imbriquées. | Titre et introduction sur deux colonnes, trois repères sur la rangée. | Titre, introduction puis trois blocs verticaux compacts. |
| 4. Fonctionnement | Quatre étapes et support visuel côte à côte. | Image d’usage et liste d’étapes alignées. | Titre, étapes et image d’usage dans cet ordre. | Titre et étapes d’abord, image ensuite, puis rappel de conditions. |
| 5. Démonstration | Simulateur de démo sur fond sombre avec commandes et parcours. | Chapitre immersif à deux colonnes : choix illustratifs, capture du jeu, chemin QR → jeu → cadeau. | Commandes avant un aperçu pleine largeur à deux panneaux. | Commandes puis aperçu empilé dans deux panneaux lisibles. |
| 6. Galerie de modèles | Quatre modèles dans une grille de quatre. | Quatre cartes homogènes avec nom, mécanique et action. Exactement deux roues et deux tickets. | Quatre cartes conservées avec vues lisibles et légendes courtes. | Grille de deux colonnes ; modèles et mécaniques restent identifiables. |
| 7. Espace marchand | Image de dashboard et cinq preuves textuelles. | Dashboard authentique prioritaire, métriques puis cinq cartes éditoriales réservées aux captures manquantes (#910). | Dashboard pleine largeur et cartes agencées en grille. | Dashboard pleine largeur puis cartes sur deux colonnes. |
| 8. Suggestions de lots | Texte et bibliothèque d’exemples. | Deux colonnes : bénéfices et panneau de suggestions structuré, avec probabilités et coûts tels qu’affichés actuellement. | Texte puis panneau de suggestions. | Texte, points clés et suggestions en pile. |
| 9. Secteurs | Trois cartes métiers en grille. | Trois cartes avec une photographie par activité et mention d’illustration. | Trois cartes alignées, recadrage constant. | Trois lignes image/texte pour préserver le contexte sans petites colonnes. |
| 10. Simulateur | Champs, calcul et abonnement associés. | Introduction à gauche et simulateur à droite, avec valeurs et avertissement existants. | Introduction au-dessus du simulateur élargi. | Champs sur deux colonnes, résultats et avertissement en dessous. |
| 11. Tarifs | Offre et prix affichés dans un bloc séparé. | Carte prix séparée, montrant les mêmes 20 € HT/mois, taxes, durée d’essai et conditions. | Titre puis carte pleine largeur. | Titre puis carte en une colonne, prix et inclusions lisibles. |
| 12. FAQ | Accordéons sur deux colonnes. | Accordéons natifs en deux colonnes, contenus commerciaux existants. | Deux colonnes conservées tant que la lecture reste confortable. | Une seule colonne pour éviter les intitulés étriqués. |
| 13. CTA final | Bloc d’inscription avant le pied de page. | Dernier rappel dans un panneau lavande avec action prioritaire. | Texte et action sur une même carte si la largeur le permet. | Texte puis action pleine largeur. |

## Ordre et intégrité des contenus

Le DOM de la maquette suit l’ordre de lecture, hormis l’image illustrative de l’étape qui précède le texte sur grand écran ; l’image doit passer après le récit à l’empilement mobile. Les CTA sont représentés par des éléments visuels inertes : la maquette ne déclenche pas l’inscription, ne lance pas une vraie démo et ne collecte rien. Les liens ne sont pas une proposition de nouvelle navigation.

La composition n’introduit aucun nouveau témoignage, résultat commercial, prix, fonctionnalité, modèle saisonnier ou promesse de conversion. Les cinq cartes marchand sans capture sont identifiées comme ressources à produire dans #910. Les photos d’activité ne désignent pas des clients Okado ; leur diversification reste en #912. La sélection dynamique des modèles reste en #913.
