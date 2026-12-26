# Refonte de l’accueil — inventaire des écarts à la maquette (#1080)

Référence : archive `okado-refonte-accueil (1).zip`, page `maquette/index.html`, styles `maquette/css/okado-accueil.css` et `docs/hero-option-b.css`, JavaScript et images. Contrôles effectués sur la branche de la PR, dans le navigateur, à 1440, 1280, 820 et 390 px de large ; les écrans et interactions ont également été vérifiés à 1280 × 720, 1280 × 600 et en mobile. L’inventaire ci-dessous relève les différences constatées section par section ; il ne constitue pas une garantie d’identité au pixel près sur tous les navigateurs et toutes les tailles.

## Illustrations et dimensions corrigées

- Les photographies de la maquette sont utilisées pour les trois scènes, les trois étapes et le commerçant. Les trois photos des cadeaux reprennent les mêmes images depuis leurs originaux 1 600 × 1 200, plus définis que les copies de l’archive (1 188 × 893). Les neuf visuels de l’éventail et les éléments animés des roues Café et Institut sont ceux de l’archive ; Boutique utilise désormais Noir et Or. Le plan du quartier et la grande roue finale sont identiques aux fichiers SVG de l’archive. Les images peuvent être redimensionnées et recompressées par Next.js selon l’écran.
- Les panneaux des étapes reprennent la largeur intérieure, les proportions, l’empilement et les hauteurs de référence ; les cartes cadeaux utilisent le rapport d’image de la maquette sur ordinateur et sur mobile. L’éventail reprend sa largeur, son rayon, ses dimensions et ses images. Le panneau Google a retrouvé sa hauteur, ses tailles de texte et ses cartes illustrées.
- L’anneau lumineux autour du bouton Jouer des deux roues de la maquette a été rétabli. Cet oubli ne figurait pas dans la liste précédente. La lueur est répétée en continu pour rester visible quand on atteint la démo ; la maquette ne l’anime que trois fois. Elle est désactivée lorsque la réduction des animations est demandée.
- Les sélecteurs de scénario mettent à jour le jeu et la photo sans provoquer de saut de page ; une nouvelle sélection réinitialise ce scénario. Sur mobile, les flèches déplacent le rail des modèles et la barre d’essai se masque devant le catalogue pour ne pas recouvrir ses commandes.

## Comparaison responsive et illustration marchande

Les règles de `maquette/css/` et les éléments HTML/SVG ont été comparés avec le rendu du site. Les seuils ont été contrôlés à 320, 390, 600, 760, 761, 768, 820, 960, 961, 1120, 1121, 1280 et 1440 px, avec des captures dans `evidence/1080/responsive-*` ; les formats 1280 × 720, 1280 × 600, tablette et mobile ont été inspectés. Les contrôles portent sur l’en-tête, le premier écran, la scène, les étapes, les avis, les cadeaux, les modèles, le tableau marchand, le tarif et l’appel final.

- À 1120 px et en dessous : navigation mobile, mosaïque marchande à deux colonnes, avec le tableau pleine largeur et la photographie en dernier.
- À 960 px et en dessous : en-têtes de section empilés, scène repositionnée avec téléphone à droite, cartes d’étapes non collantes, avis Google sur une colonne et pied de page sur deux colonnes.
- À 760 px et en dessous : en-tête et barre d’essai mobiles, titre équilibré, boutons pleine largeur, étapes et mosaïque marchande sur une colonne, cadeaux et modèles en rails horizontaux. Le tableau masque sa barre latérale comme dans la maquette.
- Le tableau marchand reproduit le HTML/SVG de la maquette : logo original, 248 participations, 61 gains, 37 retraits, courbe originale et trois lignes de gains. Ce n’est pas une image bitmap fournie dans l’archive. Les données d’exemple sont signalées ; les détails supplémentaires demeurent disponibles séparément.
- À 1280 px, les cartes tableau, scan, photo et relance mesuraient respectivement 762 × 580, 372 × 580, 665 × 420 et 470 × 420 px, contre 762 × 581, 372 × 581, 665 × 420 et 470 × 420 px pour la maquette. Les dimensions restent dépendantes du navigateur et du contenu.

## Apparitions au défilement

La maquette anime les en-têtes des étapes, cadeaux, modèles et de l’espace marchand, les cartes cadeaux et marchandes, le panneau tarif et le panneau final. Ces éléments reprennent son fondu de 0,8 s et sa remontée de 34 px sur 0,9 s, avec la même courbe et le même seuil de déclenchement (8 % avant le bas de l’écran). Chaque élément apparaît une seule fois ; les éléments déjà dans l’écran à l’ouverture ne sont pas masqués. Les préférences de réduction des animations, le chargement sans JavaScript et la navigation au clavier laissent le contenu accessible. Les captures `animation-apres-1280x720.png` et `animation-apres-390x844.png` ont été inspectées dans le cadre de navigation.

## Différences restantes, dans l’ordre de la page

### Navigation et premier écran

- La navigation reprend les seuils et la présentation de la maquette, y compris le fond crème opaque #faf7f2, sans flou ni bordure, et les couleurs des liens. Le contenu du menu reste celui du site et le bandeau de consentement est conservé. La barre mobile reprend son texte et se masque devant le catalogue, les tarifs, le panneau final, le pied de page et les préférences cookies pour préserver les commandes.
- Le hero suit l’option B : photo plein cadre et texte superposé au-delà de 960 px ; sur tablette et mobile, la composition suit les règles principales de la maquette. Des différences fines de rendu peuvent subsister selon le navigateur.
- Les quatre repères sont présents ; le libellé affiche 40+ modèles ; le catalogue contient 40 modèles marchands et six inspirations marketing. Le propriétaire a indiqué que ce chiffre ne constitue pas un point bloquant. Le prix est localisé pour la France et le Canada.

### Démonstration

- Trois scénarios sont proposés : Café et Institut avec une roue, Boutique avec un ticket. Le sélecteur de mécanique est masqué sur l’accueil. Les autres pages conservent leurs parcours propres.
- Comme demandé, Boutique conserve le visuel Noir et Or choisi précédemment, à la place du ticket Boutique beige de la nouvelle archive. Son ticket est adapté à ce fond. Café et Institut reprennent les roues et arrière-plans de la maquette.
- Jouer lance directement la roue ou le grattage ; le fond du jeu reste affiché. Le volet « Bravo ! » puis l’aperçu simplifié de l’e-mail reprennent la maquette, sans formulaire de données fictives ni écran intermédiaire. Aucun lot réel, avis ou e-mail n’est transmis.
- Le bouton extérieur de redémarrage et la mention visible de simulation ont été masqués à la demande du propriétaire ; « Rejouer » reste disponible dans les volets. L’indication de simulation reste accessible aux technologies d’assistance. La scène mobile reprend la hauteur de 690 px de la maquette.
- Le ticket Boutique est directement grattable sur une feuille dorée et propose « Révéler sans gratter » ; il conserve le fond Noir et Or. Les gains des roues Café et Institut suivent les cases choisies. La durée et le nombre de tours ainsi que le seuil de grattage restent ceux du moteur de démonstration ; contrairement à la maquette, les variantes de lots ne sont pas toutes simulées. Les images du hero ne disposent pas des variantes de largeur ni du préchargement de l’archive.

### Comment ça marche

- Les quatre titres, numéros, textes et photos correspondent à la maquette. Les illustrations de l’éditeur et de validation sont des reconstitutions HTML/CSS : couleurs, contour du téléphone, ombres, détails du tableau, icône de validation et texte « Données d’exemple » peuvent différer. L’indication de données d’exemple est conservée.
- Le titre de section porte en plus le libellé « Comment ça marche ». Les espacements, le recadrage des images et le positionnement des cartes pendant l’empilement peuvent varier selon la hauteur et le navigateur.

### Avis Google

- Les textes visibles sont ceux de la maquette. Le plan et le fond du téléphone utilisent ses fichiers. La fiche de lieu, les étoiles, le champ de saisie et le feuillet du téléphone sont reconstitués : leur dessin, leur police, leurs contours, leurs ombres et leur position ne sont pas strictement identiques. Ce sont des éléments illustratifs, pas une publication d’avis réelle.

### Cadeaux

- Les photos et les neuf exemples visibles reprennent la maquette, ainsi que leurs prix, probabilités et libellés courts. L’intégralité des suggestions et leurs conditions détaillées reste accessible sous « Voir plus d’idées de lots », commande absente de la maquette. Les dimensions, les arrondis, les interlignes et les marges peuvent encore varier légèrement.

### Modèles

- Les neuf modèles, leurs noms, les filtres, le compteur, les flèches et l’éventail reprennent l’archive. Les cartes sont redimensionnées par l’optimisation d’images de Next.js ; le contour et l’ombre du téléphone peuvent différer légèrement. La navigation au clavier et la synchronisation du compteur avec le glissement tactile sont conservées en plus de la maquette.
- Un lien supplémentaire déplie le catalogue complet et ses filtres/aperçus ; il n’existe pas dans la maquette. Le bouton de personnalisation conduit toujours à l’inscription, comme dans l’archive.

### Espace marchand

- La photographie, le logo et les éléments du graphique viennent de la maquette ; le tableau, le scan/PIN et la carte de relance sont reproduits en HTML/CSS/SVG. Quelques libellés précisent que les données sont fictives et que les gains sont éligibles ; des écarts fins de police et d’ombre peuvent subsister.
- Un lien supplémentaire ouvre les outils marchands détaillés, absents de la maquette. La hauteur de la relance varie selon les libellés et la largeur.

### Tarif et simulateur

- Le panneau, le grand prix, les cinq avantages, les actions et la carte blanche du simulateur reprennent la composition et les libellés français de la maquette. Le prix et les mentions restent localisés France/Canada ; la maquette illustre uniquement la France. De légères différences de police, d’icônes et de dimension peuvent subsister selon le navigateur.
- Les bornes, pas, validations, messages d’erreur et calcul du simulateur restent ceux du produit. Les plages des curseurs sont respectivement 0–300, 0–100, 0–100 et 0–1000, contre 1–200, 1–100, 0–50 et 0–200 dans la maquette. Le calcul conserve sa précision existante ; la maquette arrondit la marge au centime avant de calculer le seuil. Les champs et leurs erreurs conservent leurs libellés accessibles.

### FAQ, appel final et pied de page

- Les sept premières questions et les neuf questions repliées suivent la maquette ; les réponses restent les réponses produit existantes ou le texte de la maquette. Le site conserve un libellé de section et des liens légaux supplémentaires ; certains espacements et formulations secondaires peuvent différer.
- L’appel final reprend le fond, les proportions et la roue SVG fournis ; certains libellés et liens secondaires restent ceux du site. « Tester un jeu » mène à la démo sans lancement automatique.
- Le pied de page reprend le nombre de colonnes responsive de l’archive ; ses liens, mentions légales et préférences cookies restent ceux du site. Le suivi des clics respecte le consentement existant.

## Vérification

Le lint et le build de `@okado/landing-page` passent. La suite navigateur démo, consentement et performances a obtenu 56 succès et 2 tests ignorés selon la plateforme ; la recette de l’accueil et les contrôles responsive ont obtenu 20 succès, et les contrôles complémentaires de sections et animations 6 succès et un test ignoré. Les ancres et l’audit d’accessibilité ont été vérifiés, avec une adaptation au fait que la scène commence directement sous l’en-tête dans l’option B.

Les [captures](evidence/1080) `option-b-hero-*`, `option-b-gain-*` et `option-b-email-*` documentent le hero et les trois scénarios, avec le cadre de navigation, à 1280 × 720, 1280 × 600 et en mobile ; des vues tablette et aux autres points de rupture ont également été inspectées. Les tests couvrent les fonds, l’absence d’écran intermédiaire et de sélecteur de mécanique, le gain, l’aperçu, le grattage tactile, le redémarrage, la navigation clavier, le mouvement réduit et l’absence de collecte réelle. Le résultat du Quality Gate distant reste à vérifier sur la PR. Aucun merge ni déploiement n’est effectué sans validation du propriétaire.

Reprise du ticket Boutique : sur le build final, 64 tests navigateur réussis et 4 ignorés selon la plateforme, dont le grattage à la souris et au toucher et les trois scénarios. Les deux tests ciblés de télémétrie passent, ainsi que le contrôle d’absence de collecte réelle et six contrôles de navigation, composition et animations. Les captures `ticket-boutique-*` montrent le ticket intact, partiellement gratté et le gain à 1280 × 720, 1280 × 600, tablette et mobile.
