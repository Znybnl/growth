# Refonte de l’accueil — inventaire des écarts à la maquette (#1080)

Référence : archive `okado-refonte-accueil.zip`, page `maquette/index.html` et ses fichiers CSS, JavaScript et images. Contrôles effectués sur la branche de la PR, dans le navigateur, à 1440, 1280, 820 et 390 px de large ; les écrans et interactions ont également été vérifiés à 1280 × 720, 1280 × 600 et en mobile. L’inventaire ci-dessous relève les différences constatées section par section ; il ne constitue pas une garantie d’identité au pixel près sur tous les navigateurs et toutes les tailles.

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
- Les libellés, les tailles et les retours à la ligne du hero suivent la maquette. L’animation de l’apparition initiale n’est pas identique ; des différences de rendu peuvent subsister selon le navigateur.
- Les quatre repères sont présents ; le libellé affiche 40+ modèles ; le catalogue contient 40 modèles marchands et six inspirations marketing. Le propriétaire a indiqué que ce chiffre ne constitue pas un point bloquant. Le prix est localisé pour la France et le Canada.

### Démonstration

- La maquette comprend trois jeux. À la demande du propriétaire, la page conserve les six combinaisons métier/mécanique : chaque ticket partage le fond de sa roue et Boutique utilise le visuel Noir et Or. Les tickets sont adaptés aux trois univers ; ils ne sont pas fournis sous cette forme dans l’archive.
- La scène comporte donc un sélecteur supplémentaire roue/ticket et une commande de redémarrage. Sur mobile, sa hauteur est de 760 px contre 690 px dans la maquette pour laisser ces commandes accessibles ; elle s’agrandit à la fin du parcours pour le panneau de conversion.
- Dans la maquette, « Tester un jeu » lance directement la roue ou la révélation ; sur le site, il mène à la scène. Un écran « Avant de jouer » précède ensuite la partie. Le moteur conserve son formulaire de coordonnées fictives, sa confirmation, son aperçu d’e-mail et le panneau de conversion : la maquette montre des volets de gain et d’e-mail plus courts. Aucun lot réel, avis ou e-mail n’est transmis.
- Le redémarrage annule la rotation en cours, réinitialise la roue, le ticket et les étapes, et rend le focus à Jouer. Les gains des roues Café et Institut correspondent aux cases choisies de la maquette. La durée et le nombre de tours, les écrans de résultat, le ticket à gratter et les autres gains suivent le moteur existant et ne reproduisent pas toutes les animations ou variantes de lots de l’archive.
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

Le lint et le build de `@okado/landing-page` passent. La suite navigateur relative aux démos, au consentement et aux performances a obtenu 38 succès et 2 tests ignorés selon la plateforme. Les contrôles de composition, d’accessibilité, du tarif et de la refonte ont été exécutés ; un contrôle du panneau marchand détaillé a mis en évidence une régression à 767 px, corrigée puis rejouée. Le test responsive couvre les 13 largeurs listées ci-dessus, l’absence de débordement, les changements de grille et les éléments de l’illustration marchande. Les [captures](evidence/1080) `responsive-*` conservent les états des sections dans le vrai cadre de navigation. Le résultat du Quality Gate distant reste à vérifier sur la PR. Aucun merge ni déploiement n’est effectué sans validation du propriétaire.

Dernière reprise de la démonstration : les six combinaisons et le redémarrage ont été contrôlés sur ordinateur, tablette et mobile. Les tests parcourent aussi les gains et e-mails, la rotation interrompue, la navigation clavier et le grattage tactile. Les originaux des trois photos de lots sont servis avec une qualité de 90 et une largeur vérifiée à une densité de 2 ; captures `demo-*` et `cadeaux-haute-definition-*`.
