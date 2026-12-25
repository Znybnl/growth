# Refonte de l’accueil — inventaire des écarts à la maquette (#1080)

Référence : archive `okado-refonte-accueil.zip`, page `maquette/index.html` et ses fichiers CSS, JavaScript et images. Contrôles effectués sur la branche de la PR, dans le navigateur, à 1440, 1280, 820 et 390 px de large ; les écrans et interactions ont également été vérifiés à 1280 × 720, 1280 × 600 et en mobile. L’inventaire ci-dessous relève les différences constatées section par section ; il ne constitue pas une garantie d’identité au pixel près sur tous les navigateurs et toutes les tailles.

## Illustrations et dimensions corrigées

- Les dix photographies de la maquette sont désormais utilisées : les trois scènes Café, Institut et Boutique ; les trois photos des étapes QR, jeu et remise ; les trois photos des cadeaux ; la photo du commerçant. Les neuf visuels de l’éventail, les éléments animés des deux roues et le ticket Boutique sont ceux de l’archive. Le plan du quartier et la grande roue finale sont identiques aux fichiers SVG de l’archive. Les images peuvent être redimensionnées et recompressées par Next.js selon l’écran.
- Les panneaux des étapes reprennent la largeur intérieure, les proportions, l’empilement et les hauteurs de référence ; les cartes cadeaux utilisent le rapport d’image de la maquette sur ordinateur et sur mobile. L’éventail reprend sa largeur, son rayon, ses dimensions et ses images. Le panneau Google a retrouvé sa hauteur, ses tailles de texte et ses cartes illustrées.
- L’anneau lumineux autour du bouton Jouer des deux roues de la maquette a été rétabli. Cet oubli ne figurait pas dans la liste précédente. La lueur est répétée en continu pour rester visible quand on atteint la démo ; la maquette ne l’anime que trois fois. Elle est désactivée lorsque la réduction des animations est demandée.
- Les sélecteurs de scénario mettent à jour le jeu et la photo sans provoquer de saut de page ; une nouvelle sélection réinitialise ce scénario. Sur mobile, les flèches déplacent le rail des modèles et la barre d’essai se masque devant le catalogue pour ne pas recouvrir ses commandes.

Mesures relevées en pixels dans Chromium, largeur × hauteur (le cadre de navigation est présent) :

| Élément | Maquette à 1280 | Page à 1280 | Maquette à 390 | Page à 390 |
|---|---:|---:|---:|---:|
| Scène de démonstration | 1239 × 602 | 1232 × 602 | 366 × 690 | 366 × 760 |
| Première carte d’étape | 1152 × 448 | 1152 × 448 | 350 × 652 | 350 × 655 |
| Première photo cadeau | 368 × 428 | 364 × 423 | 287 × 256 | 287 × 256 |
| Rail des modèles | 1280 × 656 | 1280 × 656 | 390 × 553 | 390 × 559 |
| Panneau avis Google | 1239 × 697 | 1239 × 738 | 366 × 1247 | 366 × 1298 |
| Panneau tarif | 1239 × 819 | 1239 × 815 | 366 × 1714 | 366 × 1697 |
| Carte du simulateur | 543 × 577 | 543 × 568 | 326 × 807 | 326 × 803 |

La scène mobile est volontairement plus haute pour les deux choix de mécanique supplémentaires. Les hauteurs des éléments textuels et le panneau Google restent dépendants du contenu et des polices ; les chiffres ci-dessus décrivent les écarts observés, sans prétendre couvrir toutes les largeurs.

## Différences restantes, dans l’ordre de la page

### Navigation et premier écran

- Le cadre de navigation, les menus, les liens, le bandeau de consentement et la barre mobile restent ceux du site. Leur largeur, leurs espacements, leur contenu et leur comportement ne reproduisent pas exactement ceux de l’archive. La barre mobile n’affiche pas le même texte et se masque devant le catalogue, les tarifs, le panneau final, le pied de page et les préférences cookies.
- Les libellés principaux du hero et ses deux actions sont ceux de la maquette, mais la taille du titre, ses marges, ses retours à la ligne et l’emplacement précis des actions peuvent différer suivant la largeur. L’animation de l’apparition initiale n’est pas identique.
- Les quatre repères sont présents ; le nombre affiché est 40 modèles disponibles au lieu de 46, car six éléments du catalogue sont des inspirations marketing. Le propriétaire a indiqué que ce chiffre ne constitue pas un point bloquant. Le prix est localisé pour la France et le Canada.

### Démonstration

- La maquette ne comprend que trois jeux : roue Café, roue Institut et ticket Boutique. La page conserve les six combinaisons métier/mécanique demandées : les trois combinaisons supplémentaires utilisent les visuels adaptés du moteur existant, car aucun visuel correspondant n’est fourni dans l’archive.
- La scène comporte donc un sélecteur supplémentaire roue/ticket et une commande de redémarrage. Sur mobile, sa hauteur est de 760 px contre 690 px dans la maquette pour laisser ces commandes accessibles ; elle s’agrandit à la fin du parcours pour le panneau de conversion.
- Dans la maquette, « Tester un jeu » lance directement la roue ou la révélation ; sur le site, il mène à la scène. Un écran « Avant de jouer » précède ensuite la partie. Le moteur conserve son formulaire de coordonnées fictives, sa confirmation, son aperçu d’e-mail et le panneau de conversion : la maquette montre des volets de gain et d’e-mail plus courts. Aucun lot réel, avis ou e-mail n’est transmis.
- Les gains des roues Café et Institut correspondent aux cases choisies de la maquette. La durée et le nombre de tours, les écrans de résultat, le ticket à gratter et les autres gains suivent le moteur existant et ne reproduisent pas toutes les animations ou variantes de lots de l’archive.
- Les photos de scène sont identiques, mais leur recadrage peut varier selon le format. La position des mentions de simulation et du redémarrage n’est pas celle de la maquette, qui n’a pas cette dernière commande. Les images du hero ne disposent pas des variantes de largeur ni du préchargement de l’archive.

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

- La photographie du commerçant est celle de la maquette. Le tableau de bord, le graphique, la liste des gains, le scan/PIN et la carte de relance sont reconstitués : le logo, les avatars, les valeurs, le tracé, les pictogrammes, les proportions, les couleurs et les ombres ne correspondent pas tous exactement au dessin fourni. Les données restent fictives et explicitement signalées.
- Les textes comportent quelques précisions produit ; un lien supplémentaire ouvre les outils marchands détaillés. Les dimensions de la mosaïque, notamment sa hauteur sur mobile, restent différentes de celles de l’archive.

### Tarif et simulateur

- Le panneau, le grand prix, les cinq avantages, les actions et la carte blanche du simulateur reprennent la composition et les libellés français de la maquette. Le prix et les mentions restent localisés France/Canada ; la maquette illustre uniquement la France. De légères différences de police, d’icônes et de dimension peuvent subsister selon le navigateur.
- Les bornes, pas, validations, messages d’erreur et calcul du simulateur restent ceux du produit. Les plages des curseurs sont respectivement 0–300, 0–100, 0–100 et 0–1000, contre 1–200, 1–100, 0–50 et 0–200 dans la maquette. Le calcul conserve sa précision existante ; la maquette arrondit la marge au centime avant de calculer le seuil. Les champs et leurs erreurs conservent leurs libellés accessibles.

### FAQ, appel final et pied de page

- Les sept premières questions et les neuf questions repliées suivent la maquette ; les réponses restent les réponses produit existantes ou le texte de la maquette. Le site conserve un libellé de section et des liens légaux supplémentaires ; certains espacements et formulations secondaires peuvent différer.
- L’appel final utilise la roue SVG fournie, mais sa taille, son recadrage, ses espacements et les libellés/liens secondaires ne sont pas garantis identiques. « Tester un jeu » mène à la démo sans lancement automatique.
- Le pied de page, la navigation, les mentions légales, les préférences cookies et leur disposition restent ceux du site ; ils ne sont pas une copie à l’identique du pied de page de l’archive. Le suivi des clics respecte le consentement existant.

## Vérification

Le lint et le build de `@okado/landing-page`, la vérification des sources et le contrôle de cohérence du catalogue passent. Les contrôles de composition du Quality Gate ont obtenu 14 succès ; les contrôles démo, consentement et performance ont obtenu 34 succès et 2 tests ignorés, puis les quatre cas corrigés ont été rejoués avec succès. Les essais complémentaires ont obtenu 16 succès et un test ignoré ; les deux tests ciblés de télémétrie passent. Pour la reprise du tarif, la recette de l’accueil, la matrice responsive et les contrôles de calcul France/Canada, de saisie et de tactile passent. Les [captures](evidence/1080), notamment les fichiers `audit-*` et `tarif-refait-*`, montrent les sections, les six combinaisons, les états du simulateur et les états de gain et d’e-mail. Le Quality Gate distant doit être vérifié sur la PR avant validation. Aucun merge ni déploiement n’est effectué sans validation du propriétaire.
