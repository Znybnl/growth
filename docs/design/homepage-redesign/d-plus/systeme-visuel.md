# Système visuel D+

## Couleurs

| Rôle | Valeur | Usage |
|---|---|---|
| Prune | `#302039` | Hero et chapitres à forte valeur graphique |
| Violet Okado | `#6C00F6` | Actions principales et repères de marque |
| Champagne | `#D8B875` | Accent éditorial et texte secondaire sur prune |
| Ivoire | `#FFFCF9` | Texte inversé et surfaces chaudes |
| Lavande | `#F4ECFF` | Surface de soutien et cartes claires |
| Encre | `#24142A` | Texte sur surfaces claires |
| Blanc | `#FFFFFF` | Contraste, surfaces et composants |

## Typographie

- Titres : Playfair Display proposée, sous validation du propriétaire.
- Paragraphes, navigation, CTA, formulaires et interfaces : Inter.
- Georgia et DM Serif Display sont les deux comparaisons présentées. Aucune seconde police de titre n’est recommandée.
- Les CTA de l’aperçu restent à 16 px minimum sur 320 px.

## Composition et rythme

- Grille desktop en deux zones : message à gauche, produit à droite.
- Le téléphone est le premier point focal et reste dégagé.
- Affiche séparée du téléphone ; confirmation réduite mais reconnaissable ; orbite simplifiée en arrière-plan.
- Mobile en composition propre à deux colonnes : capture de jeu à gauche, affiche et confirmation à droite.
- Pas de photo d’ambiance dans le Hero ; pas d’accumulation de cadres, pastilles, étoiles ou trajectoires.
- Une seule mention des conditions de l’essai dans le Hero.

## Logo et motifs

Le logo n’est pas redessiné. L’aperçu reprend le `BrandMark` de `apps/landing-page/src/components/marketing/brand-mark.tsx` avec sa couleur de marque et une version inversée pour le fond prune. L’orbite D est réduite à un anneau, une courte trajectoire champagne et un seul nœud. Les fichiers `orbite-prune.svg`, `orbite-clair.svg` et `orbite-mini.svg` sont des variantes décoratives, à réutiliser seulement après validation.

## Accessibilité visuelle

- Texte ivoire sur prune ; accent champagne sur prune ; texte encre sur ivoire ou lavande.
- Pas de petits textes violets sur fond prune.
- Les contrôles et les deux actions ont des libellés explicites, une hauteur confortable et un corps de 16 px.
- Les visuels produit possèdent un texte alternatif décrivant le jeu et le gain.
- L’orbite est décorative et masquée aux lecteurs d’écran.
- Le motif QR de l’affiche est décoratif et identifié comme non fonctionnel.
