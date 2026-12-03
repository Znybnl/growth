# Lot de ressources D+ — revue propriétaire

**État :** prêt pour revue, 3 décembre 2026. La production de ce lot fait suite à la validation du Hero D+ et de Playfair Display. La maquette complète attend la validation propriétaire des ressources.

## Contenu

- `photos/source/` : PNG sources conservés. Pour VIS-11, les fichiers de base et la composition finale sont séparés.
- `photos/optimized/desktop/` : variantes WebP et AVIF 1440 × 960.
- `photos/optimized/mobile/` : variantes WebP et AVIF 960 × 1200.
- `merchant/` : captures de vrais écrans Okado, dont vues desktop/mobile, tableau de contact/gains et exports d’affiche.
- `demos/` : captures de l’expérience de démonstration roue, ticket à gratter, confirmation et e-mail simulé.
- `photos/contact-sheet-photos.png` et `merchant/contact-sheet-merchant.png` : planches de revue rapide.
- [Manifeste des fichiers](asset-manifest.json) : dimensions, formats, octets et empreintes SHA-256 de chaque image.
- [Provenance et droits](provenance.md) · [méthode de capture et limites](methode-de-capture.md).

## Photographies VIS-10, VIS-11 et VIS-30 à VIS-35

Les personnes et lieux sont des scènes illustratives générées, pas des clients ou établissements Okado réels. Les descriptions ci-dessous peuvent être reprises comme textes alternatifs, en adaptant la formulation au contexte où chaque image sera utilisée.

| ID | Fichier WebP desktop / mobile | Texte alternatif proposé | Usage et limite |
|---|---|---|---|
| VIS-10 | `vis-10-cafe-dessert-handoff.webp` / `.avif` | Scène illustrative : une personne travaillant dans un café remet un dessert à une cliente. | Mise en situation restauration ; ni témoignage ni client réel. |
| VIS-11 | `vis-11-boutique-smartphone.webp` / `.avif` | Scène illustrative : une cliente tient son téléphone dans une boutique, où s’affiche une roue de jeu Okado. | Seule l’interface affichée est une capture réelle du jeu de démonstration ; les personnes et la boutique sont générées. Voir [composition VIS-11](#vis-11--composition-avec-capture-produit). |
| VIS-30 | `vis-30-cafe-reward.webp` / `.avif` | Scène illustrative : un cappuccino et une tartelette sont servis sur une table de café. | Présente un exemple de récompense fictif, pas un lot client réel. |
| VIS-31 | `vis-31-beauty-reward-handoff.webp` / `.avif` | Scène illustrative : une professionnelle d’un institut remet une serviette pliée à une cliente. | Mise en situation beauté ; les personnes sont générées. |
| VIS-32 | `vis-32-boutique-gift-handoff.webp` / `.avif` | Scène illustrative : une personne en boutique remet un paquet cadeau à une cliente. | Mise en situation boutique ; ni marchand ni cliente réels. |
| VIS-33 | `vis-33-cafe-interior.webp` / `.avif` | Intérieur illustratif d’un café lumineux avec tables, chaises et comptoir. | Décor généré, ne pas l’attribuer à un commerce réel. |
| VIS-34 | `vis-34-beauty-interior.webp` / `.avif` | Intérieur illustratif d’un institut de beauté avec table de soin et serviettes. | Décor généré, ne pas l’attribuer à un commerce réel. |
| VIS-35 | `vis-35-boutique-interior.webp` / `.avif` | Intérieur illustratif d’une boutique indépendante avec étagères et comptoir. | Décor généré, ne pas l’attribuer à un commerce réel. |

Les originaux font 1536 × 1024 px. Chaque variante WebP fait moins de 285 Ko (desktop) ou de 207 Ko (mobile) ; chaque AVIF fait moins de 158 Ko (desktop) ou de 117 Ko (mobile). Les dimensions et poids exacts sont disponibles dans le manifeste.

### VIS-11 — composition avec capture produit

Le PNG de base `photos/source/vis-11-boutique-smartphone.png` a été généré avec un téléphone à écran vierge. La capture `demos/boutique-wheel-screen-source-for-vis11.png` provient de la roue boutique réelle de la démonstration locale. Ses pixels ont été projetés dans le téléphone pour produire `photos/source/vis-11-boutique-smartphone-composite.png` ; il ne s’agit pas d’une interface recréée par génération d’image. L’icône QR affichée est décorative et non fonctionnelle.

## Captures marchandes VIS-24 à VIS-29

Il s’agit de captures d’écrans réellement rendus par l’application Okado sur des routes locales de preuve, avec des fixtures synthétiques. Les cinq catégories demandées dans #910 sont VIS-25 à VIS-29 ; VIS-24 complète le contexte avec le tableau de bord. Aucun compte de production ni donnée de marchand/joueur réel n’a été utilisé.

| ID | Captures | Contenu visible | Texte alternatif proposé |
|---|---|---|---|
| VIS-24 | `vis-24-dashboard-desktop.png`, `vis-24-dashboard-mobile.png` | Tableau de bord avec jeux et indicateurs fictifs. | Tableau de bord Okado de démonstration avec les jeux et indicateurs d’un compte fictif. |
| VIS-25 | `vis-25-game-editor-desktop.png`, `vis-25-game-editor-mobile.png` | Éditeur avec roue, ticket et étapes de création. | Éditeur Okado de démonstration montrant les étapes et aperçus d’un jeu fictif. |
| VIS-26 | `vis-26-rewards-config-desktop.png`, `vis-26-rewards-config-mobile.png` | Lots et probabilités ; un exemple affiche un stock de test et des conditions d’utilisation. | Configuration fictive des lots Okado avec probabilités, stock et conditions d’utilisation. |
| VIS-27 | `vis-27-poster-generator-desktop.png`, `vis-27-poster-generator-mobile.png`, exports A4/A5 | Interface du générateur et fichiers exportés avec les helpers de production. | Générateur Okado de démonstration et aperçu d’une affiche pour un commerce fictif. |
| VIS-28 | `vis-28-gains-results.png` | Liste synthétique de gains, statuts et préférences de consentement. | Tableau de gains Okado de démonstration avec statuts fictifs et indicateurs de consentement. |
| VIS-29 | `vis-29-contacts-desktop.png`, `vis-29-contacts-mobile.png` | Liste de contacts avec quatre enregistrements factices. | Liste de contacts d’un compte Okado de démonstration, composée d’enregistrements fictifs. |

Tous les noms et adresses affichés sont des fixtures de test ; les adresses utilisent le domaine réservé `.test`. Aucun résultat ou volume affiché ne constitue une preuve commerciale.

### VIS-27 — affiche et supports

`vis-27-poster-generator-desktop.png` et `vis-27-poster-generator-mobile.png` montrent l’interface réelle. `vis-27-poster-export-a4.png` (2480 × 3508) et `vis-27-poster-export-a5.png` (1748 × 2480) ont été rendus à partir des fonctions de production. Les sources SVG de l’affiche et du QR sont jointes.

Le QR des exports mène à `https://example.test/okado-demo/vis-27`, une destination de test réservée qui ne représente pas un jeu accessible. Le QR de la prévisualisation visible dans les captures d’interface est un visuel statique de la fixture. Ne pas utiliser ces fichiers pour une campagne réelle.

## Démonstrations VIS-15 et VIS-16

Les images de `demos/` sont des captures de la démo interactive locale, pas des illustrations de comportements inventés.

| État | Fichier | Limite |
|---|---|---|
| Roue restaurant avant participation | `restaurant-wheel-before.png`, `restaurant-wheel-phone-screen.png` | Jeu de démonstration fictif Le Bistro ; aucune participation réelle. |
| Roue boutique avant participation | `boutique-wheel-before.png`, `boutique-game-phone-screen.png` | Boutique fictive ; l’écran source VIS-11 est inclus séparément. |
| Ticket boutique avant participation | `boutique-scratch-before.png`, `boutique-scratch-phone-screen.png` | Interaction capturée à l’état initial. |
| Confirmation du gain avec CTA contextuel | `gain-confirmation-with-contextual-cta.png`, `gain-confirmation-phone.png` | Confirmation fictive ; CTA affiché mais non activé lors de la capture. |
| E-mail de gain simulé | `simulated-gain-email-phone.png`, `simulated-gain-email-screen.png` | Vue de démonstration locale ; aucun e-mail n’a été envoyé. |

Le jeu, le segment gagnant, le gain et l’e-mail illustrés correspondent au même exemple lorsqu’ils sont regroupés. L’e-mail contient une adresse fictive en `.test`. Aucun QR de récupération réel n’est fourni.
