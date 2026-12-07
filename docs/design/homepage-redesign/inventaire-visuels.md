# Inventaire des ressources visuelles VIS-01 à VIS-38

Inventaire actualisé pour la maquette complète D+ du 4 décembre 2026. Les dimensions, formats, octets et empreintes SHA-256 de chaque fichier image se trouvent dans le [manifeste des ressources](d-plus/resources/asset-manifest.json) (81 fichiers). Les actifs réellement chargés par le prototype autonome sont listés dans [son manifeste](d-plus/mockup-complete/assets-manifest.json). Les sources, la qualité, la provenance, les alternatives et les limites sont décrites dans [le dossier des ressources](d-plus/resources/README.md).

| ID | Besoin SFD | Source, format et statut | Utilisation, qualité et suites |
|---|---|---|---|
| VIS-01 | Motif de roue | `d-plus/motifs/orbite-prune.svg`, `orbite-clair.svg` | Motifs vectoriels retenus, utilisés à petite échelle comme orbite décorative. Ne remplacent pas une roue fonctionnelle. |
| VIS-02 | Motif de surprise | `d-plus/motifs/orbite-mini.svg`, étoile de marque via Lucide | Le prototype utilise les motifs approuvés et l’icône existante, sans ajouter une nouvelle famille graphique. |
| VIS-03 | Parcours QR → cadeau | Compositions HTML/CSS dans `d-plus/mockup-complete/` | Les étapes et pictogrammes sont des éléments de mise en page, pas un nouvel asset exporté. |
| VIS-04 | Collection d’icônes | Icônes Lucide déjà utilisées par l’application | Aucune nouvelle bibliothèque. Conserver la même famille au développement. |
| VIS-05 | Hero | `mockup-complete/index.html` et `styles.css`; captures `screenshots/sections/hero-{1440,390}.webp` | Composition D+ complète : téléphone Le Bistro, affiche de démonstration, confirmation « 1 dessert » et orbite. Responsive dédié. |
| VIS-06 | Affiche avec QR | Exports A4/A5 réels sous `resources/merchant/vis-27-poster-export-{a4,a5}.png`; aperçus WebP du prototype | Affiche « Tentez de gagner un dessert ! ». QR de test réservé en `.test`, non utilisable en campagne. |
| VIS-07 | Smartphone roue | `resources/demos/restaurant-wheel-before.png`; copie optimisée `mockup-complete/assets/demo/wheel-restaurant.webp` | Vraie démo du scénario Le Bistro ; roue et dessert restent cohérents avec l’affiche et la confirmation. |
| VIS-08 | Smartphone ticket à gratter | `resources/demos/boutique-scratch-before.png`; `assets/demo/scratch-retail.webp` | Capture réelle d’un ticket boutique avant participation. Une autre capture sert à l’état roue boutique. |
| VIS-09 | Confirmation de gain | `resources/demos/gain-confirmation-phone.png`; `assets/demo/gain-confirmation.webp` | Capture réelle de la confirmation Le Bistro, recadrée sur « 1 dessert ». Aucun e-mail n’est envoyé. |
| VIS-10 | Remise de récompense | `resources/photos/source/vis-10-cafe-dessert-handoff.png`, dérivés WebP desktop/mobile | Scène générée et illustrative. Grande carte de fidélisation ; personnes et commerce fictifs, pas de témoignage. |
| VIS-11 | Joueur en boutique | Source générée `vis-11-boutique-smartphone.png`, composite corrigé, dérivés WebP desktop/mobile | Capture réelle de la roue boutique placée dans le téléphone par transformation de perspective et masque. Les pixels UI sont conservés ; la scène reste illustrative. |
| VIS-12 | Relation client | Recadrages authentiques `assets/merchant/consent-row-opted-in.webp` et `consent-row-no.webp` | Deux états lisibles issus de VIS-29, sans espace blanc inutile. Données synthétiques uniquement, signalées dans les alternatives et les documents de revue. |
| VIS-13 | Éditeur de jeu | `resources/merchant/vis-25-appearance-step-{desktop,mobile}.png`, copies WebP optimisées | Véritable étape Apparence et aperçu associé. Aucune option inventée ; l’extrait est aussi dans les quatre étapes et le Bento. |
| VIS-14 | Affiche et supports | `vis-27-poster-generator-{desktop,mobile}.png`, exports A4/A5, SVG source et QR | Interface et exports réels ; recadrés dans la galerie de fonctionnement et le Bento. URL des exports réservée aux tests. |
| VIS-15 | Jeu sur téléphone | Captures de roue restaurant, roue boutique, ticket boutique et modèles `VIS-20…23` | Vrais états d’avant-participation ; versions locales redimensionnées en WebP sans retouche du contenu d’écran. |
| VIS-16 | Gain et récupération | Confirmation et e-mail simulé VIS-09, données gains VIS-28 | Récit graphique du parcours ; e-mail `.test` et états synthétiques. Ne prouve aucun retrait réel. |
| VIS-17 | Fond de démonstration | CSS du chapitre démo et palette D+ | Fond lavande/clair retenu pour alterner avec le Hero et le Bento prune. Aucun asset abstrait ajouté. |
| VIS-18 | Démonstration | 3 états visuels dans `screenshots/demo/` à 1440 et 390 px | Captures authentiques de roue, ticket et gain. Contrôles de revue changent une image statique ; aucun moteur produit n’est embarqué. |
| VIS-19 | Conversion après gain | CTA de création existant repris dans la page statique | Le prototype illustre le lien d’inscription après les captures ; il ne crée ni transfert réel de données ni conversion après un gain produit. |
| VIS-20 | Nude Élégance | `assets/gallery/catalog-beauty-scratch-nude.webp` | Rendu de l’aperçu produit existant pour le catalogue de modèles. Le sous-ensemble marketing initial reste dans les ressources, mais le rendu de modèle complet est maintenant affiché. |
| VIS-21 | Dynamique (`classic`) | `assets/gallery/catalog-classic.webp` | Rendu du composant réel de prévisualisation, avec fixture de démonstration ; le titre suit le nom du sélecteur. |
| VIS-22 | Beauty Pop | `assets/gallery/catalog-beauty-pop.webp` | Rendu du composant réel de prévisualisation, rangé dans la disponibilité Beauté. |
| VIS-23 | Confetti | `assets/gallery/catalog-scratch-confetti.webp` | Visuel marketing boutique conservé comme repère d’une campagne existante ; il est identifié séparément et n’est pas présenté comme choix de nouvelle création. |
| VIS-24 | Tableau de bord | `resources/merchant/vis-24-dashboard-{desktop,mobile}.png`, recadrages WebP dont `assets/merchant/dashboard-overview.webp` | Vraie interface ; indicateurs et tableau synthétiques. Le cadrage publicitaire omet la mention de démonstration visible dans l’ancien cadrage ; le caractère synthétique reste documenté dans l’alt et les pièces de revue. |
| VIS-25 | Personnalisation | Captures authentiques desktop/mobile Apparence, liste des modèles et aperçu | Recadrages pertinents utilisés pour l’étape 1 et le Bento. Les sources complètes restent conservées dans `resources/merchant/`. |
| VIS-26 | Configuration des lots | Captures desktop/mobile d’une configuration de test complète : cinq lots, probabilités, stocks, coûts, conditions et validité | Interface réelle et valeurs synthétiques cohérentes, sans retouche artificielle. Le prototype montre un extrait lisible ; les vues complètes sont conservées. |
| VIS-27 | Générateur d’affiches | Captures authentiques desktop/mobile et véritables exports A4/A5 | Interface recadrée pour modèles + aperçu. Les exports utilisent une destination `.test` réservée, jamais pour diffusion réelle. |
| VIS-28 | Suivi des gains | `vis-28-gains-results.png` plus vues mobiles en attente, retirée et existante | Interface authentique de résultats, états et commandes ciblés, uniquement avec données synthétiques et e-mails réservés `.test`. Vue mobile distincte de VIS-29. |
| VIS-29 | Contacts et consentements | Extraits desktop/mobile de `vis-29-contacts-*`; recadrages WebP pleine largeur et lignes de consentement | Contacts et statuts de démonstration. Aucun CRM indépendant suggéré ; le rendu Relation client utilise deux lignes resserrées issues de l’écran authentique. |
| VIS-30 | Récompense restauration | `resources/photos/source/vis-30-cafe-reward.png`, WebP desktop/mobile | Cappuccino et tartelette illustratifs ; cadeau et établissement fictifs. Présenté avant la bibliothèque. |
| VIS-31 | Récompense beauté | Source D+ `d-plus/mockup-complete/assets/photos/vis-31-final.webp`, export applicatif `apps/landing-page/public/images/homepage/da-09-final/rewards/vis-31-beauty-gift-box.webp` | Coffret de soin photographié pour la maquette D+ (sérum et crème). Image générée et illustrative, sans marque ni attribution à un marchand réel. Elle remplace la scène antérieure de serviette remise. |
| VIS-32 | Récompense commerce | `vis-32-boutique-gift-handoff.png`, WebP desktop/mobile | Paquet cadeau de scène générée ; lot et commerce fictifs. |
| VIS-33 | Restaurant/café | `vis-33-cafe-interior.png`, WebP desktop/mobile | Photo générée dédiée au secteur, sans attribution à un établissement réel. |
| VIS-34 | Institut beauté | `vis-34-beauty-interior.png`, WebP desktop/mobile | Photo générée dédiée, lieu illustratif. |
| VIS-35 | Boutique | `vis-35-boutique-interior.png`, WebP desktop/mobile | Photo générée dédiée, lieu illustratif. |
| VIS-36 | Résultat économique | Composition HTML/CSS/JS de la section rentabilité | Le prototype reprend les champs, l’avertissement et la formule affichée par le composant de la PR ; mesures locales testées avec valeur alternative puis valeur initiale. |
| VIS-37 | Carte tarifaire | Composition HTML/CSS statique de la section prix | Copie des conditions et tarifs de la page PR au 3 décembre 2026. Aucun tarif de production n’est changé ; garder la source applicative comme vérité lors de l’intégration. |
| VIS-38 | Illustration finale | Motif orbite retenu et composition du CTA final HTML/CSS | Pas de nouveau SVG illustratif. Titre exact validé et motif signature existant ; aucune preuve sociale inventée. |

## Inventaire courant de la galerie de modèles

La galerie actuelle montre 39 modèles présents dans les sélecteurs du projet (19 roues et 20 tickets), plus l’exemple Confetti de campagne existante. Les aperçus des choix actifs sont capturés depuis `TemplateRenderingProof` / `CampaignLivePreview`. Le catalogue statique contient l’identifiant, le nom, la mécanique, les secteurs disponibles, la description et les références source dans [`catalog.json`](d-plus/mockup-complete/assets/gallery/catalog.json).

- **Roues :** 10 modèles communs, 6 dédiés à Beauté et 3 dédiés à Voyage.
- **Tickets à gratter :** 12 modèles communs, 5 dédiés à Beauté et 3 dédiés à Voyage.
- **Campagne existante :** Confetti conserve le visuel marketing boutique déjà présent, mais son identifiant est masqué des nouveaux sélecteurs.

Quatre autres identifiants du type produit sont retirés des nouveaux sélecteurs et ne sont donc pas comptés ni présentés comme choix actifs : Orbit néon, Soleil pop, Rayons soleil et Rayons rétro. Le [rapport d’arbitrages](d-plus/rapport-arbitrages-modeles-espace-marchand-2026-12-04.md) donne la liste nominative complète et explique le statut de chaque capture marchande. La sélection saisonnière dynamique reste suivie dans #913.

## Qualité et répétitions

Les photos ont des sources PNG conservées et des dérivés WebP adaptés aux cadrages du prototype. Les captures d’interface restent des captures locales authentiques en PNG dans le dossier source ; des WebP optimisés sont utilisés dans la maquette quand le texte reste lisible. Dimensions, poids et empreintes se vérifient fichier par fichier dans le manifeste. La banque photographique demeure illustrative ; témoignages authentiques et diversification restent suivis par #911 et #912. Les ressources et la sélection saisonnière ne modifient pas les fichiers applicatifs.
