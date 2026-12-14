# Recette visuelle DA-00 V2

## Résultat

Les livrables d’arbitrage demandés sont présents :

- quatre directions A/B/C/D avec palettes, hiérarchie typographique, motif et traitement des ressources ;
- quatre Hero desktop 1440 px et quatre Hero mobile 390 px ;
- quatre compositions d’espace marchand avec une grille explicite 12 colonnes ;
- quatre propositions de motifs SVG ;
- recommandation D provisoire, plan de ressources, décisions propriétaire et mise à jour VIS-01 à VIS-38.

## Rendus contrôlés

Commande exécutée : node docs/design/homepage-redesign/v2/scripts/render-comparison.mjs.

- 16 captures individuelles ont été rendues : 4 Hero + 4 espaces marchands, chacun à 1440 et 390 px.
- 2 captures pleine page du comparatif ont été produites à 1440 et 390 px.
- Largeurs vérifiées : 1440, 768, 390 et 320 px.
- Les 21 images chargent ; police Inter locale prête ; aucune erreur de page ni requête en échec.
- Aucun débordement horizontal du document ou des huit boards contrôlés.
- Les CTA principaux sont à 16 px sur les quatre largeurs, y compris 320 px.
- Les captures individuelles conservent leur largeur native (1440 ou 390 pixels). Les hauteurs dépendent du contenu responsive et sont décrites dans screenshots/render-manifest.json.

## Revue qualitative

- Le message du Hero et les libellés de CTA sont constants entre les quatre pistes.
- Le jeu Restaurant Le Bistro est identifié comme secteur Restaurants & cafés ; le visuel reste une véritable capture, malgré son interface historique bleue.
- L’affiche est légendée comme mise en situation illustrative ; elle n’est pas présentée comme QR fonctionnel ou comme preuve client.
- La confirmation correspond à la démonstration locale : gain fictif « 1 dessert », sans donnée personnelle saisie ni e-mail effectivement envoyé.
- L’espace marchand utilise la vraie capture du tableau de bord avec données fictives. Les cinq écrans non disponibles sont marqués comme à produire via #910, et ne sont pas dessinés.
- Chaque planche dispose d’un titre et d’une structure HTML sémantique ; les visuels décoratifs ont un texte alternatif vide, les images de produit décrivent le contexte.
- La piste D a été relue en desktop et mobile ; le jeu reste la pièce visuelle dominante. La confirmation est séparée et réduite.

## Limites

- Il s’agit d’une recette du comparatif statique, pas d’une recette de l’application ou d’une preuve d’intégration.
- Aucun build, lint, E2E produit ou audit WCAG automatisé n’est revendiqué par ce lot documentaire.
- La page de comparaison n’est pas une route de l’application et ne doit pas être déployée.
- Les ressources photo diversifiées, les récompenses photographiées et les cinq captures marchandes restent à produire via #912 et #910.
- La lisibilité et le contraste ont été vérifiés visuellement ; une vérification d’accessibilité formelle devra être faite sur la maquette complète approuvée puis sur l’intégration.
- L’arbitrage propriétaire est en attente ; ne pas engager DA-01.
