# Recette visuelle du Hero D+

**Date :** 2–3 décembre 2026
**Nature :** contrôle du prototype statique de revue ; ce n’est pas une recette de l’application.

## Rendu et contrôles responsive

Commande exécutée depuis la racine du dépôt :

```text
node docs/design/homepage-redesign/d-plus/scripts/render-dplus.mjs
```

Résultat : succès, sans erreur de page ni requête échouée. Captures produites pour le Hero à 1440, 768, 390 et 320 px ; comparaison typographique à 1440 et 390 px. Les dimensions, poids, polices chargées et métriques responsive sont consignés dans `screenshots/render-manifest.json`.

Après la validation propriétaire du 3 décembre, le rendu a été relancé pour refléter l’état approuvé dans les libellés de revue. Les compositions restent identiques. Les six captures et les mesures responsive ont été rafraîchies.

| Largeur | Débordement horizontal | Assets chargés | CTA Hero | Superposition téléphone / cartes |
|---:|---|---:|---|---|
| 1440 px | Non | 3/3 | 16 px, hauteur 56 px | Aucune |
| 768 px | Non | 3/3 | 16 px, hauteur 56 px | Aucune |
| 390 px | Non | 3/3 | 16 px, hauteur 54 px | Aucune |
| 320 px | Non | 3/3 | 16 px, hauteur 54 px | Aucune |

Les quatre polices de la planche ont été vérifiées localement. La composition 768 px a été empilée après revue pour préserver entièrement la roue. À 390 et 320 px, le placement en grille est spécifique au mobile.

## Cohérence produit et visuels

- L’image principale est une vraie capture du jeu « Le Bistro » ; le segment « Dessert » est lisible.
- La confirmation réutilisée annonce « 1 dessert » et correspond au même scénario.
- L’affiche est une étude de composition et son motif QR est décoratif, non fonctionnel. Elle ne prétend pas être une capture produit.
- Aucune photographie de client ou de commerce n’est utilisée ; aucun client Okado n’est suggéré.
- Les données du scénario sont fictives ; aucune donnée personnelle n’est présente.

## Contrastes calculés

Ratios WCAG calculés sur les valeurs hexadécimales déclarées dans la feuille de style :

| Texte | Fond | Ratio |
|---|---|---:|
| Ivoire `#FFFCF9` | Prune `#302039` | 14,77:1 |
| Champagne `#D8B875` | Prune `#302039` | 7,93:1 |
| Blanc `#FFFFFF` | Violet d’action `#6C00F6` | 7,07:1 |
| Texte de réassurance `#E5DCE9` | Prune `#302039` | 11,32:1 |
| Violet `#6C00F6` | Ivoire `#FFFCF9` | 6,92:1 |
| Encre `#302039` | Lavande `#F4ECFF` | 13,14:1 |
| Texte d’en-tête `#EEE8F1` | Prune `#302039` | 12,54:1 |
| Texte du visuel `#725D48` | Ivoire `#FFFCF5` | 6,07:1 |

Ces valeurs dépassent 4,5:1 pour le texte courant. La vérification est limitée aux couleurs choisies ; elle ne remplace pas l’audit de la page intégrale puis de l’intégration.

## Accessibilité et limites

- Le prototype comprend un lien d’évitement, les régions `main`/`nav`, un H1 unique, des liens nommés, des textes alternatifs descriptifs, et masque l’orbite décorative aux lecteurs d’écran.
- Le motif QR est explicitement identifié comme non fonctionnel pour les technologies d’assistance.
- Revue visuelle manuelle effectuée aux quatre largeurs. Aucun audit axe/WCAG automatisé n’est revendiqué.
- Aucun lint, build ou E2E applicatif n’a été relancé : aucun code applicatif n’a changé.
- Le propriétaire a validé le Hero et Playfair Display le 3 décembre 2026 ; la recette ne couvre pas la maquette complète, les ressources #910/#912 ni l’intégration DA-01.

## Décision propriétaire — 3 décembre 2026

Le propriétaire a validé la composition du Hero desktop/mobile et Playfair Display pour les grands titres. Cette validation confirme la direction du Hero ; elle n’approuve ni la page complète ni les ressources photographiques et marchandes produites ensuite. Voir le [lot de ressources D+](resources/README.md) et les [décisions actées et validation restante](decisions-a-valider.md).
