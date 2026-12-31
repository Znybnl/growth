# Produit — Okado

<!-- impeccable:product-schema 1 -->

## Platform

web

## Présentation des écrans marchands — #1113

L’accueil garde « Créer un jeu » en haut à droite sur ordinateur et propose
un accès direct au retrait ainsi qu’une alerte de stock compacte. Les actions
de création et de diffusion propres à chaque étape restent disponibles.
Sur Mes jeux, les filtres par statut et leurs comptages précèdent la recherche
sur ordinateur et sur mobile. Les deux vues de caisse partagent une navigation
lorsque la caisse fidélité est accessible et présentent les étapes à suivre
pour le retrait ou le scan. La maquette sert de référence de présentation.

Sur Mes jeux (#1158), les onglets de statut, la recherche par nom ou texte,
le filtre par type et la liste partagent une même surface. Les compteurs de
statut portent sur les jeux qui correspondent à la recherche et au type choisis.
Le tableau distingue le jeu, son statut et ses actions. Sur mobile, chaque
carte présente les quatre indicateurs et les actions du jeu.

## Supports visuels — #990 (complément de #972)

Le marchand peut créer une PLV portrait (1024 × 1453) ou carrée (1024 × 1024).
Le portrait propose la PLV personnalisable, le flyer Poké, le flyer repas,
l’affiche cadeau, Botanique, l’affiche jeu ticket et l’affiche basique ; le carré propose la PLV personnalisable et le flyer Poké carré. Élégance est masqué dans la galerie ; ses réglages déjà enregistrés restent lisibles.
Botanique reprend les feuillages de l’affiche Botanique éditorial et propose un
texte de bulle personnalisable. Élégance reprend son fond ivoire et champagne.
Les deux modèles reprennent le pied de page et la zone de logo de l’affiche
cadeau, avec une typographie à empattements agrandie et des couleurs distinctes.
Le QR de Botanique est centré ; celui d’Élégance est aligné à gauche. Le titre
de l’affiche cadeau est centré.
L’affiche jeu ticket reprend le SVG fourni et son titre fixe « Jouez & gagnez » ;
le texte en bas est personnalisable. La couleur principale colore les textes et
la couleur secondaire le panneau de fond. Le macaron indique « Scannez le QR code ».
Le QR de campagne conserve un fond blanc et la couleur secondaire est mémorisée
pour chaque modèle, y compris après changement de modèle et enregistrement.
L’affiche basique utilise le même médaillon de logo et le même traitement du
titre que la PLV personnalisable : Impact en graisse 500, sans étirement, avec
répartition automatique sur trois lignes et réduction si nécessaire. Le titre
est centré entre le bas du logo et le cadre QR. Sa couleur principale, noire par
défaut, modifie le contour du QR, dont les modules restent foncés sur fond blanc.
Son titre est personnalisable.
Dans l’en-tête du wizard et le menu d’actions des jeux, l’entrée « Affiche »
est masquée ; « Supports visuels » reste disponible.
Depuis l’accueil marchand, « Personnaliser l’affiche » ouvre les Supports visuels
du jeu. Le téléchargement de l’affiche se fait depuis les Supports visuels.
L’accueil réaffiche le QR code déjà chargé quand le marchand rouvre la popin
du même jeu sur la même page (#1109).
Les modèles portrait se parcourent par pages de trois dans un carrousel ; les
points permettent de passer d’une page à l’autre. Les miniatures gardent le
dimensionnement de la grille précédente et s’adaptent à l’espace disponible.
Les étapes restent sur une seule page et l’aperçu fixe reste à droite sur grand
écran, visible pendant son recalcul.

La couleur principale et le texte sont indépendants pour chaque modèle.
La couleur principale est #0401AD par défaut sur les trois premiers modèles
portrait et les deux modèles carrés. L’affiche cadeau conserve sa couleur
principale vert foncé #143F3C, issue du SVG. La PLV personnalisable conserve un QR à fond blanc et
n’utilise pas de couleur secondaire ; son titre utilise Impact en graisse 500,
sans espacement ajouté entre les lettres. Les libellés des lots utilisent aussi
Impact. Le titre se répartit automatiquement sur 3 lignes au maximum ; les lignes conservent leur largeur naturelle et respectent une marge de 50 unités SVG par côté. La taille diminue uniformément uniquement si nécessaire pour tenir sur trois lignes.
Les retours à la ligne saisis sont respectés sur la PLV et l’affiche basique.
Les titres des flyers Poké portrait et repas acceptent jusqu’à 50 caractères et
se répartissent automatiquement sur deux lignes. Les affiches cadeau et
Botanique acceptent jusqu’à quatre lignes pour le titre.
L’interligne reste proportionnel au format. Les cartes de modèles ne laissent
pas de gouttière autour du visuel et leur hauteur diminue sur petits écrans.
Les flyers Poké ont une couleur secondaire blanche par défaut, un titre initial
« GAGNEZ VOTRE / PIZZA » et une photo Pizza optimisée en WebP. La photo et les
deux lignes de texte sont personnalisables ; le surlignage suit la longueur
de chaque ligne. La photo reste propre à chaque modèle.

Le flyer repas portrait affiche par défaut « GAGNEZ DES / CADEAUX » sur la
photo fournie optimisée en WebP. L’affiche cadeau reprend le visuel fourni, sa
miniature conserve son vert foncé #143F3C et son titre initial « SCANNEZ, JOUEZ,
RÉCUPÉREZ VOTRE CADEAU ! » se répartit automatiquement sur quatre lignes au
maximum. L’image de fond du modèle est affichée à 65 % d’opacité. Le titre reste
modifiable dans le formulaire. Le marchand peut remplacer
l’image du flyer repas dans « Image principale » ; son image et son titre restent
indépendants des autres modèles. Son QR code et la couleur secondaire restent
inchangés.
Le logo du jeu est placé automatiquement lorsqu’il est disponible, sauf sur l’affiche jeu ticket qui ne comporte pas de logo. Les autres modèles partagent un même rendu : logo image agrandi de 15 %, recadré dans le médaillon circulaire ; logo texte Impact/Anton en graisse 700, agrandi et sans étirement horizontal. Le QR code
renvoie toujours à la page de diffusion du jeu. Les réglages restent séparés
par format et à côté des paramètres existants du jeu. Modifier la couleur ou
l’image d’un modèle n’affecte ni les autres modèles ni l’ancien éditeur
d’affiches A4/A5, qui reste accessible depuis la PLV. La PLV ne modifie pas la
page du jeu.
## Nouveaux jeux et galeries de modèles — #1017 et #1018

Les miniatures des tickets utilisent le même format que celles des roues. Coffre néon, Corail et Cadeau lilas figurent dans Généralistes. Les nouveaux tickets utilisent le sous-titre « Grattez pour tenter de gagner de nombreuses surprises ! ». Le texte principal des nouveaux jeux commence à 44 px ; Signature, Signature Glossy, Coffre néon, Corail et Cadeau lilas utilisent Poppins par défaut. Les paramètres des jeux enregistrés restent inchangés. Un nouveau dégradé commence en diagonale ascendante.

## Lisibilité du Wizard — #1015 et #1016

La navigation horizontale aligne les numéros et leurs libellés. Dans Apparence, le fond natif actif d’un modèle est affiché comme image sélectionnée dans Arrière-plan, sans remplacer les fonds personnalisés enregistrés. Les champs de couleur gardent leur bordure visible. Le lien de relance ouvre Mon compte dans un nouvel onglet.

## Valeurs initiales du Wizard — #1012 et #1013

Les nouveaux jeux commencent avec le titre « JOUEZ & » puis « GAGNEZ » sur la ligne suivante et le sous-titre « Tournez la roue pour tenter de gagner de nombreuses surprises ! ». Le bouton du modèle Nude & Or utilise sa couleur secondaire #F8F3EA. Les textes et couleurs enregistrés des jeux existants sont conservés. Dans Arrière-plan, les choix sont présentés dans l’ordre Couleur, Dégradé, Image.

## Personnalisation de l’apparence des jeux — #998 à #1001

Dans l’étape Apparence du Wizard, les réglages sont regroupés par tâche dans
l’ordre Fond, Logo, Textes et typographie, Roue ou Ticket à gratter, puis
Espacements. Chaque groupe peut être ouvert ou replié séparément ; son résumé
reflète la configuration en cours. Les contrôles couleur et numériques communs
au Wizard et à l’éditeur classique gardent les mêmes règles de validation,
bornes et réinitialisation. Les restrictions de template restent visibles et
actives ; ces changements d’interface ne modifient pas le format des campagnes
déjà enregistrées.

## Rédaction de l’espace marchand

- Vouvoyer le marchand. Employer des phrases courtes, des verbes directs et un ton professionnel. Une description apporte une information utile à la décision ou à l’action.
- Suivre le [glossaire métier](GLOSSARY.md). « Mes jeux » désigne la rubrique, « jeu » une animation individuelle et « modèle » un choix d’apparence. Distinguer le lot configuré, le gain attribué et le retrait confirmé, ainsi que le QR code de diffusion, le code de retrait et le PIN marchand.
- Donner aux boutons un nom qui annonce le résultat de l’action. Employer « Enregistrer », « Publier » et « Prévisualiser » selon le comportement réel. Dans une confirmation, préciser la conséquence et conserver les avertissements nécessaires.
- Indiquer l’opération concernée par une erreur. Proposer une action suivante lorsque le marchand peut la réaliser sans risque. Pour les formulaires, rattacher l’aide ou l’erreur au champ concerné et préserver les noms accessibles. Distinguer chargement, échec et absence de résultats.
- Nommer les indicateurs selon leurs données et préciser la période ou le périmètre lorsque nécessaire. Distinguer scans, participations, contacts et consentements marketing. Un clic marketing mesure l’ouverture d’un lien. Afficher « Lots retirés » pour les lots dont le retrait est confirmé. Le taux de consommation rapporte ces lots aux lots gagnés.
- Vérifier les accords pour zéro, un et plusieurs éléments. Sur téléphone, tester les libellés dans leurs composants existants, en conservant les précisions métier et les explications des infobulles.

## Aide et contact des utilisateurs marchands — #813

Un utilisateur marchand connecté peut ouvrir « Aide et contact » depuis le menu
de l'application, sur ordinateur ou mobile. Il renseigne un objet et un message
pour signaler une anomalie, proposer une évolution ou demander de l'aide ; aucune
catégorie ni pièce jointe n'est demandée. La demande est envoyée à
`contact@okado.app` avec l'adresse du compte dans `Reply-To`. Le site public
conserve ses liens e-mail existants et n'a pas de formulaire de contact.

## Inscription marchand — #795

La page d’inscription présente le jeu, la diffusion et le suivi dans un panneau
illustratif sur ordinateur ; les résultats affichés sont fictifs. Le formulaire
reste prioritaire sur mobile. Depuis cette page, les boutons d’inscription e-mail
et Google demandent la case des conditions. Cette vérification est actuellement
limitée à l’interface : les API existantes ne vérifient ni ne conservent la preuve
de l’acceptation, notamment lors d’une création via la connexion Google. Voir
l’issue #795 avant de considérer ce point comme garanti côté serveur.

## Mon compte sur mobile — #766

La barre d'onglets et d'enregistrement est compacte ; les noms complets des
onglets restent accessibles. Un compte mono-établissement dispose d'un résumé
et de raccourcis vers les informations, liens marketing et PIN. L'ajout d'un
établissement demande confirmation si des modifications ne sont pas enregistrées.

## Modales de lots sur mobile — #765

La bibliothèque et l'éditeur de lot adaptent leurs zones fixes à la hauteur
disponible. En paysage de faible hauteur, l'éditeur peut défiler jusqu'aux
champs et aux actions ; les règles et valeurs des lots restent inchangées.

## Ergonomie mobile du SaaS — #760

Décision du propriétaire du 8 novembre 2026 : descriptions d'introduction masquées
sur téléphone, KPI Accueil/Résultats sur deux colonnes, graphique à axes lisibles,
conversion alignée avec scans/participations, cartes Campagnes compactes avec
recherche et statut. Le taux de consommation est masqué dans les cartes mobiles.
Le wizard garde Aperçu, Enregistrer et Plus dans sa barre mobile. Les aperçus
s'ouvrent dans un autre onglet, avec recours intégré si le navigateur le refuse.
Le brouillon de l'aperçu visuel n'est jamais sauvegardé implicitement. L'accès aux
préférences cookies reste dans le menu, sans rangée réservée sous le SaaS et sans
changer le consentement. Voir [analyse et recette](releases/2026-11-08-mobile-ux-760.md).

## Navigation du Wizard mobile — #762

Sur téléphone, la progression affiche un sélecteur compact avec l’étape courante,
le titre de l’étape reste le titre principal du formulaire et le nom de la
campagne reste visible en contexte. Dans Apparence, des liens rapides mènent aux
templates, couleurs/texte, logo et réglages avancés. Le template sélectionné
reste identifiable par son état sélectionné existant. Le desktop conserve sa
navigation habituelle. Voir [livraison et vérifications](releases/2026-11-08-mobile-wizard-762.md).

### Parcours Campagnes sur mobile — #763

La liste mobile propose des accès rapides Toutes, Actives et En pause avec leurs
comptages. Elle présente dix jeux par page et conserve recherche et statut dans
les liens de pagination. Les cartes mobiles affichent le type de jeu, les
participations et les gagnants ; lots utilisés et taux de consommation restent
dans le tableau bureau et les indicateurs détaillés. Aucun calcul ou statut n'est
modifié. Voir [implémentation et vérifications](releases/2026-11-08-mobile-campaign-list-763.md).

## Règles initiales et lisibilité des lots du wizard — #740

Les nouvelles campagnes commencent avec 7 jours entre deux participations.
Pour les agences de voyage, le gain est utilisable dès le jour du jeu ; pour
les autres secteurs, il est disponible à partir du lendemain par défaut. Dans
le wizard, la validité initiale est de 60 jours pour la Beauté et de 30 jours
pour les autres secteurs. Les campagnes existantes ou dupliquées conservent
leurs règles enregistrées, y compris les anciennes valeurs par défaut.
Le wizard masque le budget estimé ; les coûts des lots et les calculs existants
restent disponibles. L’explication détaillée du mode 100 % gagnant est accessible
dans une infobulle au clic, au survol et au clavier près du libellé.

## Couleurs propres aux templates — #737

Chaque template conserve ses couleurs par défaut ou choisies par le marchand.
Les changements de template et les allers-retours roue/ticket restaurent ces
réglages, y compris la couleur du logo et les fonds personnalisés. Le choix
d’Halloween conserve également le texte principal initial ou personnalisé.
Le mode et l’image de fond sont propres au modèle sélectionné et sont restaurés
au retour vers celui-ci. Les roues de Noël gardent leur palette principale de
template ; le verrouillage du sélecteur n’écrase pas une couleur déjà enregistrée.
Les logos texte des tickets Vert bouteille, Ivoire & champagne et Satin sont
plus lisibles grâce à une police agrandie dans leur médaillon.

## Ticket Halloween doré — #704

Le ticket `scratch-halloween-gold` réutilise le décor noir/or et la signature
Halloween de la roue, avec une pastille ronde recouverte de sa texture dorée.
Logo et textes, tailles et espacements restent personnalisables ; décor,
couleurs dorées du titre et du sous-titre, logo texte blanc et couleur de la
pastille sont fixes comme sur la roue Halloween. Police initiale Bodoni et
taille de titre habituelle des tickets. Disponible pour tous les secteurs dans
le wizard et l’éditeur. Le moteur de grattage et les règles de gain ne changent
pas. La sélection du modèle ne remplace jamais la promesse principale, même
si elle contient encore son texte initial. [Implémentation et recette](releases/2026-10-29-halloween-scratch-704.md).

## Présentation et découverte du site vitrine — #723

Le menu mobile regroupe les destinations et la connexion derrière un bouton
explicite ; le hero conserve sa promesse et son essai, et les sélecteurs de démo
utilisent des intitulés courts avec leurs noms accessibles complets. Les cartes
sectorielles montrent des extraits de cette démo ; la galerie conserve les six
rendus du catalogue et leur agrandissement. L’espace marchand est illustré par
une capture des vrais composants sur données synthétiques identifiées. La mise
en situation d’affiche est illustrative, sans témoignage ni client représenté.

Le panneau présente un résumé et les détails dépliables avec des choix de même
visibilité. Depuis la décision #862 du 28 novembre 2026, il précise que la mesure
PostHog cookieless limitée continue quel que soit le choix ; accepter ajoute le
flux avec cookies/profil marchand et Vercel Analytics. Rapport visuel :
[livraison #723](releases/2026-10-30-marketing-visual-polish-723.md).

## Template de roue initial — #804

Toute nouvelle roue d’un établissement Beauté, quel que soit son sous-secteur, commence avec **Nude & Or**. Les autres secteurs conservent leur défaut propre. Les campagnes et choix existants restent inchangés ; le marchand peut choisir un autre template.

## Nombre de secteurs des roues — #846

Tous les templates affichent un nombre pair de secteurs. Si une règle de template ou le nombre de résultats exige un total impair, le rendu l’arrondit au nombre pair supérieur et ajoute au besoin une répétition visuelle d’un résultat existant. Les chances et le tirage ne changent pas.

Moderne, Bicolore, Orbit néon et Soleil pop affichent tous les secteurs générés, y compris au-delà de 10 résultats distincts. Orbit néon et Soleil pop restent masqués du sélecteur actuel.

## Libellés de roue longs — #631

Dans le rendu partagé de la roue, un libellé qui manque de place dans son
secteur réduit uniquement sa propre taille de police. Les textes qui tiennent
conservent leur taille de référence. Le calcul utilise les dimensions SVG
réelles, le dégagement du bouton central, le bord et l'angle du secteur ;
aucun étirement horizontal ni modification du libellé enregistré, des chances
ou du tirage. Même composant pour la page de jeu et les aperçus.

## Refonte Beauty Pop — #626

La roue `beauty-pop` adopte un fond raster rose/fuchsia avec rubans, cadeaux
et reflets dorés, disponible aussi dans la bibliothèque. Le fond natif est
résolu à l'affichage ; une image manuelle ou une couleur de fond personnalisée
reste prioritaire et n'est pas propagée aux autres modèles. Les nouveaux choix
proposent Bodoni, un titre fuchsia et un logo/sous-titre prune. Les polices,
couleurs et espacements déjà mémorisés restent prioritaires ; aucun jeu n'est
réécrit en base. Le bouton brillant et les segments restent sans icône.
Les libellés utilisent la présentation radiale des autres roues Beauté ;
le sous-titre est resserré au centre, loin des rubans latéraux.
Le contour lumineux reste fixe pendant la rotation.
Le tirage, les lots configurés, les probabilités et le retrait sont inchangés.
[Référence, provenance et vérifications](design/beauty-pop-626.md).

## Téléchargements marchands — #596

Un clic sur un téléchargement QR de diffusion, affiche PNG ou export CSV ouvre
immédiatement une popin : préparation explicite, erreur/réessai ou transmission
du fichier au navigateur (pas une promesse de sauvegarde sur le disque).
Le QR est d’abord présenté comme une image scannable et enregistrable par clic
droit ; seul son bouton lance le téléchargement. Un brouillon reste identifié
comme à diffuser après publication. Le QR de prévisualisation reste séparé.
Les affiches modifiées conservent leur confirmation d’enregistrement préalable.
Fermer interrompt la préparation côté navigateur et empêche un téléchargement
tardif ; cela n’annule pas une sauvegarde déjà effectuée sur le serveur.
Les mêmes contrôles serveur s’appliquent au marchand et à l’administration.
La popin QR remplace temporairement Jeu prêt, sans empiler les fenêtres.

## Relance avant expiration — #304

Mon compte → Utilisateur affiche un réglage commun à tous les établissements : case décochée par défaut et nombre de jours avant expiration, initialement 7. La case est centrée verticalement sur son libellé, y compris si celui-ci passe sur plusieurs lignes (issue #927). Seul propriétaire/administrateur du compte peut sauvegarder ; les membres actifs consultent sans écrire. L’e-mail de service reprend le format du gain initial et est destiné au gagnant : une seule relance le jour civil J−N au passage quotidien, sans rattrapage d’un jour passé. Le propriétaire confirme le 12 octobre que 9 h est approximatif : planification Vercel Hobby, envoi Resend existant, aucun secret ou job Supabase à configurer. Les notifications personnelles de gains et leurs fréquences restent indépendantes. [Périmètre, horaires indicatifs et recette](releases/reward-expiry-reminders-304.md).

## Notifications de gains au marchand (Issues #473 et #484)

Décision propriétaire : réglage dans **Mon compte → Utilisateur**, unique et personnel à l’utilisateur, **désactivé par défaut** pour les comptes existants et nouveaux. Une préférence s’applique à tous les établissements auxquels cet utilisateur est autorisé à accéder. L’utilisateur peut cocher indépendamment une ou plusieurs options : à chaque gain, synthèse quotidienne (conseillée), hebdomadaire et/ou mensuelle. Les gains et e-mails restent séparés par établissement ; les synthèses suivent le fuseau local du site. Un même gain peut figurer dans chacune des synthèses choisies et générer en plus son alerte immédiate si elle est activée. Le destinataire est l’e-mail actuel du compte, pas celui du joueur ni une adresse libre.

Dans Pilotage → Voir la fiche, l’administrateur consulte la préférence globale de l’utilisateur de la ligne et sa date de modification, pour chacun des établissements accessibles affichés. Cette consultation reste en lecture seule, sans activation ni création de préférence ; l’absence de préférence affiche « Aucune (désactivées par défaut) ». Les réglages d’un autre utilisateur ne sont jamais mélangés, même au sein du même compte marchand. Une erreur de lecture est signalée et ne devient jamais un faux statut désactivé.

- Gains réels des roues et tickets seulement ; pertes et prévisualisations exclues. Activation non rétroactive.
- Décision propriétaire : synthèses lors d'un passage quotidien le matin (heure de France, horaire indicatif), sans garantie d'envoi exactement à 9 h ni changement de forfait. Veille / semaine précédente / mois précédent, selon le calendrier local du site ; aucun e-mail sans gain. Une exécution retardée rattrape les périodes closes. Les alertes à chaque gain restent envoyées après confirmation, sans attendre ce passage.
- Le listing complet est **directement dans l’e-mail**, une ligne par gain : date/heure locale, prénom et nom du participant, jeu, lot, et une seule colonne « Expiration / retrait ». Elle affiche « Récupéré » si le lot est retiré ; sinon sa date d’expiration, ou « Sans date d’expiration ». La date n’est jamais affichée pour un gain déjà récupéré. Au-delà de 40 lignes, plusieurs e-mails numérotés couvrent toute la période. Retour propriétaire du 6 octobre : les noms sont également présents dans l’alerte immédiate ; une identité absente n’est jamais déduite de l’e-mail. Pas d’e-mail du joueur, QR ou code de retrait ; le bouton Résultats exige une connexion et les droits sur le site.
- Chaque synthèse comporte aussi le KPI « Lots récupérés pendant la période », calculé par date effective du retrait (`redeemed_at`) et non par date de gain : un lot remporté précédemment mais retiré pendant la période est compté. Un bloc séparé liste le jeu, le lot et son stock courant pour les campagnes actives de l’établissement, distingue « Illimité » et signale clairement un stock épuisé. Ces instantanés sont figés avec le contenu de l’e-mail préparé.
- Aucun logo Okado dans les messages ; le nom de l’établissement identifie le site. Les synthèses utilisent « Les gains » et un objet précisant la journée, la semaine ou le mois réellement couverts. Le pied de page permet de modifier les options de fréquence ou de désactiver les notifications dans Mon compte, avec un lien authentifié vers le bon établissement.
- Chaque canal est indépendant et non rétroactif : ajouter une option ne réinjecte pas dans ce canal les gains antérieurs à son activation. Les jobs déjà préparés gardent leur fréquence et leur contenu pour les reprises. Désactiver une option annule ses envois en attente sans affecter les autres ; un e-mail accepté par le fournisseur ne peut pas être rappelé.
- L’alerte immédiate et les synthèses sont distinctes de l’e-mail de gain du joueur. Aucun changement au tirage, au stock, au retrait ou au consentement du participant.

## Présentation du site public — #601, 19 octobre 2026

Le site met en premier le bénéfice « donner une raison de revenir », avec une
description explicite des roues et tickets par QR code. Il s'adresse à plusieurs
secteurs : Beauté/bien-être, restauration et commerces locaux. Ce positionnement
ne crée ni programme de points ni promesse de visite ou de revenu supplémentaire.
La galerie présente de vrais rendus des modèles du produit sur données fictives,
en précisant les collections et les limites des personnalisations. Suite #607,
l’accueil montre des modèles Beauté, restaurant et boutique et propose un choix
de ces trois activités dans la démo locale. L’exemple Boutique utilise un ticket
à gratter, accessible aussi au clavier. Les six spécialités Beauté illustrent
les suggestions existantes ; leur CTA adapte un lot du parcours Beauté commun,
sans créer de campagne ni promettre une démo indépendante par spécialité.
Suite #608 : sur la page Beauté, le hero ne double plus le téléphone de la démo
et le rappel tarifaire suit celle-ci. La démo réutilise l’image satinée à pétales
du modèle produit Rose poudré (#462), pas seulement ses couleurs. Les mentions
explicatives retirées dans #605 restent absentes ; l’indication de simulation
reste hors du téléphone. Les modèles et les spécialités restent consultables.
Les idées restaurant/boutique sont des exemples à saisir, pas l’annonce d’une
nouvelle bibliothèque automatique. L’accueil présente le suivi de manière compacte ; les
synthèses et relances détaillées restent dans la page Beauté et l’aide publique.
L’offre publique reste 30 jours d’essai sans carte puis 20 € HT/mois en France,
sans engagement, avec les lots à la charge de l’établissement.

## Fiche d'identité

- **Vision** — Permettre à un commerce local d'animer ses visites en point de vente avec un jeu qu'il peut créer, diffuser et suivre lui-même.
- **Objectifs** — Proposer une animation à la clientèle, recueillir des contacts selon les choix du joueur et encourager des actions marketing. Donner au commerce les moyens de suivre les participations, les gains et les retraits.
- **Promesse principale** — Créer une roue de la fortune ou un ticket à gratter accessible sur mobile par QR code, gérer les lots et suivre les résultats dans le même espace marchand.
- **Hors périmètre actuel** : caisse/POS, gestion de paiement des clients du commerce, programme de fidélité généraliste et diffusion publicitaire.
- **Responsable produit et unique valideur des PR** : Pierre-Henri BRUNELLE.

### Utilisateurs et besoins

| Utilisateur | Situation et besoin |
|---|---|
| Responsable d'un commerce de proximité | Évaluer l'outil pour son établissement, puis configurer un jeu, préparer sa diffusion, gérer ses lots et consulter les résultats. Le site public présente des exemples pour la restauration et les instituts de beauté. |
| Marchand multi-sites | Choisir le bon établissement, déployer un jeu sur plusieurs sites et retrouver les réglages, stocks et résultats du site sélectionné. |
| Joueur | Ouvrir le jeu dans le navigateur de son téléphone depuis le QR de diffusion, comprendre les choix proposés, jouer, puis retrouver les conditions et le code de retrait en cas de gain. |
| Personnel du commerce | Ouvrir la page de retrait avec le QR présenté par le joueur, vérifier le gain et confirmer sa remise avec le PIN marchand. |
| Administrateur plateforme | Accompagner les marchands sur leurs jeux et suivre les incidents depuis Pilotage et Supervision, avec les accès et traces prévus pour ce rôle. |

## Parcours principaux

### Aperçu d'un jeu partagé

Les métadonnées de la page publique destinées aux aperçus sociaux associent le nom de l'établissement et la promesse visible du jeu dans le titre. La description reprend le sous-titre secondaire configuré pour la roue ou le ticket à gratter. Si l'un de ces textes est absent, il est omis du titre ou la description générique de la plateforme est conservée ; les prévisualisations privées ne publient pas les textes d'un brouillon.

### P-01 — Créer et publier un jeu

Suite #623 : un nouveau jeu ne contient plus « -10% PROCHAINE VISITE ».
L'étape Les lots présente directement les compositions adaptées à l'activité,
avec Équilibré recommandé. Consulter le détail puis utiliser une composition
est explicite ; aucun chargement de catalogue ne remplace les lots du brouillon.
Les suggestions individuelles, Mes lots et création manuelle restent disponibles,
y compris si le catalogue est vide ou en erreur. Les recettes standard par
secteur/sous-secteur/type sont documentées dans la [matrice #623](releases/2026-10-23-sector-prize-compositions-623.md).
Les suggestions affichées doivent correspondre au secteur de l’établissement :
une agence de voyages ne reçoit pas le catalogue Hôtellerie. Les alias
Restaurant et Restauration restent regroupés ; Mes lots conserve son historique.
Le bloc « Choisissez votre point de départ » est masqué quand le catalogue est chargé sans composition disponible ; ses états de chargement et d’erreur restent visibles (#781).

Bibliothèque de lots — #609 phase 3 : « Trouver des idées de lots » propose
Suggestions (par défaut) et Mes lots. Ce second onglet permet de copier les
récompenses des autres jeux de l'établissement actif, ou de l'établissement
assisté dans l'éditeur administrateur. Le stock initial limité est proposé à
confirmation et les copies sont indépendantes. Le jeu en cours est exclu de
l'historique ; aucun lot PERDU n'est créé.

Phase 4 : l’onglet Compositions propose Budget maîtrisé, Équilibré et Généreux
depuis le même catalogue actif de l’activité. Le marchand consulte les lots,
leurs chances et le coût moyen théorique indicatif avant application.
La composition reste un brouillon modifiable ; si des lots existent, un écran
de confirmation exige « Remplacer les lots ». Annuler n’altère rien.
L’option 100 % gagnant et les autres paramètres restent inchangés.
Phase5 : Budget estimé des gains affiche le coût moyen théorique par participation
et la projection pour100. Un coût inconnu produit une estimation incomplète,
avec accès au lot à renseigner, sans bloquer sa configuration. Les règles
regroupées conservent leurs valeurs et signalent les saisies hors limites.
L’état sans lot propose directement Compositions, Suggestions et création
manuelle ; Mes lots reste accessible. Aucun budget réel garanti selon les stocks
ou les retraits ; aucun simulateur de trafic personnalisé n’est ajouté.

- **Acteur** : marchand.
- **Déclencheur** : le marchand souhaite lancer une animation locale.
- **Résultat attendu** : le marchand choisit une roue ou un ticket à gratter, personnalise le jeu, définit les lots et leurs règles, puis ajoute des actions marketing s'il le souhaite. Il peut préparer une affiche A4/A5 et télécharger le QR de diffusion.
- **Mesure de réussite** : le jeu est prévisualisable avant diffusion et publiable uniquement lorsque les éléments obligatoires sont valides.

#### Présentation responsive du wizard — #600

Les actions Retour aux jeux, Enregistrer et Publier (selon l’étape et le mode)
restent accessibles dans une barre supérieure fixe au défilement, y compris
sur petit écran. La progression verticale mesure 250 px sur grand écran ; les
formats horizontal et compact sont conservés lorsque la place diminue.
La promesse et le sous-titre de roue affichent trois lignes de saisie par
défaut ; cette hauteur ne tronque pas les textes Beauté déjà autorisés.

L’aperçu du brouillon utilise un viewport CSS mobile utile de 390 × 740 px, commun
à la prévisualisation interactive, puis une mise à l’échelle du téléphone
entier. Les textes et les composants de roue gardent leurs dimensions mobiles,
indépendantes de l’écran du marchand. La hauteur de référence réserve une place
au navigateur mobile sans en dessiner l’interface ; elle n’impose aucune taille
à la vraie page de jeu. Le cadre du wizard ne dépasse pas 260 px de large.
Le sous-titre de roue est augmenté de 2 px dans les rendus public et aperçu,
en conservant les adaptations typographiques de chaque thème.
Cet aperçu visuel utilise uniquement
le brouillon en mémoire et n’effectue aucune participation ni sauvegarde.
Depuis #923, dès que la zone de travail atteint 900 px (environ 940 px de
fenêtre), le téléphone de prévisualisation reste affiché à côté du formulaire
dans une colonne de 200 à 260 px. Dans la disposition compacte, la progression
occupe la colonne du formulaire et la preview commence en haut de la seconde
colonne, pour rester visible dans la hauteur disponible. Entre 1024 et 1199 px
de fenêtre, la navigation générale du compte devient un tiroir ouvert par son
bouton ; les autres pages gardent leur navigation habituelle. Si la hauteur
disponible ne permet pas un téléphone lisible, le bouton Voir l’aperçu ouvre
toujours sa fenêtre adaptée. Le libellé Aperçu en direct et l’action Agrandir
sont retirés.
Les cartes de modèles Beauté et classiques partagent cadre, hauteur de visuel,
légende, sélection et mise au point clavier.

### P-02 — Participer à un jeu depuis un QR code

- Assistance administrative (issue #470) : « QR de diffusion » dans Pilotage → Voir les jeux, puis téléchargement dans le Wizard administrateur et après son enregistrement. Ce fichier SVG mène au jeu public du bon établissement ; le « QR de test » reste séparé. Un brouillon reste non publié et un avertissement demande d’attendre sa publication avant diffusion. Le bouton signale le téléchargement en cours et affiche une erreur en cas d’accès refusé ou de connexion interrompue, sans enregistrer un fichier JSON/HTML à la place du QR.

- **Acteur** : client.
- **Déclencheur** : le client scanne le QR code de diffusion du jeu.
- **Résultat attendu** : le joueur voit l'action marketing prévue pour cette visite, le cas échéant, puis joue et connaît son résultat. La publication d'un avis reste facultative.
- **Mesure de réussite** : la participation est comptabilisée une seule fois et respecte le délai entre deux participations.
- #496 : les perdants sans coordonnées et les gagnants qui abandonnent le formulaire restent des participations. Le scan est une ouverture, pas une partie ; le ticket compte au premier grattage. Les écrans Accueil, Mes jeux, Résultats et leurs courbes/sélecteurs utilisent les parties, tandis que « Contacts récents » et les exports restent limités aux saisies.

### P-03 — Collecter un contact

- **Acteur** : client puis marchand.
- **Déclencheur** : la collecte d'e-mail avant le jeu est activée, ou le client remporte un lot nécessitant l'envoi d'un e-mail.
- **Résultat attendu** : les coordonnées effectivement saisies et le choix de consentement sont visibles dans les résultats du marchand. La collecte avant jeu et les coordonnées demandées pour envoyer un gain répondent à deux besoins distincts.
- **Mesure de réussite** : le consentement à la prospection est recueilli séparément, de manière facultative et avec une case décochée par défaut. Le joueur peut participer, recevoir et retirer son gain quel que soit ce choix.

### P-04 — Attribuer et retirer un lot

- **Acteur** : client et personnel du commerce.
- **Déclencheur** : un client remporte un lot puis le présente au commerce.
- **Résultat attendu** : le personnel consulte le lot, vérifie ses conditions, saisit le PIN marchand et valide le retrait. En cas de gain expiré ou pas encore disponible, le retrait exceptionnel affiche la cause normale de blocage, le motif obligatoire et les conséquences journalisées avant confirmation ; les gains déjà retirés ou invalides restent exclus.
- **Mesure de réussite** : un retrait est journalisé, non rejouable et les exceptions de validité sont explicites.
- **Réception du gain (Issues #449 / #558)** : après un gain, le formulaire propose « Recevoir mon gain » (20 px, graisse 700). La première popin « Félicitations ! Vous avez remporté… » n’affiche pas de bloc de conditions d’utilisation (#558) ; les conditions restent disponibles dans la confirmation détaillée, le retrait et l’e-mail. Après un enregistrement réussi, il ouvre directement la confirmation détaillée, sans étape « Suivant ». Si les coordonnées ont été saisies avant le jeu via la collecte d’e-mail, l’annonce du gain avec « Suivant » est conservée avant cette confirmation. Cette règle s’applique à la roue et au ticket, en jeu réel et en prévisualisation ; un échec d’enregistrement ne permet pas d’accéder à un gain confirmé. La confirmation « Votre gain est confirmé ! » annonce « Vous allez recevoir votre gain par e-mail (vérifiez vos spams). », regroupe les dates et conditions de retrait, puis présente le QR code avec « Enregistrer mon QR code » et « Présentez ce QR code lors de votre rendez-vous. », sans mention supplémentaire « Conservez ce QR code… ». Le code de retrait reste disponible, plus discret, en bas. Cette présentation ne modifie ni l’attribution, ni le consentement, ni l’envoi de l’e-mail.

### P-05 — Prévisualiser sans impact métier

- **Acteur** : marchand.
- **Déclencheur** : le marchand ouvre la prévisualisation ou son QR code de prévisualisation.
- **Résultat attendu** : il teste le parcours complet, y compris l'e-mail de gain, sans modifier les stocks ni les indicateurs de production.
- **Mesure de réussite** : les participations de prévisualisation restent isolées des données de production.

**Télécharger le visuel de l’aperçu — #920** : depuis l’aperçu du jeu, le marchand peut télécharger l’image de la page prévisualisée au format PNG avec le bouton « Télécharger l’aperçu ». L’image reprend la largeur réellement affichée, sans débordement horizontal rogné ni gouttière de barre de défilement, et le contenu vertical complet. Elle ne contient pas la barre de l’éditeur, le bandeau de prévisualisation ni l’interface du navigateur ; elle est produite à trois fois la résolution CSS. L’action est accessible dans la popin desktop et dans l’aperçu plein écran sur mobile, pour la roue et le ticket à gratter. Le téléchargement ne publie pas le jeu et ne modifie aucune donnée du jeu ou de prévisualisation.

### P-06 — Piloter plusieurs établissements

- **Acteur** : marchand disposant de plusieurs établissements.
- **Déclencheur** : le marchand bascule de site ou déploie un jeu sur plusieurs sites.
- **Résultat attendu** : les données, réglages et accès restent correctement rattachés à chaque établissement.
- **Mesure de réussite** : aucun établissement ne peut modifier ou consulter les données d'un autre sans autorisation.

### Découvrir Okado et démarrer

Le responsable d'un commerce découvre le fonctionnement sur le site public, consulte les pages métiers, les guides ou les tarifs et peut essayer la démonstration. La démonstration utilise des exemples fictifs et ses saisies restent dans le navigateur. L'inscription se poursuit dans le SaaS, où le marchand configure son établissement et accède à la création de son premier jeu. [Séparation du site et du SaaS](adr/0001-marketing-et-saas-sur-des-sous-domaines.md) · [Parcours à vérifier](TEST_STRATEGY.md#parcours-bloquants)

### Suivre les résultats d'un jeu

Le marchand consulte les participations, les clics sur les actions marketing, les contacts, les gains, les retraits et le stock disponible. Il peut exporter les saisies au format CSV et activer des notifications de gains à la fréquence souhaitée. Les écrans appliquent les mêmes définitions à périmètre égal. Le clic sur une action Google mesure uniquement l'ouverture du lien. [Règles de comptage](DOMAIN_RULES.md#cohérence-des-indicateurs--498) · [Vocabulaire des indicateurs](GLOSSARY.md#règles-de-rédaction)

## Inscription marchand simplifiée — #878

L’inscription par e-mail demande uniquement l’e-mail et le mot de passe. Le prénom et le nom ne sont pas inventés ni déduits de l’adresse e-mail ; ils restent éditables dans Mon compte. Le mot de passe reste soumis aux contrôles Auth existants, sans confirmation séparée. Le bouton Google, l’acceptation distincte des CGV, l’essai de 30 jours, le parcours d’onboarding et les intégrations existantes restent préservés. La réassurance affichée — « 30 jours d’essai gratuit », « Sans carte bancaire » et « Sans engagement » — suit la promesse approuvée ; ses trois lignes restent rapprochées avec un interligne réduit.

## Priorités produit actuelles

- **Maintenant** : fiabilité des parcours marchand, client et retrait ; cohérence du wizard de création ; sécurité et lisibilité des données.
- **Ensuite** : réduire progressivement l'écart entre le formulaire classique et le wizard afin de faire du wizard le parcours de référence.
- **Indicateurs suivis** : scans, participations, contacts collectés, clics sur les actions marketing, gains, retraits, taux de conversion, coût par participation et coût par contact. Le taux de conversion rapporte les participations aux scans.

## Contraintes métier et techniques

- **Deux applications web** — `apps/landing-page` présente Okado sur `okado.app`. `apps/web-app` héberge l'espace marchand, les jeux publics et le retrait sur `app.okado.app`. Supabase assure l'authentification, les données et le stockage. Resend envoie les e-mails transactionnels, Stripe gère l'abonnement Okado et Vercel héberge les deux applications. [Architecture](ARCHITECTURE.md)
- **Jeu, test et retrait** — Un brouillon peut être incomplet. La publication exige une configuration et des dotations valides. Les QR de diffusion, de prévisualisation et de retrait ont des usages distincts. La prévisualisation isole les essais des stocks et indicateurs de production. Le retrait est journalisé après confirmation par PIN. Un retrait forcé exige aussi un motif. [Règles métier](DOMAIN_RULES.md)
- **Accès par rôle et par établissement** — Le serveur vérifie les permissions qui protègent les jeux, les contacts et les réglages. Les parcours publics restent séparés de l'espace marchand. [Socle sécurité](SECURITY_BASELINE.md#application-et-données)
- **Données et consentement** — Pour les données de ses contacts, le marchand est responsable de traitement et Okado agit comme sous-traitant technique. L'acceptation des règles du jeu, le consentement à la prospection et le choix de mesure d'usage ont des finalités distinctes. Les parcours métier restent utilisables en cas de refus de la mesure. [Règles métier](DOMAIN_RULES.md#données-consentement-et-conservation) · [Registre des traitements](DATA_PROCESSING_REGISTER.md)

## Accessibilité et ergonomie

- **Site marketing** — La refonte du site a pour objectif formel d'atteindre le niveau WCAG 2.2 AA.
- **SaaS, interfaces marchandes et jeux** — WCAG 2.2 AA est une cible de progression. Appliquer autant que possible ses bonnes pratiques pour le contraste, la lisibilité, le clavier, le focus, les formulaires et l'usage sur mobile. Respecter la préférence de réduction des animations et préserver les identités graphiques et les interactions propres à chaque jeu.
- **Espace marchand** — Afficher l'établissement actif et rendre l'action principale identifiable. Distinguer clairement le chargement, l'absence de données, l'erreur, la réussite et les actions indisponibles. Adapter les listes et tableaux aux petits écrans et contenir le défilement horizontal lorsqu'un tableau le nécessite. [Référentiel SaaS](../apps/web-app/DESIGN.md#layout)
- **Navigation et formulaires** — Vérifier l'usage au clavier, la visibilité du focus, la fermeture des menus et fenêtres par Échap et l'association des messages d'erreur aux champs. Les vérifications du référentiel SaaS couvrent le mobile, la tablette et le poste de travail. [Référentiel SaaS](../apps/web-app/DESIGN.md#accessibilité-et-validation)
- **Parcours sur mobile** — Vérifier la lisibilité du jeu, du résultat et des actions utiles sur petit écran. La démo marketing couvre aussi la navigation au clavier et la préférence de réduction des animations. [Parcours bloquants](TEST_STRATEGY.md#parcours-bloquants) · [Recette de la démo](TEST_STRATEGY.md#démo-marketing-responsive--514)

## Décisions produit confirmées

- Supervision (#491) affiche des observations, pas un certificat de santé production : dernier webhook daté, dernier traitement planifié observé, source indisponible explicite, aucun zéro fabriqué. Les files d’attente actuelles sont limitées à l’établissement choisi mais indépendantes des filtres de période/recherche. Les cinq historiques ont des filtres serveur, un total exact et des pages de 25 lignes indépendantes. Les jours du filtre sont explicitement UTC (fin incluse), les horodatages affichés en heure de France. Les gains non retirés sont un suivi commercial, jamais une panne. Les e-mails de gain et les notifications établissement sont distingués ; acceptation Resend, livraison, reprise et intervention ne sont pas confondues. Le journal n’est pas exhaustif et les webhooks archivés ne constituent pas tous les envois du fournisseur.

- Supervision présente les e-mails, webhooks, gains sans retrait, journal et événements Brevo dans cinq tableaux pleine largeur superposés. La table Brevo suit l’état de reprise et les erreurs sans afficher d’adresse, de propriété d’événement ou de clé de déduplication. Recherche, filtres, informations et traitement des incidents existants sont conservés. Sur mobile, chaque tableau peut défiler horizontalement, sans élargir la page.

- Supervision distingue les incidents d’e-mail **à traiter** et **traités** (issue #487). L’administrateur peut « Marquer comme traité » un échec, rebond, plainte ou suppression historique. L’action enregistre la date et l’identité de l’administrateur et retire l’incident des alertes actives de Supervision, Pilotage et de la navigation ; le filtre « Traités » permet de retrouver les derniers incidents acquittés. Le statut réel de l’envoi, l’erreur et les événements fournisseur sont conservés. Aucun renvoi ni changement de programmation des reprises n’est déclenché. Un nouvel événement ou un changement de statut invalide l’acquittement précédent ; une page devenue obsolète ne peut pas acquitter ce nouvel incident. Le compteur global des e-mails actifs n’est pas limité aux 20 incidents affichés.

- Alertes e-mail marchandes (#828) : le clic ouvre les résultats filtrés de la campagne et masque, pour l’établissement, les incidents affichés lors du clic. Les incidents des autres campagnes et les nouveaux événements restent visibles ; le traitement administrateur et le statut réel de livraison ne changent pas. Les résultats exposent l’erreur complète et interdisent le renvoi lorsque le fournisseur a identifié un rebond permanent. Les types temporaires ou indéterminés conservent les règles de renvoi existantes.

- Pilotage propose « Voir la fiche » pour chaque compte (issue #475). Cette popin en lecture seule présente l’identité, le logo, les coordonnées, les liens marketing, la fiche Google enregistrée et les paramètres non secrets de l’établissement. Les comptes multi-sites disposent d’un sélecteur parmi leurs sites actifs accessibles. Les champs absents sont indiqués sans inventer d’URL ; seuls les liens HTTP(S) valides sans identifiants intégrés s’ouvrent dans un nouvel onglet. Le chargement intervient à l’ouverture, avec état de chargement, erreur et reprise. Aucune modification, aucun changement de site actif ni de données de jeu ; PIN et secrets techniques restent masqués.

- Pilotage propose « Voir les jeux » pour chaque compte et une liste globale « Jeux des marchands », paginée et recherchable par nom de jeu (issue #467). L’administration peut reprendre le Wizard, l’affiche, le logo de l’affiche et la prévisualisation isolée de tout jeu existant, sans devoir en être le créateur ni se connecter en tant que marchand. Le contexte réel de l’établissement est chargé côté serveur ; les personnalisations et données existantes sont conservées. Les permissions du marchand, les profils et les abonnements ne sont pas élargis.
- Dans ses Campagnes, l’administration dispose de « Dupliquer vers un marchand » (issue #469), sur le modèle de « Dupliquer vers des sites » : rechercher le compte, sélectionner jusqu’à 20 établissements, puis créer des brouillons indépendants. L’option visible « Utiliser le logo et les liens du destinataire », cochée initialement, adapte l’identité du jeu et de l’affiche, les URL des actions présentes et l’expéditeur/adresse de réponse de l’e-mail ; les actions sans URL renseignée sont retirées, aucune nouvelle action n’est ajoutée. La décocher conserve ces informations du modèle. Design, textes personnalisés, type de jeu, lots/conditions/probabilités et règles sont conservés. Les textes personnalisés contenant un nom ou lien saisi en dur restent à vérifier avant publication. Les copies réussies et leurs liens de modification restent affichés même après un échec partiel ; les établissements déjà copiés ne sont pas sélectionnables à nouveau dans ce dialogue.

- L’e-mail de gain recommandé (Issue #454) présente, dans cet ordre, « Félicitations [prénom] 🎁 », le lot et l’établissement, les instructions de présentation du QR code à la prochaine visite, les conditions effectivement configurées et la période réelle de validité, puis le QR code de retrait et le code de secours accompagné d’une explication en cas de difficulté de scan. L’usage unique est rappelé. Les anciens textes standards sont mis à niveau au rendu sans migration ; les textes personnalisés sont conservés. Les aperçus marchand utilisent le même HTML que l’envoi. Le lien de rendez-vous reste conditionnel et ni l’envoi ni les règles de retrait ne sont modifiés.
  - Les données du gain ne sont pas des exemples figés : prénom, établissement, lot, conditions, dates, QR et code de secours viennent du gain concerné. Le logo configuré pour la campagne reste en en-tête ; en son absence, le nom de l’établissement est affiché. Dans le modèle recommandé, l’instruction est « Présentez ce QR code lors de votre prochaine visite. ». « Code de secours : [code] » apparaît sur une ligne en gras, puis « En cas de problème avec le QR code, présentez ce code à l’établissement. » (retours PR #455).

- Éditeur de l’e-mail de gain (#921) : sur desktop large, les champs restent dans la colonne gauche et l’aperçu en direct dans la colonne droite. Sur écran étroit, le formulaire précède l’aperçu et les deux restent dans la largeur disponible. Le contenu de l’e-mail, sa sauvegarde et son rendu ne changent pas.

- Les pages marketing Accueil, Restaurants et Instituts de beauté partagent le logo étoile Okado et une FAQ expliquant que les actions Instagram/Google sont configurées par les liens de l'établissement, sans connexion de ces comptes à Okado ni demande de mot de passe ou d'autorisation d'accès (Issue #452). Cette information ne concerne pas la connexion optionnelle à l'espace marchand avec Google.
- Lors de l’initialisation d’un nouveau ticket à gratter, le template par défaut est **Nude Élégance** pour le secteur Beauté, et **Nude** pour les autres secteurs (y compris un secteur non renseigné). Un template déjà enregistré ou un choix déjà effectué n’est pas remplacé (Issue #441 / PR #442).
- Lors de la création d’une campagne du secteur **Beauté**, l’affiche est initialisée avec le preset **Élégance** (fond ivoire, typographie et palette propres au template). Les autres secteurs conservent **Classique**. Ce défaut commun au Wizard, à l’éditeur classique et à l’assistance administrative ne remplace pas le template d’une campagne déjà enregistrée ; aucune migration des affiches existantes n’est effectuée (issue #597).
- Une animation créée et pilotée par un marchand est un **jeu**. La rubrique de navigation qui regroupe ces jeux s’intitule **Mes jeux** ; *campagne* reste aussi le terme technique/historique du modèle de données.
- Les actions marketing sont proposées **avant** le jeu et sont séquencées par visite.
- L’option « Exiger le clic sur Écrire un avis avant de jouer » (#638), désactivée par défaut, concerne uniquement l’action Google proposée à cette visite. Tant que le clic n'est pas enregistré, le bouton « Jouer maintenant » est masqué ; après l’enregistrement réussi du clic, attendre 5 secondes avant d’afficher « Jouer ». Le marchand confirme « Je comprends et j’accepte » dans l’avertissement avant activation ; une nouvelle activation exige une nouvelle acceptation. Le clic débloque le jeu, sans obligation ni contrôle de publication d’un avis. Les copies de jeux repartent avec cette option désactivée.
- Retour propriétaire du 18 octobre 2026 (#564) : l'étape s'intitule « Les actions », sans « Facultatif ». Cela ne rend pas les actions obligatoires : l'avertissement avant publication sans action est conservé. Mon compte → Liens marketing reprend les cartes et icônes de la bibliothèque, avec les mêmes marques et pictogrammes génériques, sans modifier les liens enregistrés ni proposer la réservation comme action de jeu.
- Le champ Instagram accepte un nom de compte (avec ou sans `@`) ou une URL complète. Le nom est normalisé en URL de profil Instagram à l'enregistrement ; les anciennes valeurs clairement issues d'un nom seul (par exemple `https://nom_compte/`) sont réparées à la lecture pour Mon compte, le Wizard et les actions de jeu. Cette règle ne s'applique pas aux autres liens marketing (issue #773).
- La bibliothèque de l'étape Actions du Wizard (#564) distingue les destinations configurées dans Mon compte pour l'établissement, les actions déjà ajoutées et les liens à configurer. Elle propose Google, Instagram, Facebook, TikTok, Tripadvisor, site web et lien personnalisé. Réservation n'est pas proposée ni ajoutée aux valeurs initiales ; les anciennes actions et le lien de rendez-vous de Mon compte sont conservés. Plusieurs liens personnalisés peuvent être ajoutés au même jeu (limite existante : 12 actions) ; cette entrée ne devient pas « Déjà ajoutée ». Les cartes conservent l'ordre des visites ; elles sont modifiables, supprimables avec annulation et réordonnables au clavier ou par glisser-déposer.
- Configurer une destination absente met à jour uniquement le champ correspondant de l'établissement. Modifier une action existante ne change que ce jeu. La publication sans action est possible après avertissement et confirmation ; un brouillon reste enregistrable sans avertissement.
- Lorsqu'un lien personnalisé valide existe dans Mon compte, l'ajout d'un autre lien personnalisé concerne uniquement le jeu et n'écrase pas ce lien réutilisable. En son absence, le premier lien est enregistré dans Mon compte après indication explicite dans la popin.
- La collecte d'e-mail est une option indépendante des actions marketing.
- Le Wizard masque le sélecteur Objectif (#553) et initialise les nouveaux jeux sur « Obtenir des avis » (`review_prompt`). Les actions restent modifiables à leur étape ; aucune action Google sans URL renseignée n'est créée. En édition, l'objectif enregistré, les actions et la collecte e-mail existants sont conservés : le masquage n'est pas une migration.
- Un brouillon peut être sauvegardé incomplet ; la publication est bloquée tant que les éléments requis sont invalides.
- La prévisualisation est isolée : elle ne décrémente pas les lots et ne nourrit pas les indicateurs de production.
- Seul l'administrateur de la plateforme accède aux fonctionnalités qui lui sont dédiées. Les utilisateurs marchands pilotent leurs propres établissements et jeux.
- Le personnel du commerce n'a pas de compte dédié à la plateforme : il valide un retrait depuis le QR code du client avec le PIN marchand.
- Le formulaire classique ne peut être supprimé qu'après reprise fonctionnelle suffisante dans le wizard et validation des parcours de bout en bout, à la fois par le propriétaire et par les tests automatisés.
- Le secteur d'activité d'un établissement n'est pas prérempli pour un nouveau profil et peut rester vide ; les choix déjà enregistrés pour les établissements existants sont préservés. « Agences de voyage » est disponible dans l’onboarding, Mon compte et la gestion administrative des suggestions. Ce secteur ne propose pas de sous-secteur Beauté ni de type de restaurant. L’ajout du secteur ne crée pas automatiquement des suggestions de lots dédiées ; aucun secteur ou lot existant n’est reclassé (issue #776).
- Les agences de voyage disposent de trois roues supplémentaires : Voyage élégant, Vacances tropicales et Road trip & aventure. Chaque modèle utilise son fond natif, remplaçable par un fond personnalisé ; textes, logo, couleurs et lots restent configurables. Le tirage utilise le moteur commun et les modèles existants ne sont pas modifiés (issue #779).
- Le secteur Beauté propose six sous-secteurs : Beauté généraliste / multi-activité, Coiffure, Ongles, Regard — cils & sourcils, Massage & Spa et Soins visage & corps. Les anciennes valeurs ne sont conservées que si référencées. Les suggestions sont ciblées par sous-secteur ; sans bibliothèque dédiée, la bibliothèque généraliste reste disponible en repli.
- Les établissements du secteur Beauté disposent de six styles de roue supplémentaires, quel que soit leur sous-secteur. Cette collection apparaît avant les modèles génériques dans les éditeurs ; les joueurs voient le modèle enregistré sans restriction de secteur. Le logo, le titre, le sous-titre, les couleurs et la police restent personnalisables. Les centres JOUER des six thèmes `beauty-*` sont sans icône, avec une police agrandie et un reflet discret en haut à gauche (issue #460). Éclat conserve son bouton, son pointeur et son anneau blanc antérieurs à la PR #461. L'interaction du bouton reste identique.
- Sur Éclat (`rose-institut`), modifier la couleur principale recolore uniquement les segments roses ; les segments secondaires restent blanc rosé (`#fff9fb`) indépendamment de la couleur principale.
- Sur Signature (`restaurant-pop`) et Signature Glossy (`signature-glossy`), moins de huit résultats possibles donnent huit segments ; à partir de huit résultats, la roue affiche au moins dix segments. Le résultat perdu compte lorsque sa probabilité est positive et chaque résultat reste visible. Cette règle concerne l’affichage et ne modifie pas les probabilités de tirage (issue #811).

## Choix des polices Beauté — #551

Les six roues Beauté proposent Playfair Display, Cormorant Garamond et Bodoni Moda
en complément de leurs choix existants, dans le Wizard et l'éditeur classique.
Éclat et les tickets Beauté conservent ces trois polices déjà disponibles. Les polices
initiales de chaque modèle, les choix enregistrés et les autres personnalisations
ne sont pas modifiés. Les libellés des segments et JOUER gardent leur police de
lisibilité dédiée ; les affiches et exports sont hors périmètre.

## Fonds Rose poudré et remplacement Noir & Or — issues #462 / #463

Rose poudré utilise par défaut une image raster de satin rosé et de pétales sur les bords ; ses couleurs, segments, centre et textes ne changent pas. Noir & Or remplace le nom et l’habillage d’Éditorial chic, tout en conservant l’identifiant `beauty-editorial` : fond du ticket Noir & Or Signature, titre champagne, logo/sous-titre ivoire, roue noire/ivoire/or et contours dorés. Les nouveaux choix sont centrés ; les alignements déjà mémorisés restent prioritaires. Les miniatures reprennent ces fonds et palettes.

L’issue #951 applique à la roue Noir & Or le même dessin de contour métallique et de pointeur fixe que Noël traditionnel, avec la teinte or de Noir & Or. Son centre, ses segments et leur rendu, ses libellés, sa palette, son fond et son animation restent inchangés ; Noël traditionnel et les autres modèles gardent leur rendu.

Les images natives sont résolues à l’affichage, jamais enregistrées comme un choix marchand. Une image manuelle ou une couleur de fond explicitement enregistrée différente du nouveau défaut reste prioritaire. Ainsi une ancienne campagne Éditorial chic avec fond ivoire enregistré n’est pas convertie silencieusement en fond sombre, ce qui préserve la lisibilité de ses textes sombres ; sélectionner le nouvel habillage sur une campagne sans réglages mémorisés propose Noir & Or. Aucun changement du moteur de jeu, des lots, des probabilités ou des tickets à gratter.

## Finitions des roues Beauté — issue #460

Les six thèmes `beauty-*` partagent une finition de disque central en relief, sans icône, avec JOUER en DM Sans. Après le retour propriétaire sur la PR #461, JOUER est réduit de 1 px (16–27 px), le filet blanc intérieur du bouton est supprimé et remplacé par un contour assombri et une ombre douce. Les libellés des lots utilisent également DM Sans, graisse 600, sans modifier leur orientation relative aux segments ni leur taille minimale. Le contour coloré est renforcé de 1 px et suivi d'un liseré blanc extérieur de 2 px, sans anneau coloré extérieur en doublon. Les pointeurs gardent leur ancrage et bénéficient d'un dégradé/reflet et d'une ombre douce. Un filet fin suit le logo uniquement en mode texte ; il est absent en mode image et sans logo. Les diamètres des centres, palettes, réglages de textes/espacements, fonds et mécanique de jeu sont préservés. Les miniatures reprennent les mêmes finitions. À la demande du propriétaire, Éclat (`rose-institut`) est exclu des nouvelles finitions du bouton, du pointeur et de l'anneau : fond central uni, bord blanc de 3 px, libellé de poids 700 dans la police héritée, pointeur facetté blanc/rose et anneau blanc SVG de 18 unités restaurés depuis la base `b83ab067`. Son filet de logo texte et la police lisible des lots restent conservés.

## Fonds des roues Nude & Or et Botanical — issue #458

Les roues **Nude & Or** et **Botanical** utilisent par défaut les images raster des tickets **Nude Élégance** et **Botanique Premium** (issue #458), y compris leurs miniatures. Ce fond natif est résolu à l'affichage, sans enregistrer d'URL dans les réglages utilisateur. Une image importée ou choisie dans la bibliothèque le remplace sans assombrissement ni décor SVG superposé ; une couleur de fond personnalisée différente du défaut reste également effective. Aucun changement au mécanisme de roue ni aux autres templates.

## Roue Halloween dorée — issue #456

- Modèle générique disponible pour tous les secteurs, dans le wizard et l’éditeur classique : `halloween-gold`.
- Le logo (texte, image ou aucun), le titre, le sous-titre, les polices, tailles, alignements et espacements restent configurables. Bodoni est la police initiale du titre ; les marges de chaque modèle sont mémorisées/restaurées.
- Le décor raster, les dorures du titre, la mention « Spécial Halloween », les couleurs et le traitement de la roue sont fixes. Aucun pictogramme dans le bouton central JOUER.
- Six secteurs alternés noir/or reprennent la référence. Les pictogrammes sont décoratifs, pas une promesse de lot : les vrais lots, probabilités, résultat serveur, action marketing et parcours de gain ne changent pas. Si plus de six résultats distincts sont configurés, le rendu s’étend au nombre pair nécessaire pour ne masquer aucun lot.
- Le même rendu sert à la page de jeu, la prévisualisation mobile et l’aperçu intégré. Les assets locaux sont versionnés et ne dépendent pas d’un fichier présent uniquement sur le poste du développeur.
- La composition affinée utilise une roue de 82 % de la largeur, des anneaux fins et une microtexture métallique. À la demande du propriétaire du 4 octobre, les espacements initiaux sous le logo et avant la roue utilisent désormais la valeur commune des roues, 50 px. Les valeurs déjà enregistrées, y compris 0 px, et les réglages des autres templates restent préservés.
- Les assets raster Halloween doivent être inclus explicitement dans `.vercelignore` ; leur présence dans Git ou sur le serveur local ne prouve pas leur présence sur Vercel. Contrôler les URL statiques et optimisées sur le déploiement candidat.
- Le sous-titre Halloween utilise la teinte dorée fixe `#efb866`, indépendamment de la couleur du logo, et une largeur centrée de 60 %. Le décor de l’aperçu compact remplit toute la hauteur de l’écran interne du téléphone ; le diamètre et les proportions de roue ne sont pas étirés pour remplir cette hauteur.
- Le logo texte Halloween est blanc fixe (`#ffffff`), même avec une ancienne couleur sauvegardée. Le sélecteur « Couleur du logo et sous-titre » est blanc, désactivé et accompagné du badge « Palette fixe » ; une aide précise que le sous-titre reste doré. Les images de logo ne sont pas recolorées et les réglages enregistrés des autres modèles restent personnalisables.
- Preuves visuelles, provenance des images et grille de correspondance : [dossier de validation](design/halloween-wheel-456.md). Validation du propriétaire requise avant merge/déploiement.

## Suggestions de lots Beauté — issue #466

Les établissements disposent de six bibliothèques adaptées : généraliste (7 suggestions), Coiffure (10), Ongles (12), Regard — cils & sourcils (11), Massage & Spa (10), Soins visage & corps (11). Les 61 valeurs de référence sont celles des tableaux de l'issue #466. Le wizard et l'éditeur classique copient libellé, probabilité, coût et condition uniquement lorsque le marchand ajoute une suggestion ; l'achat requis est précoché si la condition le prévoit. Tout reste ajustable.

Les choix sont disponibles dans le profil, l'onboarding et la gestion administrative du catalogue. Un établissement sans spécialité ou conservant une ancienne catégorie ambiguë reçoit le catalogue généraliste, avec ses éventuelles suggestions personnalisées générales/historiques. Une bibliothèque spécialisée vide conserve le repli général existant. Le changement de contexte annule les chargements périmés.

Les anciennes catégories ambiguës ne sont pas proposées à un nouveau profil ; une valeur déjà enregistrée reste sélectionnable pour ce profil. La migration ne remplace que les sept suggestions du catalogue standard restées strictement identiques à leur référence. Les personnalisations, les autres secteurs et les lots des jeux ne sont pas modifiés. [Migration, retour arrière et recette](releases/beauty-catalog-466.md).

## Cas clients sur le site vitrine — #1107

La page publique `/cas-clients` présente six opérations anonymisées. Le bloc de l’accueil présente six cartes paysage à défilement automatique en boucle dans le style Creative Editorial. Comme le reste de l’accueil Creative Editorial, le bloc utilise Manrope pour ses titres et ses textes. Le défilement se suspend au survol et au focus clavier. L’utilisation des flèches laisse la main au visiteur pour le reste de sa visite. La préférence de réduction des animations désactive le mouvement automatique. Chaque carte donne accès à la section correspondante. Les chiffres de jeu décrivent l’opération observée. Les variations d’avis concernent la fiche publique de l’établissement. Chaque texte distingue les parties jouées, les gains attribués et les retraits confirmés. La démo et les exemples fictifs du site restent des parcours distincts.

## Site public — audit #506

Le site public décrit Okado comme un logiciel de jeux par QR code pour commerces : roue, ticket à gratter, affiches et suivi des gains/retraits. Les pages métiers, fonctionnement, tarifs et guides partagent la marque étoile violette, la navigation et les mêmes définitions produit. Les exemples chiffrés et la démo simplifiée sont explicitement fictifs ; un clic Google ne prouve pas un avis publié, et ni le dépôt ni la note d'un avis ne conditionnent le jeu ou le gain. Collecte avant jeu et coordonnées du gagnant sont deux parcours, distincts du consentement marketing facultatif.

L'inscription par formulaire demande uniquement l'acceptation des CGV dans une case non précochée ; cette case ne recueille aucun accord commercial. La présente évolution ne crée pas une preuve serveur d'acceptation ni une préférence marketing, et ne change pas la connexion Google ou la synchronisation Brevo existante. Les décisions restantes sur les traceurs, contrats, preuves et conservation sont suivies dans #507–#509. [Périmètre, recette et retour arrière](releases/2026-10-14-site-seo-506.md).

## Finitions Signature — issue #937

- **Signature** reste la variante flat : elle conserve le double contour extérieur et les séparateurs blancs épais de son rendu d’origine, sans reflets ni halo Glossy.
- **Signature Glossy** est un choix de template distinct qui porte la finition lumineuse et en relief Glossy. Les deux variantes partagent les couleurs personnalisables, les segments et libellés dynamiques, les textes explicites et le rendu entre aperçu et jeu public.
- Les campagnes déjà configurées avec l’identifiant restaurant-pop restent sur Signature flat. Aucun réglage enregistré n’est réécrit et aucune migration n’est nécessaire.

## Cohérence des templates de jeu — issue #511

- Le fond par défaut de **Bicolore** suit la couleur principale de la roue, et non la couleur secondaire jaune. Un ancien fond standard est résolu à l'affichage ; une image manuelle ou une couleur de fond personnalisée distincte reste prioritaire. Les changements de couleur principale suivent le fond standard dans les deux éditeurs.
- **Dynamique** et **Signature** conservent les retours à la ligne explicites de la promesse, sans appliquer le découpage automatique des autres roues. Le rendu est commun au jeu et à ses prévisualisations.
- Les tickets à gratter n'affichent plus de phrase d'aide sous la zone à gratter, y compris « Le résultat s'affiche automatiquement. ». Le titre, le sous-titre personnalisable, les espacements avant la zone, le geste de grattage et le résultat restent inchangés.
- Toutes les surfaces de grattage sont contenues à 70 % de la largeur (maximum 216 px) et centrées dans l'espace disponible sous le titre et la consigne. L'espacement configuré reste une distance minimale avant la zone. Le geste, le résultat et les dimensions sauvegardées de la campagne ne changent pas.
- Sur les templates Beauté, la texture WebP d'origine doit également être visible avant l'hydratation du canvas. Ce rendu initial est un calque temporaire de la même texture, masqué dès le premier grattage ; il ne remplace ni ne modifie le revêtement du canvas ni le résultat révélé.
- **Cadeau lilas** utilise son encre prune foncée `#210b32` pour le logo et les textes par défaut. Le bleu historique hérité `#003cb4` est traité comme un ancien défaut, au même titre que les anciennes encres du modèle. Les autres couleurs personnalisées et les styles propres mémorisés sont conservés. La correction porte sur la lecture/sélection et le rendu ; aucune réécriture de campagne en base.

## Mesure d'usage — #508 et #862

Le site public et l'application présentent « Continuer sans accepter » et
« Accepter les cookies » comme deux choix de premier niveau, ainsi que le
contrôle permanent « Gérer les cookies ». Le flux PostHog cookieless limité
continue indépendamment de ce choix ; celui-ci porte sur le flux PostHog
identifié avec cookie/profil marchand et Vercel Analytics. La mesure reste
distincte de la prospection du marchand et de l'acceptation des CGV. Le refus
laisse les parcours métier disponibles. Le périmètre et les limites sont
décrits dans [le plan de tracking](ANALYTICS_TRACKING.md) et
[le dossier données](DATA_PROCESSING_REGISTER.md).

## Démonstration du site marketing — #514

Finalisation de la mesure autorisée le 16 octobre 2026 (#507) : compter le
démarrage au clic Jouer, conserver les événements de conversion aux changements
de sous-domaine et permettre une lecture par page/UTM autorisés. Depuis #862,
les événements cookieless v2 continuent sans choix ; le flux identifié v1 reste
soumis au choix. Aucun compte, gain ou e-mail réel n'est créé pour tester.
Les définitions, dénominateurs, fenêtres et limites sont dans
[le plan de tracking](ANALYTICS_TRACKING.md#exploitation-et-fiabilisation--507-16-octobre-2026).

La démo partagée par l'accueil, Restaurants et Instituts de beauté distingue le
parcours client des résultats du commerce. La roue complète, la progression et
les résultats fictifs restent lisibles sur mobile. Les écrans d'action, de gain
et de confirmation restent des simulations locales : avis facultatif, champs
facultatifs, aucun lot réel, aucune coordonnée transmise et aucun e-mail envoyé.
Les exemples chiffrés ne promettent pas de résultats. Les mesures cookieless ne
réutilisent aucun compte ou donnée d'un joueur réel.

### Parcours de démonstration approuvé le 16 octobre 2026 — #516

Les enseignes fictives ont une identité typographique distincte de l'étoile
Okado. La roue de démonstration a huit secteurs (quatre lots/quatre pertes) et
un gain déterminé pour montrer la suite, sans représenter une probabilité réelle.
L'invitation Google peut être ignorée ; son écran simulé propose de une à cinq
étoiles sans présélection. Aucune note, y compris l'absence de note, n'influence
le jeu ou le gain ; rien n'est publié, envoyé ni persisté depuis cet écran.

Simplification validée ensuite par le propriétaire le même jour : montrer le
parcours plutôt qu'en expliquer chaque étape. Les noms « Le bistro » et
« L’atelier beauté » sont conservés. L'invitation reprend « Avant de jouer »,
« Écrire un avis » et « Jouer maintenant » du jeu réel. L'écran Google se limite
au titre, aux cinq étoiles et au retour au jeu ; il ne reproduit pas toute
l'interface externe. Les explications contextuelles côté commerce sont retirées.

Le formulaire local reste facultatif ; son titre, son information sur l'envoi
du gain, ses placeholders et « Recevoir mon gain » reprennent le SaaS.
La confirmation reprend « Votre gain est confirmé ! » et le texte réel
e-mail/spams, avec un QR illustratif et l'instruction de présentation.
Un aperçu facultatif utilise exclusivement une identité et une adresse fictives.
Un seul avertissement, hors du téléphone, précise l'absence de lot, d'avis publié,
d'envoi et de transmission des saisies ; les écrans ne répètent plus ces mentions.
Les QR n'encodent aucune capacité de retrait. Aucun indicateur fictif n'est
incrémenté. Les jeux, avis, tirages, consentements et e-mails réels du SaaS ne
sont pas modifiés. La démo n'est pas une reproduction exhaustive des formulaires,
conditions ou téléchargements du jeu réel.

## Preuves produit sur le site public — #520

L'accueil reste généraliste. Ses liens de premier niveau présentent les lots
adaptés au métier, le retrait validé et le suivi par e-mail. La page Beauté
montre trois compositions illustratives Regard, Ongles et Spa avec identité,
jeu mobile, affiche, lot et condition explicite. Elles utilisent les fonds
existants ; ce ne sont ni des jeux actifs ni des captures exhaustives du SaaS.
Les cinq fonds restent consultables dans la page Ticket à gratter.

La démonstration conserve ses étapes Google/jeu/formulaire/confirmation/e-mail
et ses événements de mesure existants. Retour propriétaire du 17 octobre (#536) :
la simulation de validation du retrait côté commerce et son bouton sont retirés
de la démo. Le parcours s'arrête à la confirmation et à l'aperçu e-mail ;
les indicateurs illustratifs et synthèses restent visibles séparément.
Le téléphone, la roue ivoire/dorée (restaurant) ou rose (Beauté), le pointeur et
les panneaux partagent une présentation plus soignée. Le bouton Jouer n'a pas
d'icône. Aucun appel métier, PIN, stockage ou compteur modifié ; le retrait
sécurisé réel dans le SaaS reste inchangé.

L'accueil et la page Beauté montrent une synthèse marchand fictive : détail des
gains, expiration ou statut Récupéré, retraits sur la période pouvant concerner
un gain antérieur, stocks disponibles/illimités/épuisés. La relance au gagnant
est présentée séparément, comme une option désactivée par défaut au niveau du
compte avec délai personnalisable et règles d'éligibilité existantes. Les
aperçus sont éditoriaux, pas de nouveaux modèles transactionnels. Aucun e-mail
n'est envoyé. Aucune hausse de CA, témoignage client ou exclusivité concurrentielle
n'est inventée ; un cas pilote exige des chiffres vérifiés et une autorisation
de publication distincte. [Périmètre et recette](releases/2026-10-16-marketing-proof-520.md).

## Introduction compacte de l’accueil — #647

L’index présente le titre « Donnez à vos clients une bonne raison de revenir. »
et une courte explication à gauche, l’inscription et « 30 jours sans carte
bancaire, sans engagement. » à droite sur ordinateur, puis empilés sur mobile.
L’illustration statique, le lien vers la démo, le surtitre et les bénéfices
répétés sont retirés du hero. Les conditions complètes restent dans les tarifs.
Une transition unique de 32 px (24 px sur mobile) mène à la démo existante.
Retour propriétaire : le hero conserve un espace généreux autour de la promesse
et de l’inscription (80/56 px en haut/bas sur ordinateur, 48/32 px sur mobile).
Un filet discret termine le hero avant la transition pour distinguer les deux temps.
Son H2 « Essayez le parcours de vos clients » et ses choix d’activité composent
une barre compacte, 20 px avant le cadre. Cette présentation est réservée
à l’index : les introductions Beauté/Restaurants et les dimensions/écrans
du jeu, ses résultats et ses événements restent inchangés.

## Templates roue Noël — #674

Les trois modèles **Noël rose poudré**, **Noël naturel** et **Noël traditionnel**
sont disponibles pour tous les secteurs dans le wizard et l'éditeur classique.
Leurs décors natifs sont résolus à l'affichage, sans écrire d'image partagée dans
les réglages du marchand. Une image choisie manuellement ou une couleur de fond
personnalisée reste prioritaire. Les décors sont aussi proposés dans la bibliothèque.
Le logo, le titre, le sous-titre, les couleurs et les réglages habituels restent
personnalisables ; les textes et la roue ne sont jamais intégrés à l'image.
Le contour doré et le pointeur restent fixes pendant la rotation. Les libellés
réels des lots utilisent DM Sans sans icône et s'ajustent individuellement.
Le bouton JOUER en relief est sans icône. Le rendu est partagé entre aperçu et
page de jeu ; aucun modèle existant ni aucune probabilité n'est modifié. Dans
la sélection des roues, Noël rose poudré figure sous « Templates Beauté » pour
les instituts et sous « Autres templates » pour les autres secteurs.
[Périmètre, contrôles et assets](releases/2026-10-28-christmas-wheels-674.md).

## Tickets à gratter Noël — #676

Les trois ambiances Noël rose poudré, naturel et traditionnel existent aussi en
ticket à gratter, dans les deux éditeurs et pour tous les secteurs. Elles utilisent
les décors Noël de la bibliothèque, sans les enregistrer comme image sélectionnée
par le marchand. Une image ou une couleur de fond choisie manuellement les remplace.
Pour les établissements Beauté (#729), le ticket « Noël rose poudré » apparaît dans
« Templates Beauté » et n'est pas répété dans « Autres templates » ; les autres
secteurs le conservent dans la galerie générale.
Le titre est initialisé à 46 px ; logo, textes, polices et espacements restent
personnalisables. La zone ronde emploie les textures métalliques existantes, nacrée,
champagne ou dorée, avec une palette de grattage fixe. L'aperçu est non interactif ;
la page de jeu conserve le moteur de grattage et les règles de tirage existants.
Les anciens modèles et les modèles par défaut de chaque activité restent inchangés.
[Périmètre et recette](releases/2026-10-28-christmas-scratch-676.md).

## Affiches de Noël pour roue et ticket — #950

Les affiches Noël rose champagne et Noël sauge et or utilisent la même composition
pour une roue et un ticket à gratter. La roue décorative reste derrière le fond
et les cadeaux. Son échelle conserve une présence équilibrée face au QR ; le cadre
blanc autour du QR reste contenu tout en préservant sa marge intégrée. Le titre
principal garde un interligne compact, légèrement ouvert pour les retours à la ligne.
Le logo, les deux palettes, le lien du QR et la mécanique du jeu restent inchangés.

## Illustration cadeau dans le Wizard — #926

Sur la carte de choix « Ticket à gratter » du Wizard, les rubans de l’illustration du cadeau restent dans les contours du paquet ; le ruban vertical est centré et raccordé au nœud sans dépasser le bord inférieur. Le contenu et le comportement du ticket restent inchangés.

Issue #724 propose trois styles de ticket festifs non saisonniers à tous les
secteurs : Vert bouteille & rubans, Ivoire & champagne et Satin noir & or. Leurs
fonds WebP sont des décors seuls ; Vert bouteille utilise son fond cadeau étoilé dédié,
et Ivoire & champagne son fond ivoire lumineux aux rubans dorés. Le complément
#731 remplace le fond par le décor ivoire, feuillages et cadeau vert et or fourni ;
le modèle et sa carte dans la bibliothèque Fête utilisent le WebP v4. L'ancienne
image v3 reste disponible pour les campagnes qui enregistraient explicitement
son URL ; les fonds importés ou sélectionnés par le marchand restent prioritaires.
Voir [la livraison et les contrôles](releases/2026-11-01-ivory-champagne-background-731.md).
L'identité, le titre et le sous-titre restent
configurés dans le jeu. Leur zone dorée de grattage est haute, légèrement inclinée
et présente des bords de pinceau adoucis. Les trois zones ont été agrandies en hauteur.
Pour Ivoire & champagne, le revêtement adopte un cuivre ambré plus foncé et orangé
avec des reflets dorés, afin de mieux contraster avec le fond ivoire (#735).
Le médaillon du logo texte est plus grand. Le modèle Rayons rétro est retiré des
nouveaux choix. Son identifiant et son rendu restent pris en charge pour préserver
les campagnes déjà configurées.
La zone est toujours le canvas interactif existant et révèle le résultat du tirage
exact. Un fond importé ou choisi dans la bibliothèque reste prioritaire sur le fond
natif. Aucune campagne existante, chance, stock, participation ou règle de jeu n'est
modifiée. [Assets et contrôles](releases/2026-10-31-festive-scratch-724.md).

Complément de recette : chaque couche opaque et son canvas utilisent le même masque
de forme (pinceau ou ticket à encoches), également dans la miniature. Le ticket rétro
présente son logo texte dans un macaron, son titre rétro renforcé, un ticket à
encoches latérales et un revêtement ivoire texturé, sans voile gris. Aucun texte
« Ticket à gratter » n'est imprimé sur le revêtement des quatre modèles : le lot
reste caché et n'apparaît qu'au grattage. Le fond natif
est reconstruit en rayons régulièrement espacés avec un grain papier subtil, reste
dans la bibliothèque et peut être remplacé manuellement. [Correctif](releases/2026-11-01-retro-scratch-724-followup.md).

## Affiliation par compte — #677

L'administration Affiliation affiche les comptes marchands inscrits, récents
en premier, avec l'identité et l'e-mail de connexion du propriétaire. L'activation,
le code et les commissions sont communs à tous les établissements du compte.
Les comptes sans programme sont proposés désactivés ; l'activation crée leur code.
Une carte de parrainage apparaît dans Mon compte / Utilisateur uniquement pour
un programme actif et un utilisateur propriétaire ou administrateur du compte.
Une reprise d'abonnement pendant la fenêtre initiale de 12 mois reste rémunérée,
sans commission sur la pause ni redémarrage de la fenêtre. Le paiement reste manuel.
[Migration, vérifications et recette](releases/2026-10-28-affiliate-accounts-677.md).

## Questions ouvertes

- [ ] Définir précisément le seuil de parité fonctionnelle du wizard qui déclenchera le retrait du formulaire classique.
- [ ] Valider les règles de conformité restantes dans `docs/DOMAIN_RULES.md` (consentement, conservation des données et preuves associées).

### Roue Sunset Drive — issue #832

Sunset Drive ajoute un décor de promenade au coucher du soleil et une roue corail et ivoire à la collection Voyage ; il est également proposé dans les autres templates pour les commerces des autres secteurs. Le fond fourni par le propriétaire est chargé comme fond natif et peut être remplacé par une image ou une couleur. Titre et sous-titre restent éditables, avec un style ivoire initial, titre en capitales à l’affichage et sous-titre italique ; la police et la taille du titre restent configurables. Les tailles fluides sont calculées par rapport à la largeur de la scène, afin de conserver les proportions dans les aperçus intégrés comme sur mobile. Le logo reste celui du commerce. La roue utilise le moteur commun et représente tous les lots éligibles, sans modifier le tirage.

Sunset Drive affiche six secteurs jusqu’à cinq résultats distincts et huit au-delà, en comptant la perte comme un résultat lorsqu’elle existe. Au-delà de huit résultats distincts, le nombre de secteurs augmente pour ne masquer aucun lot. La règle reste purement visuelle.

La couleur principale de la roue est corail fixe ; le titre et le sous-titre restent ivoire fixe, indépendamment de la couleur du logo. La police et la taille du titre, la taille du logo ainsi que les trois espacements restent modifiables. La couleur du logo texte est fixée à l’ivoire ; une image de logo conserve ses couleurs.

Le ticket à gratter Sunset Drive reprend le fond et l’en-tête de la roue ; la zone corail utilise le moteur de grattage existant. Le logo texte, le titre et le sous-titre restent ivoire fixe.

## Personnalisation du logo et du fond — #991 / #994

Dans le Wizard et l’éditeur classique, le marchand choisit un logo texte ou une image et un fond uni ou une image. L’image sélectionnée est prévisualisée avec ses dimensions et les actions pour la remplacer, la supprimer ou ouvrir la bibliothèque Okado. Sur le fond déjà renseigné, le remplacement et l’accès à la bibliothèque sont regroupés sous « Remplacer ». Les changements mettent à jour l’aperçu du jeu sans modifier les campagnes avant leur sauvegarde. « Aucun » reste pris en charge pour les campagnes historiques, mais n’est pas proposé comme nouveau choix. Supprimer un logo image conserve le mode Image et rouvre l’importation pour en choisir un autre.

Le nom du fichier, sa taille et sa provenance sont des métadonnées locales à l’éditeur, associées à l’URL précise de l’image afin d’éviter d’afficher des informations périmées après remplacement. Elles ne sont pas persistées en base. Après rechargement, l’éditeur réaffiche l’image et peut retrouver ses dimensions depuis l’URL optimisée ou ses propriétés intrinsèques, mais ne reconstitue pas le nom d’origine, le poids du fichier ni sa provenance. Cette limitation n’entraîne aucune migration : l’URL de l’image reste la donnée durable.

Le fond propose une couleur unie, une image ou un dégradé linéaire à deux couleurs. Le dégradé peut être orienté horizontalement, verticalement ou en diagonale (ascendante/descendante) ; les couleurs peuvent être inversées. Les réglages du dégradé sont conservés dans `campaign_local_settings.backgroundGradient`, sans changer la contrainte historique `campaigns.background_mode` ; les campagnes existantes gardent ainsi leur rendu. Le dégradé est prévisualisé immédiatement et s’applique à la page publique et à la prévisualisation des roues et tickets, y compris en remplacement des décors natifs lorsque le marchand choisit explicitement ce mode.

Un fond image peut recevoir un voile noir réglable de 0 à 100 %, uniquement sur l’image, pour améliorer la lisibilité. La valeur est conservée lorsque le marchand passe temporairement au mode couleur puis revient à l’image, enregistrée dans `campaign_local_settings.backgroundDarkenPercent` et relue avec la campagne. Les campagnes antérieures à ce réglage gardent leur apparence, car une valeur absente équivaut à 0 %. La personnalisation du fond s’applique aux jeux à roue et aux tickets à gratter, y compris lorsqu’un fond personnalisé remplace le décor natif d’un modèle de Noël ; la couleur unie ignore le voile sans effacer sa valeur.
