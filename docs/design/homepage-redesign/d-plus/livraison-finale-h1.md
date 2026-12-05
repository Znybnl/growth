# DA-00 — Livraison H1 et recette finale

H1, Créativité lumineuse, est l’unique Hero du prototype de revue. Les deux propositions antérieures sont conservées dans les [archives de conception](arbitrage-graphique-da00.md). Beauty Pop reste le jeu du Hero pour conserver une roue expressive assortie à l’affiche Maison Botanique. La confirmation compacte reprend la remise visible sur la roue.

## Finitions et ressources

- VIS-12 représente le carnet de contacts qui se constitue après les jeux. Le consentement facultatif reste expliqué dans le texte adjacent.
- Les étapes montrent deux affiches différentes issues du générateur Okado, Maison Botanique et Agence Voyage. Le parcours de retrait conserve ses explications.
- VIS-25 garde le smartphone et le véritable extrait de réglages. VIS-26 associe un coffret de soin aux vrais réglages d’un lot de démonstration. VIS-28 sépare les extraits authentiques du lot, du statut et de la commande de validation. VIS-29 figure les contacts recueillis et leurs choix de consentement.
- VIS-31 est une photographie éditoriale générée pour la maquette, sans marque. Elle représente un produit de soin offert, sans attribution à un marchand réel. Source optimisée : `mockup-complete/assets/photos/vis-31-final.webp`.
- DemoExplorer conserve la roue restaurant comme entrée généraliste cohérente avec son lot dessert. La galerie commence par Beauté, Voyage, Restauration et un ticket saisonnier de portée générale.

## Visibilité locale et avis Google

La fiche Google est visible dans le parcours interactif et expliquée dans la FAQ. La FAQ précise qu’un dépôt d’avis ou une note ne conditionne jamais la participation ni le gain. Le bénéfice de découverte de la fiche reste discret hors démo. Pour une évolution éditoriale ciblée, ajouter sous le texte du bénéfice Animation « Votre jeu peut faire découvrir la fiche Google de votre établissement. Laisser un avis reste facultatif. » Cette proposition attend validation éditoriale.

## Recette et écarts

Les preuves figurent dans [le manifeste](mockup-complete/screenshots-delivery/render-manifest.json) et [le contrôle tactile](mockup-complete/screenshots-delivery/touch-manifest.json). Les vérifications sur appareil physique et au lecteur d’écran restent à mener. Les QR des affiches sont destinés à la prévisualisation.

L’audit de dépendances de production et son échec sur `dompurify` relèvent du suivi applicatif distinct. Les règles d’audit restent actives.

La recette finale a réussi 24 parcours de jeu aux largeurs 1440, 768, 390 et 320 px et 3 grattages tactiles émulés. Les contrôles de galerie, d’aperçu, de focus et de simulateur ont réussi. Les images et polices ont chargé sans débordement horizontal ni erreur de page. Axe-core a relevé zéro violation au chargement initial aux quatre largeurs. Les nouvelles preuves incluent quatre pages complètes, 56 captures individuelles de sections et 36 états de jeu.
