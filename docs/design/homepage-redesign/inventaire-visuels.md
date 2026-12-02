# Inventaire des ressources visuelles VIS-01 à VIS-38

Les identifiants reprennent la spécification SFD archivée. « Existant » désigne une ressource trouvée dans le dépôt ou l’application ; « à produire » reste un besoin séparé. Les éléments du prototype sont des propositions de composition et ne valident pas leur intégration produit.

| ID | Besoin SFD | État, source ou dimensions | Traitement dans la maquette / suite |
|---|---|---|---|
| VIS-01 | Motif de roue | À créer (SVG), aucun motif de marque dédié identifié. | Les cercles d’arrière-plan sont des traits CSS de présentation, pas l’asset final. Création à décider en DA-01. |
| VIS-02 | Motif de surprise | À créer (SVG). L’étoile de la marque actuelle existe via Lucide. | Pas de motif illustratif inventé ; l’étoile demeure un petit repère. |
| VIS-03 | Motif de parcours QR → cadeau | À créer. | Les libellés et traits du parcours dans la démo sont de la composition HTML, non une nouvelle illustration livrée. |
| VIS-04 | Collection d’icônes | Lucide déjà utilisé dans l’application. | Conserver une seule famille et une épaisseur cohérente au développement. |
| VIS-05 | Composition principale du Hero | Composition HTML/CSS ; sources existantes en arrière-plan. | Un téléphone dominant, une affiche illustrative et une vraie capture de confirmation. |
| VIS-06 | Affiche QR | `restaurant-a5-counter.webp`, 1600×900, 111 574 octets ; `restaurant-qr-table.webp`, 1672×941, 77 516 octets. | L’affiche de comptoir est légendée « mise en situation illustrative ». Détecteur QR OpenCV non concluant/décodage absent ; ne pas la présenter comme QR actif. |
| VIS-07 | Smartphone roue | `game-restaurant.webp`, 780×1688, 88 176 octets ; vraie image de jeu. | Téléphone de jeu réutilisé dans la galerie et la scène hero, avec recadrage vertical. |
| VIS-08 | Smartphone ticket à gratter | `game-commerce.webp`, 780×1688, 29 592 octets ; `demo-retail.webp`, 622×1146, 26 194 octets. | Modèle boutique dans la galerie ; respecter sa mécanique ticket. |
| VIS-09 | Confirmation de gain | `assets/hero-demo-confirmation.webp`, 311×678, capture de démo locale. | Capture authentique de confirmation, gain fictif « 1 dessert », sans donnée saisie ni e-mail envoyé. |
| VIS-10 | Remise d’une récompense | Photographie à produire. | Non simulée par une photo de banque ; à traiter dans #912. |
| VIS-11 | Client jouant | `blog/animation-boutique-vetements.webp`, 1600×800, 293 218 octets, illustration de boutique existante. | Ne montre pas un joueur Okado ni un client marchand. Nouvelle photo représentative à traiter dans #912. |
| VIS-12 | Relation client | Capture produit à fournir. | Pas de capture fictive dans la maquette ; les textes existants restent éditoriaux. |
| VIS-13 | Éditeur de jeu | Capture authentique absente. | Emplacement textuel explicite « à produire · #910 ». |
| VIS-14 | Affiche et supports | VIS-06 et `restaurant-qr-table.webp` ci-dessus ; images actuelles illustratives. | Aucun faux export produit ajouté ; QR non décodable présenté comme exemple visuel seulement. |
| VIS-15 | Jeu sur téléphone | `game-restaurant.webp` et modèles VIS-20…23, 780×1688. | Captures de vrais modèles existants. |
| VIS-16 | Gain et récupération | Composition de captures à réaliser. | Capture de confirmation seule dans le hero ; aucune fausse preuve de retrait/récupération. Compléter via #910 si nécessaire. |
| VIS-17 | Fond graphique de démonstration | Proposition CSS à partir de la palette existante. | Fond uni foncé dans la maquette ; aucun SVG décoratif nouveau. |
| VIS-18 | Démonstration interactive | `LandingDemo` existe dans le code. | La capture de démonstration est un état visuel, pas une copie fonctionnelle ni un nouveau composant produit. |
| VIS-19 | Carte de conversion après le gain | HTML/CSS existant à recomposer. | La maquette montre un récit de parcours statique ; aucun CTA ou transfert réel. |
| VIS-20 | Nude Élégance | `game-nude-elegance.webp`, 780×1688, 34 770 octets. | Réutilisé comme ticket à gratter. |
| VIS-21 | Classique | `game-restaurant.webp`, 780×1688, 88 176 octets. | Réutilisé comme roue. |
| VIS-22 | Beauty Pop | `game-beauty-pop.webp`, 780×1688, 79 630 octets. | Réutilisé comme roue. |
| VIS-23 | Confetti | `game-commerce.webp`, 780×1688, 29 592 octets. | Réutilisé comme ticket à gratter pour le secteur boutique ; sélection statique existante. Toute sélection saisonnière reste #913. |
| VIS-24 | Tableau de bord | `merchant-dashboard.webp`, 1600×1005, 59 794 octets. | Capture existante utilisée, explicitement légendée « données fictives ». |
| VIS-25 | Personnalisation | Capture authentique manquante. | Carte de texte réservée ; capture à traiter dans #910. |
| VIS-26 | Configuration des lots | Capture authentique manquante. | Carte de texte réservée ; aucun écran inventé ; #910. |
| VIS-27 | Générateur d’affiches | Capture authentique manquante. | Carte de texte réservée ; aucun faux export ; #910. |
| VIS-28 | Gestion des gains | Capture authentique manquante. | Carte de texte réservée ; aucune fausse interface ; #910. |
| VIS-29 | Liste des contacts | Capture authentique manquante et sensible aux données. | Carte de texte réservée ; aucun contact réel/fictif exposé ; #910 et revue privacy si capture demandée. |
| VIS-30 | Récompense restauration | Photographie dédiée à produire. | Non disponible ; à traiter dans #912. |
| VIS-31 | Récompense beauté | Photographie dédiée à produire. | Non disponible ; à traiter dans #912. |
| VIS-32 | Récompense commerce | Photographie dédiée à produire. | Non disponible ; à traiter dans #912. |
| VIS-33 | Restaurant ou café | `restaurant-qr-table.webp`, 1672×941, 77 516 octets. | Réutilisé comme mise en situation illustrative ; pas de revendication client Okado. Diversification dans #912. |
| VIS-34 | Institut beauté | `blog/animation-institut-beaute.webp`, 1672×941, 63 568 octets. | Illustration existante réutilisée avec alt vide car décorative ; ne constitue pas un cas client. |
| VIS-35 | Boutique | `blog/animation-boutique-vetements.webp`, 1600×800, 293 218 octets. | Illustration existante, sans témoignage ni attribution client. Diversification photo dans #912. |
| VIS-36 | Résultat économique | Calculateur HTML/CSS dans `break-even.tsx`. | Valeurs et avertissements statiques identiques au simulateur courant ; ce n’est pas un simulateur de prototype. |
| VIS-37 | Carte tarifaire | HTML/CSS dans la page actuelle. | Conserve 20 € HT/mois en France, 24 € TTC à TVA 20 %, les inclusions et conditions affichées. |
| VIS-38 | Illustration finale | SVG à créer. | Aucun asset final inventé ; le CTA final emploie la couleur lavande et les composants typographiques existants. |

## Répétitions et limites de la bibliothèque

Plusieurs compositions réutilisent la même scène de restauration, les mêmes jeux téléphone et des illustrations beauté/boutique déjà présentes sur le site. Le dossier contient également `demo-beauty.webp` (622×1230, 65 394 octets), `demo-restaurant.webp` (622×1230, 49 568), `demo-retail.webp` ci-dessus, `game-beauty-pop.webp`, `game-noir-or-ticket.webp` (780×1688, 55 918), `game-noir-or-wheel.webp` (780×1688, 50 556), `game-nude-wheel.webp` (780×1688, 46 036), `beauty-rose-satin.webp` (900×1599, 53 056) et cinq vignettes de modèles beauté 480×720. Ils ne sont pas tous ajoutés à la page d’accueil.

La diversification des scènes, les cinq captures marchand manquantes, les témoignages et la sélection saisonnière restent non bloquants et sont isolés dans #912, #910, #911 et #913. La police Inter du prototype est un sous-ensemble latin self-hosté, copié depuis la sortie de build locale de la page pour maintenir sa fidélité visuelle sans appel de police externe.
