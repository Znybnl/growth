# Stratégie de test — Okado

## Caméra en caisse Fidélité — #1163

Le Quality Gate démarre le build de production et vérifie que seule la caisse
Fidélité autorise la caméra pour son origine. Il vérifie aussi la redirection
sans session et la conservation des autres en-têtes. Chromium couvre le
changement de document, les autorisations simulées, la reprise, la lecture de
QR synthétiques avec ZXing et l’arrêt de la caméra en quittant la caisse.
La recette sur Android avec un appareil et une carte réels complète ces tests.

## Présentation des écrans marchands — #1113

Les suites `dashboard-activation.spec.ts`, `campaign-list-mobile-pagination.spec.ts`
et `loyalty-checkout-1062.spec.ts` contrôlent le CTA de création, l’alerte de stock,
la combinaison recherche/statut et le passage de la vérification à la remise d’un gain.
Elles utilisent le cadre marchand à 1280 × 720, à 1280 × 600 pour les vues denses
et sur mobile. Les opérations de caisse de recette sont interceptées avec des données synthétiques.

## Fixture du tableau de bord — #1030

La fixture de développement calcule ses échéances d’essai et d’expiration par rapport à la date de la requête ; les scénarios ne changent donc pas d’état lorsque le calendrier avance. `dashboard-activation.spec.ts` conserve les assertions de priorité du QR de diffusion, vérifie les états essai et accès expiré et produit des captures avec le cadre marchand à 1280 × 720 et 390 × 844. Les règles de facturation et données de production ne sont pas modifiées.

Pour #1109, `dashboard-activation.spec.ts` vérifie le gabarit et la destination des actions, le premier chargement du QR code, le réessai après une erreur et la réouverture sans nouvelle requête. `campaign-list-qr-shortcut.spec.ts` vérifie l’accès aux Supports visuels dans le menu des jeux, et `visual-supports.spec.ts` couvre le téléchargement depuis l’éditeur.

## Permissions marchandes — #1019

`test:merchant-permissions` vérifie les refus, les rôles relus, les deux workspaces et le diagnostic SQL avec données synthétiques. `test:gain-notifications` teste aussi la migration, les restrictions de fonctions privées et son rollback. `e2e/merchant-workspace-access.spec.ts` contrôle les messages de refus et le sélecteur avec le cadre marchand à 1280 × 720 et sur mobile. Les captures sont à inspecter par une personne ; le succès des assertions ne constitue pas une validation visuelle.

## Supports visuels — #990 (complément de #972)

`test:visual-supports` vérifie les SVG portrait et carré, leurs dimensions,
l’échappement des textes, les limites de personnalisation, la couleur principale
et le remplacement du QR d’exemple par celui du jeu. `e2e/visual-supports.spec.ts`
vérifie dans le vrai shell les trois sections visibles sur une seule page, la
position sticky de l’aperçu à 1280 px, la sélection des deux formats,
l’enregistrement indépendant, la personnalisation du texte/de la couleur,
l’export PNG aux bonnes dimensions à 1280×720 et 1280×600, et l’absence de
débordement à 390×844. Les sauvegardes sont interceptées.

La recette manuelle vérifie également l’image principale du flyer repas, son
remplacement et son rétablissement, l’indépendance des images entre flyers, les
couleurs par défaut #0401AD et blanche du flyer Poké, la police Impact de la PLV
personnalisable, les marges du titre, la largeur des trois cartes portrait sans
padding, leur hauteur responsive et la hauteur accrue de l’aperçu. Vérifier aussi
que les vignettes Pizza et repas sont servies en preview Vercel. Le carrousel
portrait est navigable aux flèches et aux quatre points, et l’affiche cadeau
conserve son visuel, son titre modifiable et sa couleur initiale. `poster-render.ts`
et `poster-composition` restent couverts par la suite existante ; leur sortie A4/A5
n’est pas modifiée.
## Dégradé du fond de jeu — #992

`campaign-background.test.mjs` vérifie les quatre orientations, les deux couleurs et la normalisation des valeurs non valides. `campaign-background-gradient.spec.ts` vérifie l’ordre Fond/Logo dans le Wizard, les contrôles côte à côte et le rendu public du dégradé sur une roue et un ticket à gratter. Les parcours existants couvrent la sauvegarde des réglages de campagne ; aucune migration de schéma n’est nécessaire.

## Personnalisation visuelle du Wizard — #998, #999, #1000 et #1001

Les contrôles de couleur du Wizard et de l’éditeur classique passent par le
composant partagé `CampaignColorControl`, avec validation HEX et prise en compte
des palettes verrouillées des templates. `CampaignAdjustmentControl` regroupe le
curseur, la saisie numérique bornée, l’unité et la réinitialisation pour les
tailles, l’assombrissement et les espacements. Les anciens réglages enregistrés
gardent leur forme et leurs valeurs par défaut ; aucune migration n’est requise.

L’étape Apparence du Wizard présente, dans l’ordre, Fond, Logo, Textes et
typographie, Roue ou Ticket à gratter, Espacements. Chaque panneau a un résumé
issu des réglages actuels, se replie indépendamment par souris ou clavier, et ne
masque que son contenu d’édition. Les sections et commandes non applicables au
jeu ou au template sont absentes ou verrouillées comme auparavant.

`campaign-background-gradient.spec.ts` vérifie aussi le clavier, les bornes et
la remise à zéro des tailles, les trois modes de fond, les modes texte/image du
logo, roue/ticket, palette verrouillée, l’ordre et les résumés. Il produit les
captures plein écran et par section à 1440×960, 768×1024 et 390×844. Les tests
`guaranteed-draw-rules.spec.ts`, `sunset-drive.spec.ts`,
`wizard-background-upload-scroll.spec.ts` et `wizard-mobile-navigation.spec.ts`
vérifient respectivement les sélecteurs de panneaux et d’espacements, la police,
les imports et le défilement, et les ancres compactes sans débordement.
Le visuel des configurations artificielles ne valide pas les campagnes réelles
ni les opérations de sauvegarde en production ; celles-ci restent couvertes par
les tests existants du Wizard.

## Erreurs d’enregistrement du Wizard — #969

`campaign-setup-errors.test.mjs` vérifie les messages contrôlés des catégories
validation, session, sécurité, doublon, réseau et serveur, et confirme qu’un
détail serveur contenant SQL, e-mail ou jeton n’est jamais repris dans le texte
présenté. `e2e/wizard-published-save.spec.ts` exerce le vrai Wizard à 1280×720 et
390×844 avec API interceptée : détail de validation, session expirée, origine,
doublon, erreur serveur inconnue, panne réseau, conservation des champs et
reprise réussie. Aucune sauvegarde réelle n’est effectuée.

## Maillage interne éditorial et commercial — #958

`e2e/internal-linking.spec.ts` contrôle les destinations prioritaires de la
matrice éditoriale, les liens retour depuis les pages métiers et les liens des
pages roue/ticket vers les secteurs utiles. Il vérifie les ancres descriptives,
l’absence de `nofollow` et d’UTM, le HTML rendu, les réponses directes sans
redirection et les canonicals des destinations. À exécuter sur desktop et
mobile ; `seo-public-pages.spec.ts` complète par l’inventaire public, le sitemap
et les liens internes. Les performances SEO se suivent ensuite dans Search
Console sur une fenêtre de 4 à 8 semaines ; ce contrôle ne garantit pas de gain
de classement ni de conversion.

## Affiches de Noël pour roue et ticket — #950

`test:poster-composition` vérifie les titres et sous-titres courts et longs,
les logos texte et image ainsi que l’absence de logo, et l’indépendance du
dessin de la roue vis-à-vis des lots. Il convertit aussi le SVG produit par
le chemin serveur en PNG, vérifie l’ordre des calques (roue puis décor),
confirme le rendu commun aux deux types de jeu et compare les
modules du QR au lien du jeu. L’export QR seul utilise le générateur existant.

`e2e/poster-christmas.spec.ts` couvre les quatre combinaisons de palette et de
jeu dans l’éditeur local. Il contrôle la miniature, l’aperçu à 1280 × 720 et
390 × 844, l’identité du PNG téléchargé avec l’aperçu et le QR à la taille
d’origine et après un redimensionnement à la largeur A5. `test:poster-composition`
vérifie aussi l’échelle de la roue et les dimensions du cadre QR ; le rendu du
titre contrôle son interligne sur les titres multilignes. Les données sont
synthétiques et les sauvegardes interceptées.
Les mêmes contrôles vérifient que les deux images de chaque palette sont
référencées et servies, et que `.vercelignore` les inclut dans le déploiement.

## Isolation des fonds par template — #987 et extension #989

`test:christmas-wheels` vérifie la sélection et la restauration des fonds pour
les roues Noël, Voyage et Beauté, ainsi que les tickets Voyage et Beauté.
Lorsqu’un template sans personnalisation enregistrée est choisi après un fond
personnalisé, le fond hérité est supprimé et le défaut natif du template
réapparaît. Un fond enregistré pour un template est restauré lorsqu’on y revient.
Les fixtures couvrent aussi les anciennes entrées sans couleur de fond explicite,
les modes image/couleur et les images propres aux tickets. Les données sont
synthétiques ; aucune campagne réelle n’est modifiée.

## Chargement des vues marchandes — #946, #947, #948

`e2e/merchant-loading.spec.ts` retarde des données synthétiques dans les
fixtures locales pour observer les composants de chargement utilisés par
l’Accueil, Mes jeux et Résultats à 1280 × 720, 390 × 844 et 320 × 568. Il vérifie
les en-têtes, le remplacement des squelettes par les données, l’absence de
débordement, le vide de Mes jeux et le chargement indépendant des détails de
Résultats. Les suites `page-performance`, `results-visual-fixture` et
`campaign-list-mobile-pagination` complètent la couverture des contacts,
des filtres et de la pagination.

## Navigation du Wizard mobile — #762

`e2e/wizard-mobile-navigation.spec.ts` contrôle le contexte de campagne et la
progression condensée à 320×568, 390×740 et 412×844, les liens d’accès rapide
de l’étape Apparence, le repère accessible du template sélectionné et l’absence
de débordement horizontal. Le parcours desktop capture l’écran Apparence dans le
vrai shell à 1280×720 et 1280×600 ; la navigation et le titre bureau restent
inchangés. Données synthétiques et API interceptées, aucune sauvegarde réelle.

## Import d’image dans le Wizard — #961

`e2e/wizard-background-upload-scroll.spec.ts` exerce le Wizard dans le vrai
shell, avec toutes les API interceptées, à 1280×720, 1280×600 et 390×844. Il
ouvre le sélecteur de fond au clavier, simule une annulation sans fichier,
sélectionne puis remplace le fond, et vérifie que le focus reste sur le bouton
visible et que `main.scrollTop` reste stable. Le parcours du logo est contrôlé
avec le même déclencheur accessible ; aucune écriture ni image utilisateur
réelle n’est effectuée. Playwright pilote le choix de fichier sans afficher la
boîte de dialogue native : la validation manuelle dans un navigateur consiste à
ouvrir puis annuler le sélecteur aux positions haute et basse du Wizard, puis à
sélectionner/remplacer une image et vérifier le retour du focus. Le même test
contrôle le réglage d’assombrissement du fond, sa conservation après changement
de mode et sa remise à zéro. `campaign-background.test.mjs` vérifie la valeur
par défaut des campagnes existantes, le bornage 0–100 et le voile appliqué à
l’image uniquement.

## Mesures opérationnelles serveur — #710

`test:operational-telemetry` vérifie le vrai SDK de traces et le schéma fermé :
inventaire de toutes les API, priorité des routes statiques, IDs/query privés,
durées et statuts, refus de cookies, arrêt/configuration, repli de cycle de vie,
pré-rendu hors HTTP, erreurs Next et redirections. Les tests du rapport
contrôlent moyennes sur les valeurs, percentiles par rang, séparation des
versions/environnements/statuts, durée absente et absence de données privées.

Après `build:web`, `smoke:operational-telemetry` démarre le vrai serveur compilé
et un collecteur OTLP local, avec token fictif et services externes désactivés.
Réponses 200/401/404/500 et redirection sont contrôlées, un seul log HTTP par
requête est attendu, l’étape de page est exportée, aucun trace ID ni donnée
privée injectée ne doit être transmis. Le collecteur refuse ensuite les lots :
la réponse métier reste correcte et le défaut d’export devient visible.

La notice publique est contrôlée à 1280×720, 1280×600 et 390×844 par
`e2e/operational-privacy.spec.ts` de la landing, avec captures inspectées.
La CI exécute les tests et le smoke. La recette de déploiement doit confirmer
le token de 212872 EU, la réception et la rétention réelle : une recette locale
ne prouve pas l’activation en production.

### Démarrage du Quality gate — #706

En CI, le serveur lancé par Playwright utilise `next dev --webpack` afin
d'éviter l'échec intermittent de résolution des polices Google par Turbopack
observé sur #703 (`next/font/google queries have exactly one entry`). Le délai
de démarrage de 120 secondes, les tests, leurs assertions et les contrôles de
consentement restent inchangés. Le développement local et le build de
production conservent leurs commandes habituelles. `PLAYWRIGHT_BASE_URL`
continue de permettre les contrôles sur un serveur externe.

Un échec « Quality gate » désigne un groupe de contrôles ; examiner le job et
la première erreur des logs avant de conclure à une régression produit.
Un serveur qui ne démarre pas signifie que les tests n'ont pas été exécutés.
Une relance ciblée permet de qualifier l'intermittence sans rejouer les jobs
déjà réussis. Retour arrière : rétablir la commande du serveur Playwright.

`e2e/wizard-published-save.spec.ts` (#645) vérifie les commandes d’un jeu publié
dans MerchantShell à 1280×720, 1280×600 et 390×844, les sauvegardes marchand/admin
pour roue et ticket, l’erreur serveur avec reprise, la conservation des lots et
actions, le brouillon et la première publication sans rechargement. Les
sauvegardes directes, avant prévisualisation et avant navigation appliquent les
validations complètes aux jeux actifs ; le statut publié reste conservé. Les
API sont interceptées, sans écriture ni partie réelle.

Régression #643 : les tests SQL de `test:google-click` créent les acceptations
avec `GOOGLE_CLICK_WARNING_VERSION` et le texte exportés par l’application.
Ils vérifient la migration depuis v1, le refus de v2 avant correction, son
acceptation après correction, la conservation des preuves historiques et des
contrôles de marchand/jeu, le refus des versions inconnues, la réactivation et
le rollback. Cette suite est exécutée dans le Quality gate à chaque PR.
Tout changement de version de l’avertissement doit être accompagné de la
migration de compatibilité correspondante avant livraison.

Le suivi de clic Google et l’option de clic requis (#638) se vérifient avec `npm run test:google-click -w @okado/web-app` : vraies fonctions SQL de tirage et participation sous PGlite, refus RLS, association du clic, journal d’acceptation et vrais handlers API avec fournisseurs simulés. `e2e/google-click-required.spec.ts` contrôle le Wizard dans MerchantShell à 1280×720, 1280×600 et 390 px, l’annulation/acceptation/sauvegarde, l’absence du bouton « Jouer maintenant » avant le clic, son absence pendant les 5 secondes suivant un clic enregistré, sa disponibilité à l’échéance, la reprise après erreur et les actions facultatives/sociales. Toute modification du texte accepté incrémente sa version.

### Compositions sectorielles — #623

`test:prize-compositions` contrôle25contextes (secteurs, sous-secteurs Beauté et
types de restauration), recettes déterministes40/70/100, coûts, conditions,
copies, données invalides/manquantes/inactives et refus des contextes inconnus.
Migration testée dans PostgreSQL isolé :35ajouts, idempotence, conservation des
campagnes et personnalisations, manifeste privé inaccessible à anon, rollback
ne supprimant que les insertions intactes. `sector-prize-compositions.spec.ts`
exerce création sans lot, choix explicite, sauvegarde roue/ticket/admin, erreurs
et vide, avec captures1280×720/600 et320/390px. Les régressions bibliothèque,
budget et réutilisation restent couvertes ; aucun e-mail ni écriture en production.

Relecture PR #624 : le contrat réseau du catalogue est validé avant rendu
(enveloppe, types des champs utilisés, valeurs numériques, IDs uniques).
Un catalogue malformé produit un état d'erreur avec réessai et création manuelle,
pas un faux état vide. Les tests vérifient aussi le retour à un catalogue valide
sans ajout automatique. Le détail montre les conditions proposées et l'achat
requis selon le même mapping que la copie, avec captures à 1280×720/600 et mobile.


### Stock disponible dans l’éditeur classique — #1131

`e2e/classic-prize-stock.spec.ts` vérifie les requêtes de sauvegarde dans le cadre marchand à 1280×720, 1280×600 et 390 px. Le test couvre un stock laissé intact, la confirmation après conflit, zéro, illimité, la conservation du stock initial et la sauvegarde avant prévisualisation. Les requêtes sont interceptées. `test:prize-budget` vérifie la transmission de la référence de stock jusqu’à la DAL. `test:google-click` exerce la sauvegarde atomique sous PGlite avec un tirage intervenu pendant l’édition.

### Tirage 100 % gagnant — #629

`test:guaranteed-draw` exécute les fonctions SQL migrées et leur rollback dans
PGlite, le helper mémoire et le vrai handler de préparation avec infrastructure
simulée. Exclusion du 0 %, poids fractionnaires, redistribution après épuisement,
refus atomique sans lot, restitution, droits privés/invoker et retour arrière
sont testés. Les bornes sont déterministes côté JS et un échantillon SQL de
10 000 tirages est seedé. Il ne garantit pas un quota exact de gains.
`guaranteed-draw-rules.spec.ts` contrôle la case sans modification des chances
et l'aide du wizard/éditeur classique à 1280×720/600 et sur mobile. La preview
produit reste volontairement différente ; ne pas l'utiliser pour mesurer les
probabilités réelles. Voir [preuves et migration](releases/2026-10-23-guaranteed-draw-629.md).

### Ajustement local des libellés de roue — #631

`wheel-template-background.spec.ts` conserve le minimum de référence de 25 px
et teste son exception locale lorsqu'un texte ne tient pas. Les contrôles de
`wheel-prize-visibility.spec.ts` vérifient le lot long, sa réduction et son
dégagement par rapport au bouton, sans réduction de PERDU, à 320/390 px,
ainsi que le vrai wizard/iframe à 1280×720/600. Les suites Beauty Pop, thèmes
et finitions sont conservées. Aucun changement de moteur ou de données.

### Visibilité des lots de roue — #628

`test:wheel-segments` et `wheel-prize-visibility.spec.ts` vérifient que le
headspa de la reproduction et tous les lots distincts restent présents avant
le tirage, puis que chaque résultat exact reste visible pour l'animation.
Les tests unitaires couvrent 1 à 50 lots, libellés identiques, pertes répétées,
probabilités invalides et absence de mutation. Les rendus des six modèles
Beauté et d'Éclat sont contrôlés en public/aperçu à 320/390 px, puis le vrai
wizard/iframe avec les cinq lots à 1280×720/600. Aucune API réelle appelée.

### Habillage Beauty Pop — #626

`beauty-pop.spec.ts` vérifie les assets WebP, la bibliothèque et les budgets
de poids, les textes/pointeur sans chevauchement à320/390×740px, les fonds
manuels et changements de modèle, la rotation indépendante du contour et
un résultat unique, puis le vrai wizard/iframe à1280×720/600.
Les suites fonds/finitions Beauté, Éclat, palettes et contrastes sont rejouées.
Les assertions adaptent uniquement le contour Beauty Pop remplacé par un
cadre métallique stationnaire ; les autres rendus gardent leurs contrôles.
Captures inspectées dans [le dossier de validation](design/beauty-pop-626.md).

### Budget et finitions — #609 phase5

`test:prize-budget` vérifie le cas SFD3,08€/308€, les coûts inconnus/zéro,
les lots de chance nulle et chances invalides, les stocks limités, les bornes
des règles, le refus serveur d’un brouillon>100%, puis la vraie DAL de
sauvegarde/relecture avec base simulée : marqueur JSON conservé et vrai zéro
à nouveau reconnu. Copies inconnues distinctes des vrais zéros.
Depuis #740, `wizard-prize-budget.spec.ts` vérifie les coûts inconnus/zéro,
les raccourcis de l’état vide, les règles invalides sans écriture et la sauvegarde
des jeux déjà publiés ; le bloc de budget est masqué dans le wizard.
`wizard-prize-rules-740.spec.ts` couvre les défauts 60/7 des créations Beauté,
30/1 des autres secteurs, la conservation des règles existantes (0/1, 30/1,
91/13), leur sauvegarde et l’infobulle au clic/clavier sur mobile et 1280 px.
Captures1280×720/600 et320/390px, vrai cadre et API interceptées ; les anciens
parcours phases1–4 restent rejoués. Le succès ne prouve pas une écriture réelle
ni un déploiement. Contrôles serveur admin, catalogue et permissions conservés.

### Compositions proposées — #609, phase 4

`test:prize-compositions` contrôle les profils 40/70/100 %, les arrondis,
le coût pondéré par participation, les catalogues vides/inactifs/invalides,
la déduplication, les champs Beauté et les copies indépendantes sans stock
historique. `wizard-prize-compositions.spec.ts` teste les trois onglets,
le détail, l’application sur jeu vide, la confirmation et son annulation sur
jeu rempli, les modifications puis le payload de sauvegarde sans PERDU,
les erreurs/réessais et le clavier. Captures 1280×720/600 et 320/390 px.
Les API sont interceptées : aucune campagne réelle n’est modifiée.
Les suites phases 1–3 et le smoke CSS compilé restent obligatoires.

## Téléchargements — #596

`e2e/admin-campaign-qr.spec.ts` contrôle la popin immédiate, QR visible/clic
droit, SVG téléchargé, refus/réessai, annulation des préparations lentes,
nettoyage des URL, double clic, un seul dialogue depuis Jeu prêt, menus réels
Wizard/éditeur, export CSV et affiche : confirmation, sauvegarde lente/échouée,
réessai puis PNG réel. Captures 1280 × 720, 320 et 390 px et focus clavier.
Les handlers testés dans `test:admin-campaigns` gardent les ACL et ne comptent
pas une consultation inline comme un téléchargement. Fixtures développement
seulement, API interceptées ; aucun accès à une base réelle.

L'objectif est de détecter les régressions importantes sans transformer le projet en processus lourd. Une livraison est validée sur le comportement, pas sur une revue de code manuelle par le propriétaire.

## Règle simple

1. L'agent exécute les contrôles adaptés au changement.
2. L'agent explique en langage clair ce qui a changé, les risques et les résultats.
3. Pierre-Henri BRUNELLE réalise seulement le test fonctionnel indiqué lorsque le changement est visible ou sensible.
4. Le merge et la production attendent son accord explicite.

## Contrôles automatisés existants

### Réutilisation des lots — #609, phase 3

`test:reusable-prizes` couvre les vrais handlers marchand/admin et la DAL avec
sessions/base simulées : 401/403/404, ciblage de l'établissement, exclusion du
jeu courant, projection sans médias/participants/stock restant, pagination de
601 lignes avec plafond abaissé, tri/dédoublonnage et copies indépendantes avec
IDs courts. Aucun changement de schéma ou RLS, aucune écriture réelle.

`wizard-reusable-prizes.spec.ts` exerce le vrai wizard/cadre marchand, lecture
à l'ouverture de l'onglet seulement, copie limitée confirmée, stock nul ou
fractionnaire refusé, conversion en illimité, conditions/achat conservés,
ajustement de probabilité, doublons/double clic, personnalisation et sauvegarde,
onglets clavier, chargement/erreur/réessai/vide et route cible administrative.
Captures 1280×720/600 et 320/390 px ; les requêtes sont interceptées. Les GET
réels anonymes sont aussi vérifiés. La fixture demeure inaccessible en production.

### Composition et bibliothèque des lots — #609, phases 1 et 2

Complément #611 : la bibliothèque est contrôlée à 1280×720/600, 1894×1040
et 320/390 px avec sept suggestions, en-tête/fermeture/pied intégralement
dans le viewport avant et après défilement du catalogue. Le test
`smoke:prize-library`, exécuté après le build en CI, rend le vrai composant
avec les CSS compilés (seule l'enveloppe portail est substituée pour le SSR).
Il refuse les styles du module absents et vérifie les dimensions, l'absence
de débordement et le pied fixe sur cinq viewports. Ce smoke sans interaction
ne remplace pas les E2E clavier, ajout et ajustement, ni une recette Vercel.
Il ne requiert aucune route de développement en production ni aucune donnée réelle.

Audit du 21 octobre : tester le focus **visible** après ajout en fin de catalogue
et après annulation d'un ajustement, sur ordinateur et mobile ; la présence du
focus dans le dialogue ne suffit pas. Vérifier que l'annulation ne crée aucun
lot, que la position du catalogue est restaurée, que les chances restantes et
les coûts indicatifs sont expliqués et que les états court/vide/erreur ont une
hauteur naturelle sur ordinateur, également avec les CSS compilés.

`wizard-prize-composition.spec.ts` et `wizard-prize-library.spec.ts` vérifient
l’édition des lots, l’ajustement direct des chances, les dépassements provisoires
avec alerte unique, l’ajout multiple et la prévention des doublons, le choix
explicite de la part disponible, les champs envoyés et le blocage des répartitions
invalides avant tout appel API. Les captures 1280×720/600 et 320/390 px couvrent
le panneau et la bibliothèque, clavier/focus, chargement/erreur/réessai/vide.
La suite `wizard-responsive.spec.ts` complète la matrice jusqu’à 1920 px.
Les API sont interceptées ; aucune donnée métier n’est écrite.
`test:beauty-catalog` vérifie les secteurs, le mapping, l’authentification et
l’indépendance des identifiants de lots entre jeux.

`wizard-prize-audit.spec.ts` complète le contrôle avant recette : catalogue
dense, onze lots à libellés longs, captures 1280×720/600 et 320/390 px,
absence de débordement dans les fenêtres/lignes et lot ciblé visible sous la
barre fixe. La composition teste aussi un nouveau stock limité, sa copie
indépendante et le total à zéro. `test:marketing-action-library` vérifie le
refus serveur d’une publication sans chance gagnante, sans bloquer les brouillons.
Voir `docs/releases/2026-10-20-wizard-prizes-sfd-audit-609.md` pour les réserves
explicitement laissées aux phases suivantes.

### Vitrine et découverte des modèles — #601

`site-refresh.spec.ts` vérifie le défilement manuel, l’aperçu natif modal,
Échap/le focus restitué, les destinations des cartes métiers et le suivi
compact. La matrice 320/360/390/768/1280/1440 px contrôle le débordement et
l’ordre des CTA avant l’illustration mobile. `product-proof.spec.ts` couvre les
six onglets Beauté, un seul panneau visible et les touches fléchées/Home/End ;
les synthèses/relances détaillées restent testées sur Beauté.
`landing-conversion.spec.ts` exerce les clics modèles/spécialités avec le vrai
SDK sur token fictif et réseau intercepté. Les nouveaux contrôles confirment
également l’absence de POST métier et de mesure après refus. Les suites démo,
SEO, articles, marque/FAQ et consentement sont conservées.

### Contrôle visuel obligatoire des écrans à 1280 px — #576

Complément #600 : `wizard-polish-600.spec.ts` vérifie les illustrations sans
letterboxing, les champs à trois lignes, la barre d’actions sticky à
1280×600/720, 390 px et 640×360, les cartes partagées (dont sélection), la
progression à 250 px et les saisies envoyées aux endpoints marchand/admin
interceptés. Comparer les tailles, familles, interlignes et dimensions des
textes du brouillon aux vrais rendus de jeu à 390×740 dans des pages séparées,
pour cinq roues et deux tickets. Les cas visuels portent `@visual-1280`.
Vérifier aussi le cadre limité à 260 px, l’augmentation du sous-titre de 2 px,
les palettes Éclat/Moderne, les cadeaux et le pointeur de la miniature Moderne,
et l’absence de chevauchement entre son texte secondaire et sa roue.
L’iframe visuelle est inerte ; la popin doit conserver Tab/Escape et le retour
du focus. Aucune API réelle ni écriture de données de test.

Toute création/modification d'écran doit ajouter ou adapter un test navigateur
**1280×720**, dans le vrai cadre de navigation applicable (menu, en-tête et
barres d'actions inclus), plus **1280×600** pour les écrans denses. Contrôler
aussi le mobile pertinent. Couvrir les états touchés : formulaire, tableau,
erreurs et popin ; aucune donnée personnelle ou requête métier réelle dans les
fixtures. Ne pas utiliser le simple viewport d'un composant nu pour conclure
que l'écran complet tient dans l'application.

Dans le SaaS : `e2e/helpers/visual-1280.ts` fournit la capture et le contrôle de
débordement horizontal des pages/formulaires. Le test porte le tag
`@visual-1280` et se lance avec :

```powershell
npm run test:visual-1280 -w @okado/web-app
```

Le job CI **Visual checks at 1280px** exécute ces tests et publie leurs captures
et le rapport Playwright dans l'artefact `visual-1280` (7 jours). **Les assertions
et captures ne remplacent pas l'inspection visuelle** : ouvrir les images,
vérifier lisibilité, chevauchements, zones tronquées, focus et actions, puis
consigner le résultat dans la PR. Ce n'est pas un comparateur pixel avec une
baseline automatiquement approuvée. Le helper est réutilisable ; la couverture
initiale porte sur le Wizard, pas automatiquement sur tous les écrans futurs.
Pour la landing, appliquer la même exigence dans ses tests navigateur.

### Images du jeu et réglage d’assombrissement — #991 / #994

Les suites `wizard-background-upload-scroll.spec.ts` et `campaign-background-darkening.spec.ts` couvrent l’état vide et l’état avec image, le remplacement par import, l’annulation du sélecteur, la suppression/réimport du logo, les actions de bibliothèque, les noms de fichier longs, le focus restitué, les tailles numériques et les zones tactiles. Les captures de recette du Wizard montrent les sections Logo et Fond sur ordinateur (1440 px), tablette (768 px) et mobile (390 px), avec et sans image.

Le voile est testé à 0, 35 et 100 %, réinitialisé à 0 %, conservé après un passage en mode Couleur, puis sauvegardé et relu via le stockage local de campagne simulé par la DAL. Les aperçus du Wizard et de l’éditeur, le rendu public et l’aperçu joueur couvrent une roue et un ticket de Noël avec un fond personnalisé. Le rendu isole le voile sur l’image d’arrière-plan ; les logos, textes et commandes restent sur une couche distincte. Les tests interceptent le réseau et n’écrivent aucune donnée réelle. Le nom/poids/source du fichier ne sont pas restaurés après rechargement (voir la limitation dans `docs/PRODUCT.md`).

`e2e/wizard-responsive.spec.ts` rend le vrai `MerchantShell` et le Wizard sur
fixture développement : jeu/lots à 1280×600/720, création/édition et assistance,
roue/ticket, brouillon non sauvegardé visible dans l'aperçu, clavier/Escape/focus,
320/390/768/1024/1366/1440/1536/1920 px, formulaire et téléphone contenus.
Les réductions de viewport équivalentes au reflow 125/150/200 % vérifient la
redistribution CSS et la conservation de l'état ; elles ne constituent pas
une mesure du zoom du navigateur, du facteur d'échelle OS ou de conformité
WCAG complète. API/HTTPS interceptées, aucun stockage ou e-mail réel.
[Mesures, analyse et recette](releases/2026-10-18-responsive-wizard-576.md).

`e2e/wizard-intermediate-preview.spec.ts` (#923) vérifie que la preview reste
à droite du formulaire sur les largeurs de fenêtre 940/1024/1180/1200/1366/1410
px, que le téléphone garde au moins 200 px et qu'il n'y a pas de débordement.
Le test ouvre et ferme aussi la navigation en tiroir à 1024 px, confirme la
preview intégrée à 1280×720, et vérifie l’accès par fenêtre quand la hauteur
est trop courte (1280×600) ou la largeur sous le seuil (900×900). Le seuil est
aussi vérifié à 940×720. Captures visuelles 940×900 et 1280×720/600 ; APIs
interceptées, données synthétiques.

### Image PNG de la prévisualisation — #920

`e2e/preview-image-export.spec.ts` utilise la vraie page de prévisualisation sur
fixture de développement pour une roue et un ticket à gratter. Il vérifie le
téléchargement d’un PNG ouvrable en résolution 3×, l’action sur mobile et
l’absence de bande latérale en exportant la largeur cliente visible, ainsi que
le libellé et l’interligne du bouton « Télécharger l’aperçu ». Le test couvre
roue et ticket à gratter. `e2e/preview-dialog.spec.ts` vérifie aussi l’export
depuis l’iframe de la popin desktop avec le parcours marchand existant. Les
fixtures synthétiques n’accèdent ni à Supabase ni à un jeu réel. Le scénario
« l’export PNG conserve la transparence d’un logo » compare un pixel sous un
logo WebP transparent au rendu navigateur et vérifie aussi un pixel opaque du
logo. Il utilise des images partageant le même chemin avec des paramètres
différents, comme les ressources servies par l’optimiseur Next, pour détecter
une substitution dans le cache d’images.

### Texte principal Sunset Drive — #934

`e2e/sunset-drive.spec.ts` vérifie le retour automatique à la ligne du texte
principal long dans la page de jeu et sa prévisualisation aux largeurs 320,
390 et 768 px, puis dans l’aperçu du Wizard à 1280×720 et 1280×600. Le test existant
`e2e/sunset-scratch.spec.ts` protège les retours à la ligne explicites.

### QR de prévisualisation — #578

`npm run test:preview-qr -w @okado/web-app` teste le handler, le SVG et les jetons
signés avec infrastructure isolée : session/propriété, brouillon, 30 minutes,
reprises sans événement de téléchargement. `e2e/preview-qr.spec.ts` teste le
composant partagé à 320/390/1280 px et les reprises marchand/admin après
403/500, HTML, panne réseau ou SVG invalide. Fixture interdite en production,
API interceptées, captures synthétiques inspectées, aucun appel base ou e-mail
réel. Le replay historique prouve HTTP 200 pour la requête signalée ; ce n'est
pas une preuve des pixels historiques. [Analyse et recette #578](releases/2026-10-18-preview-qr-replay-578.md).

### Actions du Wizard et liens de Mon compte — #564

`e2e/marketing-action-library.spec.ts` teste les composants réels du Wizard et
de Mon compte dans la fixture `template-rendering-proof`, interdite hors
développement. À 320/390/768/1440 px : titre exact « Les actions », absence du
suffixe « Facultatif », mêmes icônes de marques, badges de présence, fiche Google
préservée, saisie sans sauvegarde implicite, sauvegarde explicite sur le bon site
et conservation des liens non modifiés. Les API sont interceptées et les données
synthétiques ; aucune preuve d'écriture Supabase réelle n'est revendiquée.

### Options du Wizard et polices Beauté — #551 / #553

`e2e/wizard-options-551-553.spec.ts` utilise les vrais Wizard/éditeur et rendus de
jeu dans la fixture développement existante `template-rendering-proof`, HTTP 404
en production. Toutes les API et sorties HTTPS sont interceptées : création
`review_prompt` sans URL Google, objectif/actions/collecte existants conservés,
sélection des trois familles sur chaque roue/ticket (Éclat inclus), corps de sauvegarde réel
et réhydratation synthétique, rendus intégré/public/prévisualisation à 320/1280 px.
Les rendus vérifient aussi la famille CSS calculée et des accents/retours à la ligne.
La validation d'entrée accepte chaque couple template/police, sans changer les
défauts ni les options d'affiche. Rejouer aussi `beauty-wheel-themes.spec.ts` et
`test:wizard-marketing-actions -w @okado/web-app`. Aucun compte, gain ou e-mail
réel n'est créé ; cette recette ne teste pas une écriture en base de production.

`test:analytics-consent -w @okado/web-app` vérifie les deux implémentations,
absence/refus/expiration/version du choix, retrait et nouvel accord, nettoyage
des identifiants sans toucher aux autres stockages, minimisation des propriétés
et absence d'envoi serveur sans consentement ou sans contexte de requête.
`test:data-lifecycle -w @okado/web-app` exécute le SQL historique sous PGlite
sur des données fictives (seuils 3/5 ans depuis création, dépendances, absence de
métadonnées libres en archive, droits/RLS et exécution répétée). Ces suites sont
dans la CI ; elles ne prouvent ni le contrat fournisseur ni l'activation de la
maintenance sur la production.

`analytics-consent.spec.ts`, dans chaque application, teste le vrai SDK et le
bandeau : aucun appel avant accord, refus durable, reprise après accord,
suppression navigateur au retrait et navigation disponible. L'API PostHog et
Vercel Analytics sont interceptés, le token est une fixture locale, aucun
événement n'est transmis au projet réel. Les indices headless du navigateur
de test sont neutralisés uniquement dans la fixture pour vérifier la capture
humaine ; le filtrage des bots du code applicatif reste inchangé. Pour lancer
ces tests, construire/démarrer la landing et le SaaS local avec
`NEXT_PUBLIC_POSTHOG_KEY=phc_consent_fixture` et `NEXT_PUBLIC_POSTHOG_ENABLED=true`.
Ne jamais réutiliser une clé réelle pour cette recette.

Suite #617 : `e2e/cookie-menu-placement.spec.ts` vérifie le contrôle cookies en
bas à droite, hors de la barre supérieure et sans superposition à Déconnexion.
Un espace réservé sous le vrai `MerchantShell` protège les actions du wizard ;
le contrôle reste sous le menu mobile et les fenêtres métier. Marchand et
administration (alertes incluses), 1280×720/600 et
320/390 px : menu défilable, actions non recouvertes, ouverture au clavier,
retour du focus et refus durable. Le site public conserve son gestionnaire de
cookies ; sur la page d’accueil, son lanceur flotte à partir de 1280 px et reste
dans le flux normal en dessous pour ne pas recouvrir le contenu essentiel. Les
tests responsive vérifient les indicateurs marchands aux largeurs 320, 390, 768,
1024, 1280 et 1440 px. Les captures doivent être inspectées ; API et analytics
sont interceptées.

Suite #877 : `tests/analytics-consent-scenarios.ts` exerce les libellés
« Continuer sans accepter » et « Accepter les cookies », les styles de boutons,
leur alignement horizontal sur ordinateur et vertical sur mobile (320/390 px),
ainsi que la conservation des choix. Les parcours existants de consentement,
d’identité et de navigation réutilisent ces mêmes libellés. Les captures sont
produites avec des réponses PostHog et Vercel interceptées ; aucun événement
réel n’est envoyé.

Suite SEO du 21 octobre 2026 (#507) : la suite unitaire parcourt tous les
articles du registre dans les deux helpers et vérifie les libellés réellement
filtrés, ainsi que les slugs inconnus, segments privés et paramètres refusés.
`landing-conversion.spec.ts` teste le listing et des articles des deux lots
avec le vrai SDK : refus, accord, retrait, page inconnue classée `/other`,
navigation interne de découverte distincte d'un vrai départ vers
l'inscription. Les requêtes analytics et l'inscription externe sont
interceptées ; aucun compte ni événement PostHog de production n'est créé.

Complément #592 : `analytics-identity.spec.ts` vérifie les vrais paquets du SDK,
leurs identifiants et le contexte du site dans le vrai shell : session existante,
premier événement métier, connexion avant redirection, plusieurs établissements,
focus/route après perte d'identité, changement d'utilisateur et retrait/nouvel
accord. L'e-mail authentifié est mis à jour dans le profil (y compris son
changement), dédupliqué et exclu des événements ordinaires. Aucun alias
automatique. La CI possède un job dédié avec clé fictive et réseau intercepté ;
les tests unitaires incluent le vrai handler QR (identité principale, site actif,
refus d'une campagne étrangère) et la liste blanche des profils. Le bandeau
commun est capturé à 1280×720, 320 et 390 px. L'historique PostHog et les données
de production ne sont pas modifiés par ces contrôles.

#498 : `npm run test:metrics -w @okado/web-app` vérifie les helpers partagés,
les vrais repository/handlers, les nouveaux agrégats SQL et rollback sous PGlite :
1 005 contacts/opt-ins, historique de retrait prouvé/inconnu, premier jour UTC,
pertes/expiration, stock 20 %/illimité/épuisé, essais sans Stripe, ratio pondéré,
refus publics, caisse/forçage/achat, réinitialisation et clés idempotentes.
Rejouer les suites #496, notifications, e-mails, Supervision et essais. Les sept
scénarios `participation.spec.ts` couvrent aussi le vrai clic social à 320/390/1280 px,
deux clics volontaires distincts et aucun événement en preview. API interceptées,
aucune écriture métier réelle ni e-mail pendant les tests.

#496 : `npm run test:participations -w @okado/web-app` exécute la migration réelle sous PGlite, les vrais handlers avec infrastructure isolée, les capacités signées et le client de grattage. Couvrir pertes anonymes, gain/perte avec formulaire avant/après jeu, doublons, 1 005 parties, UTC, sites, RLS, sessions expirées/brouillons, anciennes preuves et rollback sans suppression de données. `e2e/participation.spec.ts` utilise le vrai parcours sur fixture développement à 320/390/1280 px, toutes API interceptées : préparation non comptée, premier grattage sans coordonnées, absence de deuxième requête et preview sans compteur réel. Aucun accès base ni e-mail réel ; fixture HTTP 404 en production.

#981 complète la même suite avec la validation du cookie signé, les erreurs de saisie et de stockage, les refus anon/authenticated et le SQL de collecte. Elle vérifie une seule fiche lors d’une reprise, aucun jeu ni gain au formulaire, la preuve du consentement conservée, le rattachement de la fiche au gain et le même identifiant sur l’ouverture, le formulaire, le clic et le grattage.

#1086 vérifie dans `test:participations` le refus, l’absence de choix et l’accord explicite, ainsi que l’absence de preuve et d’opt-in après un refus. Le SQL couvre la reprise sans doublon et l’attribution d’un gain sur une ancienne campagne de collecte. `gain-popins.spec.ts` vérifie la roue et le ticket, en jeu et en prévisualisation, avec ou sans collecte préalable. Les cas de refus avant jeu utilisent le tag `@visual-1280` et capturent le formulaire à 1280 × 720, en complément du parcours mobile.

### Disposition de l’éditeur d’e-mail de gain — #921

`e2e/reward-email-editor-layout.spec.ts` contrôle le formulaire à gauche et
l’aperçu à droite en 1280×720 et 1280×600, puis leur empilement à 390×844.
Le test vérifie l’absence de débordement et que l’objet modifié apparaît dans
l’aperçu en direct. La fixture utilise des données synthétiques ; aucune
sauvegarde ni aucun e-mail réel ne sont effectués.

| Contrôle | Usage |
|---|---|
| `npm run verify:source` | Vérifie les fichiers critiques et l'encodage. |
| `npm run lint:web` / `npm run lint:landing` | Vérifie la qualité statique de l'application touchée. |
| `npm run build:web` / `npm run build:landing` | Vérifie que l'application touchée se construit. |
| `npm run smoke:critical` | Exerce les flux critiques avec un compte et un environnement explicitement configurés. À lancer uniquement avec l'autorisation adaptée, car il crée puis nettoie des données de test. |
| `npm run smoke:security` | Vérifie les garde-fous de sécurité prévus par le projet. |
| `npm run test:e2e` | Lance les tests navigateur Playwright du SaaS. Le serveur local démarre automatiquement, sauf si `PLAYWRIGHT_BASE_URL` désigne une URL de test explicite. |
| `npm run test:reward-email -w @okado/web-app` | Vérifie le modèle recommandé, les anciens standards, les personnalisations, conditions/dates, QR et code de secours, échappement HTML et lien RDV conditionnel. Contrôle le rendu en 680/390/320 px sans envoyer d’e-mail ni écrire en base. |
| `npm run test:gain-notifications -w @okado/web-app` | Vérifie migrations/RLS dans PostgreSQL isolé PGlite, les vraies routes et le worker avec dépendances simulées, sélections simultanées, répétition volontaire des gains dans chaque canal, activation non rétroactive et désactivation isolée, dates d’expiration/statut récupéré, périodes locales, listings complets et reprises idempotentes. Inclut cron quotidien, reprise indépendante avant 23 h, maintenance désactivée par défaut sans purge, traitement au-delà de 20 parties, budget et limite de volume sans troncature. Aucune écriture de production ni e-mail réel. |
| `npm run test:landing` | Après `npm run build:landing`, vérifie les logos, CTA, FAQ et liens du site marketing sur desktop, mobile 390 px et mobile 320 px. Lance le site construit sur le port 3200, sauf si `PLAYWRIGHT_BASE_URL` est renseignée. Aucun compte ni écriture métier. |

La CI GitHub exécute la vérification de source, le lint et le build de l'application web, ainsi que le lint et le build du site marketing, pour les PR et `main`.

La [matrice des parcours critiques](TEST_MATRIX.md) relie chaque parcours bloquant à sa preuve actuelle et indique les tests restant à ajouter.

## Landing agences de voyage — #956

`apps/landing-page/e2e/agencies-travel.spec.ts` vérifie la page indexable et
son canonical, la roue superposée à chacun des trois fonds et la disponibilité
des modèles en roue et ticket, le parcours local des deux formats, l’absence
d’action Google ou de requête métier,
la démo juste après le hero, le tarif en fin de page, les cinq cas d’usage, le
CTA pilote réseau, le HTML structuré WebPage/FAQ, les liens/sitemap et
l’absence de débordement à 320/390/768/1280 px. Le parcours au clavier contrôle
le focus ; la roue est lancée par clic et le ticket est réellement gratté au
pointeur, avec une seconde vérification de révélation clavier. L’image du hero
montre l’écran joueur complet (logo, textes, roue et CTA) ; les captures
desktop et mobile sont inspectées. La démo n’enregistre ni coordonnées ni
participations et ne crée aucun lot ou e-mail. Les consentements marketing et
les avis Google restent distincts et les indicateurs sont vérifiés séparément.

## Démo marketing responsive — #514

`apps/landing-page/e2e/landing-demo.spec.ts` vérifie l'accueil, Restaurants et
Instituts de beauté à 320/390/768/1440 px : roue contenue dans le téléphone,
étapes et résultats accessibles, boutons tactiles, absence de débordement,
parcours avec/sans simulation Google, retour du focus et remise à zéro des
champs. Un scénario clavier et mouvement réduit couvre le parcours sans saisie ;
un autre annule le résultat différé lors d'un redémarrage pendant la rotation.
Les captures sont locales ; les coordonnées sont fictives, le choix de mesure
est refusé et les requêtes analytics interceptées. Aucun POST métier attendu.
Rejouer aussi les suites SEO, marque/FAQ et consentement existantes.

Complément #516 : contrôler les huit secteurs/quatre pertes et le centre
gagnant à 337,5° (rotation cible 1 777,5°), les logos sans étoile, puis les
parcours Google sans note/1 étoile/5 étoiles sur les trois pages. Les tests
contrôlent les radios natifs au clavier, la remise à zéro de la note et des
champs depuis Google/l'e-mail, l'absence de requête Google/POST et de stockage
local/session supplémentaire. La confirmation explicite l'e-mail/spams ;
l'aperçu utilise une adresse fictive fixe et un QR non utilisable, jamais les
coordonnées saisies. Les KPI restent inchangés et les nouvelles étapes n'ajoutent
aucun événement ni propriété analytics.

Simplification #516 : contrôler les noms inchangés « Le bistro » / « L’atelier
beauté », les libellés repris du SaaS, l'absence d'encart pédagogique et des
mentions répétées de simulation dans le téléphone. Un seul avertissement reste
à l'extérieur. Le QR illustratif est visible dès la confirmation ; aucun lien
de retrait réel ni téléchargement n'est exposé. Rejouer les mêmes parcours,
radios clavier, reset et protections réseau/stockage après l'allègement.

## Retraits dans Résultats — #1121

`npm run test:metrics -w @okado/web-app` vérifie les droits d’exécution SQL, le refus inter-établissements, l’achat explicite, les états du gain, le journal et la réinitialisation. Les handlers Résultats et l’ancien point d’entrée authentifié transmettent l’établissement de session à une seule fonction SQL par commande. Le Quality Gate vérifie également deux connexions PostgreSQL indépendantes sur le même gain, depuis Résultats et la caisse.

`npm run test:visual-1280 -w @okado/web-app -- results-prize-redemption.spec.ts` couvre l’annulation de la confirmation, le retour du focus, le refus serveur et la confirmation de l’achat sous le cadre marchand à 1280 × 720, 1280 × 600 et 390 px, avec des données synthétiques.

## E2E : mise en place progressive

Complément #536 : la démo ne propose plus de validation marchand ni son CTA,
sur les trois pages. Vérifier le focus confirmation → aperçu e-mail, les KPI
inchangés, l'absence d'appel métier/stockage et le reset. Les captures de la
roue, action, formulaire, confirmation et e-mail sont inspectées aux quatre
largeurs ; les textes/boutons restent contenus et la roue complète. Le retrait
réel SaaS n'est pas modifié. Les preuves métier et synthèses de #520 restent
couvertes par `product-proof.spec.ts`.

Complément #605 : les neuf captures de modèles sont rendues à 390×844 CSS px,
au facteur 2, sans le portail indicateur Next.js dans la capture seulement.
Les tests vérifient les dimensions intrinsèques, les centres de roue assortis
aux modèles, les zones de grattage contenues (216 px maximum, tous modèles)
et leur centrage horizontal et vertical dans les captures de téléphone
sur les neuf tickets, en public, aperçu et jeu-prévisualisation.

### Qualité du funnel d'acquisition — #507

`landing-conversion.spec.ts` exerce le vrai SDK, avec tous les paquets gzip/JSON
interceptés : début/fin une fois par tentative, pas de double comptage sur les
retours, reset, refus/absence/retrait, absence de replay après accord, CTA avant
navigation, pages autorisées et UTM sans donnée libre. Les quatre tailles de la
landing sont couvertes ; le token est la fixture locale, jamais une clé réelle.

`acquisition-identity.spec.ts` nécessite deux builds locaux avec cette fixture :
`PLAYWRIGHT_BASE_URL=http://localhost:3310 LANDING_TEST_BASE_URL=http://localhost:3308
npm run test:e2e -w @okado/web-app -- acquisition-identity.spec.ts`.
Les espaces d'URL www/app sont intégralement redirigés vers ces serveurs locaux ;
le POST signup et l'onboarding sont simulés, toute autre sortie est bloquée.
Vérifier cookie partagé, identifiant anonyme conservé au début d'inscription et
rapprochement `$identify` au même identifiant marchand que le contrat serveur.
Ce test n'est pas une création de compte ni une preuve de conversion organique.
Sans le second serveur explicitement fourni, ce scénario est ignoré.

La suite isolée `test:analytics-consent` vérifie aussi les routes sensibles
regroupées en `/other`, les UTM rejetés, les options d'envoi immédiat et la
synchronisation volontaire des deux implémentations. Relancer lint/build des
deux apps, les suites de consentement et les régressions publiques d'auth.

### Notifications de gains — #473

Le retour propriétaire du 6 octobre ajoute les tests SQL de lecture des noms, stabilité et expurgation des snapshots privés ; échappement HTML, noms absents/partiels et compatibilité des anciens jobs ; objets datés aux changements de mois/année et parties numérotées. Le lien de préférences est testé sans session, sans droit sur le site et en multisite : cookie de site autorisé, redirection interne fixe et aucune mutation de préférence. Les rendus doivent montrer les noms et le pied de page, sans logo Okado.

`npm run test:e2e -w @okado/web-app -- gain-notification-settings.spec.ts` teste le composant réel dans une fixture uniquement développement, à 320/390/1280 px : défaut désactivé, choix simultané des quatre canaux, préférence unique appliquée à plusieurs établissements, sauvegarde, rechargement et erreurs sans faux succès. Les API de préférences sont interceptées ; la fixture n’accorde aucun accès et renvoie 404 en production. Les droits des vraies routes sont vérifiés séparément par les tests serveur.

`node --experimental-strip-types scripts/preview-gain-notifications.mjs` depuis `apps/web-app` génère le HTML exact des quatre modèles avec données fictives et 12 captures à 680/390/320 px, sans Resend ni Supabase. Inspection visuelle requise après génération ; compatibilité Gmail/Outlook réelle à valider avec un destinataire de test autorisé avant activation générale. Les tests isolés ne prouvent ni la migration de production ni le fonctionnement du cron Vercel.

Le socle Playwright est suivi dans l'Issue [#2](https://github.com/Znybnl/growth/issues/2). Les premiers tests non destructifs couvrent les pages de connexion et d'inscription, l'explication d'un QR de prévisualisation invalide et l'absence de donnée révélée par un code de retrait inconnu. Un test d'accès au Wizard existe aussi, mais ne s'exécute qu'avec un compte de test fourni explicitement par `OKADO_E2E_EMAIL` et `OKADO_E2E_PASSWORD`.

### Compte de test de référence

- **Adresse** : `e2e@okado.app`.
- **Usage** : seul compte autorisé pour les E2E qui s'authentifient ou créent des données métier.
- **Secret** : les variables `OKADO_E2E_EMAIL` et `OKADO_E2E_PASSWORD` restent uniquement dans `apps/web-app/.env.local` et, lorsque les E2E seront exécutés en CI, dans les secrets GitHub Actions. Elles ne sont jamais versionnées ni nécessaires au runtime Vercel de production.
- **Cloisonnement** : le compte possède son établissement et son workspace dédiés. Tous les jeux et données créés par les tests commencent par `E2E —` et sont nettoyés à la fin du scénario lorsque cela est possible.
- **Nettoyage** : chaque nouvelle session supprime les jeux, participations et données de test créés lors de son exécution ; aucun jeu E2E ne doit rester utilisable après un test réussi.
- **E-mails de gain** : leur envoi vers `e2e@okado.app` est explicitement autorisé afin de vérifier le parcours de bout en bout. Les e-mails créés par le smoke portent l'objet `[TEST]` et le test vérifie leur prise en charge par le système d'envoi. Aucun autre destinataire ne doit être utilisé par défaut.
- **Interdiction** : ne jamais diffuser ses QR codes, l'utiliser pour un commerce réel ou mélanger ses données à celles d'un marchand existant.

Les tests E2E ne deviennent des checks CI obligatoires qu'après stabilisation d'un parcours. Cette progression évite qu'un test instable bloque les livraisons.

## Parcours bloquants

Un changement qui touche l'un de ces parcours doit avoir une preuve de test automatisée ou manuelle avant production. Si le parcours échoue, la livraison est bloquée.

| Parcours | Vérification minimale |
|---|---|
| Inscription, connexion et session | Créer ou connecter un compte, arriver au bon espace et conserver la session. |
| Onboarding et Wizard | Accéder au Wizard, enregistrer un brouillon, compléter puis publier un jeu valide. |
| Jeu public | Ouvrir le QR de diffusion et jouer sur roue et ticket à gratter. |
| Actions et collecte e-mail | Vérifier l'ordre des actions par visite, la collecte indépendante et le consentement marketing facultatif. |
| Gain et e-mail | Vérifier le résultat, le code/QR de retrait et l'e-mail correspondant. |
| Retrait | Vérifier le PIN, le retrait normal, le retrait forcé avec motif et le blocage d'un second retrait. |
| Prévisualisation | Vérifier l'isolation des stocks et indicateurs. |
| Résultats, export et stocks | Vérifier les indicateurs, les contacts et la cohérence du stock disponible. |
| Multi-sites | Vérifier la séparation des établissements et le changement de site. |
| Paiement | Vérifier le parcours uniquement lorsqu'il est modifié. |

## Choisir le bon niveau de test

### Relances d’expiration — #304

`test:reward-reminders` exécute le vrai SQL sous PostgreSQL PGlite (défauts sans écriture, droits, isolation, 20 jours, DST, J−N, passages tardifs, activation avant le passage, minuit local, exclusions, payload immuable, reprise/lease/verrou, désactivation, absence de doublon et rollback). La correction quotidienne est réexécutable, préserve les préférences/données et désactive uniquement le job Supabase obsolète s’il existe. Les vrais handlers/worker sont testés avec dépendances isolées : origine/session/compte, secret cron commun, ancien schéma refusé, arrêt serveur, reprises dans le budget, idempotence, rendu et données non nominatives. La configuration Vercel teste un seul ajout quotidien et les trois crons existants inchangés. `reward-reminders.spec.ts` couvre le composant réel sur fixture de développement, API interceptées, à 320/390/1280 px ; compte/site, persistance, lecture seule, validation indépendante de l’autre formulaire, centrage de la case sur le libellé et activation par clic sur le texte (#927). Rejouer les tests e-mail initial, notifications et Supervision. Maquettes 680/390/320 px issues du vrai renderer, QR fictif ; fixture HTTP 404 en production, routes sans session/secret 401. Aucun test ne programme ni n’envoie de relance réelle.

- **Changement visuel localisé** : lint, build et vérification visuelle de la page touchée.
- **Changement métier ou API** : lint, build, test du parcours concerné et non-régression des autorisations/données.
- **Changement auth, jeu, gain, retrait, e-mail, paiement, prévisualisation ou multi-sites** : contrôles précédents + smoke ou E2E adapté + validation fonctionnelle du propriétaire.
- **Évolution majeure** : régression complète de tous les parcours du tableau avant production.

## Rose poudré / Noir & Or — #462 / #463

Rejouer `beauty-wheel-backgrounds.spec.ts`, `beauty-rose-noir.spec.ts`, `beauty-wheel-polish.spec.ts`, `beauty-wheel-themes.spec.ts`, `wheel-template-background.spec.ts` et `halloween-wheel.spec.ts` en Chromium sur le serveur de développement. Contrôles : fonds natifs/manuels/couleurs sans mutation, anciennes couleurs enregistrées, images décodées, galerie, mobile 320/390 px, couverture à 1280 px, roue centrée Noir & Or, vrais lots/contrastes/voisins, clic/résultat unique et finitions #461. Pour #951, comparer Noël traditionnel et Noir & Or en aperçu et en public : seules les formes du contour et du pointeur sont communes, avec l’or Noir & Or préservé ; le centre, les lots, la rotation et les autres modèles restent inchangés. Les appels de jeu sont interceptés, sans écriture métier. Après build, contrôler les URL statiques et optimisées des deux fonds sur le SHA candidat Vercel ; la fixture doit rester HTTP 404 en production.

## Texte principal du template Noël rouge — #960

`christmas-wheels.spec.ts` reproduit le titre `gippy\ngippy` et la capture de
récidive `gfhg\ngjpqy` sur Noël traditionnel, avec un sous-titre long, en page
publique et dans l’aperçu intégré à 320 et 390 px. Le titre et le sous-titre
courts sont aussi vérifiés ensemble. La hauteur de ligne reste à 1,04 ; le
correctif réserve uniquement une petite zone de peinture sous la dernière ligne
et la compense dans le flux pour préserver l’espacement du sous-titre. Les
modèles Noël rose poudré et Noël naturel sont audités avec le texte long ; les
captures sont inspectées pour confirmer qu’aucun glyphe n’est rogné, que l’espace
entre les deux textes reste équilibré et que le pointeur/roue ne chevauche pas le
sous-titre.

## Roue Halloween dorée — #456

- Unitaire : `node --experimental-strip-types --import ./scripts/ts-alias-loader.mjs --test src/lib/halloween-wheel-theme.test.mjs` depuis `apps/web-app` : tous les lots et le résultat conservés, 1 à 50 lots, aucune mutation des sources.
- Navigateur local : démarrer `npm run dev -- --port 3000 --webpack`, puis `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npx playwright test e2e/halloween-wheel.spec.ts e2e/wheel-template-background.spec.ts --project=chromium` (adapter la définition de variable à PowerShell).
- Les fixtures `/dev/halloween-proof` ne sont accessibles qu’en développement. Les APIs du jeu sont interceptées : aucun lot réservé, aucun e-mail envoyé, aucune écriture métier.
- Vérifier 320/390/600/1280 px, chargement des dix assets (fond, cadre affiné, calligraphie affinée, texture et six pictogrammes), hydratation, logo texte/image/aucun, sous-titre, titre éditable, zéro espacement sans superposition, miniature non interactive, clic/auto-animation et formulaire du véritable lot. Le contrôle géométrique à 390 px préserve une largeur de roue de 82 % et vérifie les deux espacements initiaux communs de 50 px, sans redimensionner un titre personnalisé ; les valeurs sauvegardées restent prioritaires.
- Vérifier l’exception de packaging Halloween dans `.vercelignore`, puis les dix URL statiques et les URL `/_next/image` du fond, cadre et mot-symbole sur la preview Vercel du SHA candidat (HTTP 200, réponse image décodable). Le contrôle local ne couvre pas les exclusions de déploiement.
- Rejouer le vrai cadre de téléphone du wizard : sans sous-titre et avec sous-titre long/non sécable, à 320/390/1280 px. Vérifier la couverture jusqu’au bas de l’écran, la teinte dorée indépendante du logo blanc, le bloc secondaire à 60 % sans débordement et le disque carré non étiré.
- Contrôler également qu’un build production refuse la route de fixture. Comparaison et images : [validation visuelle](design/halloween-wheel-456.md).

## Fonds de roues issus des tickets — #458

- `e2e/beauty-wheel-backgrounds.spec.ts` : fonds natifs identiques aux tickets, import/bibliothèque prioritaire, couleur personnalisée conservée, URL absente non bloquante, aucune mutation des paramètres, miniatures et absence de propagation vers les autres roues.
- Fixtures synthétiques `/dev/beauty-wheel-backgrounds`, limitées au développement ; tester les vrais composants de l'aperçu et du jeu public à 390 px, images effectivement chargées et sans SVG décoratif superposé. Intercepter l'API de lecture ; aucune écriture métier ou e-mail.
- Rejouer `beauty-wheel-themes.spec.ts`, `wheel-template-background.spec.ts` et `halloween-wheel.spec.ts` pour les lots, couleurs, fonds et interactions existantes. Vérifier que le build production renvoie 404 pour la fixture.

## Finitions des roues Beauté — #460

- `e2e/beauty-wheel-polish.spec.ts` : six thèmes `beauty-*`, aperçu compact et jeu public à 320/390 px, JOUER sans icône et police agrandie non tronquée, reflet haut-gauche, police DM Sans des vrais lots, contour coloré unique + liseré blanc, pointeur en relief et identifiants SVG uniques. Éclat est testé séparément : centre uni/bord blanc/poids 700 et taille héritée, pointeur facetté, anneau SVG blanc de 18 unités identiques à la base de #461, miniature d'origine et clic/résultat inchangés.
- Logo texte/image/aucun : filet uniquement sous le texte. Vérifier les choix de contour personnalisés et l'absence de changement hors Beauté.
- Retour PR #461 : mesurer la réduction exacte de 1 px de JOUER à 320/390 px, vérifier l'absence du pseudo-élément de filet blanc intérieur, la bordure centrale non blanche et son ombre, le liseré blanc extérieur de 2 px et les miniatures actualisées.
- Pour chaque thème, rejouer le clic qui ouvre l'action puis l'animation jusqu'à son unique callback de résultat, sans API métier. Le mécanisme, la rotation et les probabilités ne sont pas modifiés.
- Rejouer les suites #458, thèmes Beauté, fonds de roues et Halloween ; vérifier les captures et le build. Les fixtures demeurent exclusivement accessibles en développement.
- Référence, captures et recette : [finitions Beauté](design/wheel-polish-460.md).

## Assistance administrative aux jeux — #467

`npm run test:admin-campaigns -w @okado/web-app` teste les vrais handlers et le repository avec session/base/stockage simulés exclusivement dans le processus de test : jeu marchand sans audit, ancien créateur différent, compte multi-sites, mauvais site/jeu, refus 401/403 avant lecture, sauvegarde sans changement de propriétaire, création toujours brouillon, journalisation, affiche/logo et jeton de prévisualisation limité au jeu. Le rendu de la liste vérifie les liens, le filtre compte et la pagination au-delà de 500 jeux. Aucun accès Supabase réel ni e-mail.

Rejouer `admin-campaign-access.spec.ts` sur le serveur local pour le refus HTTP des visiteurs et du compte marchand E2E. Recette propriétaire : Pilotage → Voir les jeux d’un marchand → Modifier le jeu, tester son aperçu et son QR de test, puis son affiche/logo ; vérifier les données conservées et qu’une sauvegarde ne publie pas un brouillon. Les modifications d’un jeu actif prennent effet sur ce jeu, comme dans l’éditeur marchand. Aucun test ne doit modifier une campagne réelle sans instruction explicite.

## Duplication administrative vers un marchand — #469

Régression #619 : le sélecteur de comptes qualifie la relation
`merchant_users_merchant_id_fkey`, indépendamment du chemin ajouté par les
préférences de notifications. `test:admin-campaigns` simule les deux relations,
vérifie le périmètre des comptes, la pagination au-delà de 50, le succès vide,
les refus administratifs et la journalisation technique sans message brut.
`admin-campaign-duplication.spec.ts` couvre l’erreur initiale sans faux résultat
vide ni pagination, Réessayer sans création implicite, les échecs de recherche
et d’établissements, la conservation du filtre et du compte, ainsi que les
captures à 1280×720, 1280×600, 390×844 et 320×740.
Un contrôle distant `limit(0)` a confirmé PGRST201 avant qualification et HTTP200
après qualification, sans lecture de coordonnées ni écriture. Il ne remplace
pas la recette authentifiée après déploiement autorisé.

La suite `test:admin-campaigns` couvre aussi les vrais handlers de duplication avec base/session/stockage simulés : source appartenant à l’établissement actif de l’admin, cibles associées au compte, sites archivés, refus 401/403/404, sélection invalide, brouillons sans historique/stock consommé, adaptation facultative de l’identité et des liens, audit et erreur partielle. Les helpers réels de copie des médias sont testés avec un bucket simulé (propriété/origine, dédoublonnage et indépendance de stockage).

`e2e/admin-campaign-duplication.spec.ts` exerce les vrais composants à 320/390/1280 px : menu admin vs marchand, recherche/pagination, sélection, option d’identité, création et liens, affichage des échecs partiels, non-répétition et absence d’erreur d’hydratation. Les requêtes de cette fixture synthétique `/dev/admin-duplication-proof` sont interceptées ; aucun accès administrateur n’est accordé par la fixture, qui renvoie 404 en production. `admin-campaign-access.spec.ts` teste les refus HTTP réels. Recette propriétaire : depuis une campagne de l’établissement administrateur, dupliquer vers un compte pilote de test, vérifier ses données/logo/liens/affiche et son stock initial, puis ouvrir le brouillon depuis Pilotage. La source doit rester inchangée ; aucun test ne modifie un commerce réel.

## Duplication d’un jeu marchand — #850

`npm run test:campaign-duplication -w @okado/web-app` vérifie le mapping des lots vers une copie : nouvel identifiant, conditions d’utilisation conservées (texte renseigné ou vide), achat requis conservé séparément, marqueur de coût non renseigné conservé, et absence de reprise de l’identifiant source ou du stock courant. `test:admin-campaigns` vérifie aussi la conservation de ce marqueur dans les copies administratives.

## Réglage de clic Google à la duplication — #853

`test:campaign-duplication` couvre la copie des valeurs activée et désactivée du réglage « Clic Google requis » et vérifie que l’accord Google lié au jeu source n’est pas transféré. `test:admin-campaigns` vérifie le réglage conservé dans une copie administrative et l’absence de transfert de l’identifiant d’accord.

## Sauvegarde transactionnelle des campagnes — #1134

`test:prize-budget` vérifie le refus de créer ou de modifier une campagne lorsque `save_campaign_setup` est introuvable, sans écriture de secours. `test:google-click` exécute la fonction de #975 sous PGlite. Un refus lors de la mise à jour des réglages annule la campagne, les actions et les lots en création comme en modification. `check:supabase` contrôle les colonnes utilisées et attend un refus de validation de la fonction sur une demande vide, avant toute écriture de cette sonde.

## Confirmation d’enregistrement — #577

`e2e/game-ready-577.spec.ts` vérifie la confirmation dans le vrai cadre marchand
à 1280×720, 1280×600, 1366×768 et 320/390 px : QR visible et export SVG identique,
pas de téléchargement implicite, statut brouillon/publié, nom du site en assistance
admin, clavier/focus, erreur/reprise et fermeture pendant la préparation.
Les sauvegardes du vrai Wizard sont interceptées avec données fictives pour roue
et ticket, création/édition et jeu publié : aperçu de la version enregistrée,
une seule popin et accès au QR de test conservé. La suite QR/CSV/affiche existante
est rejouée après extraction du panneau commun. Les vrais handlers QR marchand
et admin vérifient inline sans métrique, export explicite, autorisations et
absence de publication/écriture. Voir [la livraison #577](releases/2026-10-25-game-ready-dialog-577.md).

## QR de diffusion administrateur — #470


Recette : Pilotage → Voir les jeux → QR de diffusion, puis Modifier le jeu et Télécharger le QR de diffusion après enregistrement. Scanner le SVG d’un jeu publié doit ouvrir le bon jeu public ; celui d’un brouillon ne le publie pas. Le QR de test reste temporaire et isolé. Aucune campagne réelle n’est modifiée par les tests.

## Surface opaque du ticket à gratter — #633

`e2e/template-rendering-511.spec.ts` vérifie sur les onze templates que le canvas de jeu contient bien un revêtement opaque avec le motif effectivement peint, et pas seulement une image source chargée. `e2e/game-screen-layout.spec.ts` vérifie aussi visuellement à 963×555 que la texture WebP originale Noir & Or est visible dans l’aperçu avant hydratation, quand le canvas est encore vierge. La recette couvre la prévisualisation, le jeu public et la prévisualisation de jeu ; elle ne modifie ni le grattage ni les probabilités.

## Templates Signature flat et Glossy — #937

Le scénario signature-wheel-glossy.spec.ts vérifie le double contour et les traits
épais de Signature flat, l’absence d’effets Glossy sur ce modèle, puis le disque
clipsé, le liseré simple, les séparateurs et le halo de Signature Glossy. Les
huit segments, l’ordre des séparateurs/libellés, le centre et le halo suivent
les couleurs principales ; les deux finitions restent cohérentes entre jeu
public, prévisualisation et Wizard. Les captures visuelles couvrent les roues
publique flat et Glossy à 1280×720, le Glossy à 600 px et l’aperçu Wizard.
Des contrôles mobiles et des palettes claire, sombre et saturée vérifient le
débordement, le clavier et la réduction des animations. Pour #962, le blanc
choisi dans le sélecteur et une couleur différente de la palette de la roue
sont contrôlés dans l’aperçu, le payload de sauvegarde et le jeu public
rechargé ; la couleur automatique du libellé et son contraste sont également
vérifiés. Données synthétiques, aucune campagne écrite.

## Ruban de l’illustration cadeau — #926

`e2e/wizard-responsive.spec.ts` vérifie sur la carte de choix « Ticket à gratter » du Wizard que le ruban horizontal reste dans les contours du paquet, le ruban vertical est contenu et centré, et le nœud est centré et raccordé, à 320, 390 et 1280 px. Captures de la carte à 320 et 1280 px. Contenu et mécanique de grattage inchangés.

## Forme et occultation des tickets festifs — #724

`e2e/christmas-scratch.spec.ts` vérifie pour les trois modèles encore proposés que le masque CSS de
la surface, le film visible au premier rendu et le canvas interactif coïncident, et que leurs
zones de grattage sont plus hautes, un peu plus étroites, adoucies sur les côtés et légèrement inclinées.
Le badge logo texte est également plus grand ; Vert bouteille et Ivoire & champagne chargent chacun leur fond dédié de la bibliothèque.
Rayons rétro n'apparaît plus dans les sélecteurs ; un test de compatibilité garantit que les
campagnes historiques utilisant ce modèle continuent de s'afficher et de se gratter.
Le film ne contient aucun libellé générique ; avant interaction, le résultat reste
caché, puis apparaît après un vrai geste de grattage. Les contrôles visuels mobile
et 1280×720/600 couvrent aussi les aperçus éditeur et public.

## Catalogue Beauté — #466

Évolution #477 : `test:beauty-catalog` vérifie l’union des six bibliothèques pour
le généraliste explicite, les ajouts futurs, actifs/inactifs, homonymes et IDs
dupliqués, sans modifier les profils, autres secteurs ou replis historiques.
`general-beauty-catalog.spec.ts` couvre les deux éditeurs et les deux jeux, les
conditions/coûts/chances et le lot existant conservés, ainsi que le changement
de contexte et les captures1280×600/390px. Les API sont interceptées et aucune
écriture n’est autorisée ; la fixture reste limitée au développement.

`npm run test:beauty-catalog -w @okado/web-app` vérifie les six catégories et les 61 lignes, le mapping condition/achat, le repli général, les alias, les personnalisations, la session API et l'absence de cache. La migration et son retour arrière sont exécutés réellement dans PostgreSQL embarqué PGlite (dépendance de test uniquement) : conservation des lots et des autres secteurs, contraintes conditionnelles, RLS, réexécution et protection des modifications administratives. Aucun accès Supabase pour ces tests.

`e2e/beauty-catalog.spec.ts` utilise les vrais éditeurs et l'onboarding sur une fixture synthétique, avec interception des API et blocage des écritures : les six bibliothèques dans les deux parcours, conditions modifiables, conservation d'un lot existant, chargements concurrents et affichage à 320/390/1280 px. `/dev/beauty-catalog-proof` est inaccessible en production. L'audit préalable `scripts/audit-beauty-catalog.mjs` est en lecture seule et ne retourne que des compteurs, sans identité d'établissement ni secret.

Recette et limites : [livraison #466](releases/beauty-catalog-466.md). Une fixture ne prouve pas l'exécution de la migration en production.

## Fiche établissement administrative — #475

Compléments #473/#484 : les tests du handler/DAL vérifient les options multiples exactes, le défaut désactivé sans écriture, l’association utilisateur/compte avant lecture, deux utilisateurs partageant un compte et leurs sites distincts, une lecture groupée des préférences, et l’erreur sans faux statut désactivé. La migration de contexte synthèse est exécutée sous PGlite et vérifie le décompte via `redeemed_at`, les retraits de gains antérieurs, les bornes de période, l’isolation d’établissement, les stocks actifs/épuisés/illimités et le refus des rôles authentifiés. Le rendu teste le KPI et le bloc stocks en HTML/texte, absents des alertes immédiates. Les E2E contrôlent la sélection indépendante de plusieurs canaux, le retrait de tous les choix, le changement de site, le défaut et l’absence de débordement à 320/390/1280 px.

`npm run test:admin-profiles -w @okado/web-app` teste le handler, le repository et le DTO réels avec infrastructure simulée uniquement dans le processus de test : 401/403 avant lecture, compte absent/archivé, multi-sites associés sans site étranger ni doublon, exclusion des secrets ajoutés au profil à l’exécution, valeurs absentes et numériques nulles, URL non sûres, erreur sans fuite de données, absence de préchargement dans Pilotage et fixture interdite en production. Aucun accès à une base réelle ni écriture.

`e2e/admin-establishment-profile.spec.ts` teste le vrai composant avec réponses synthétiques à 320/390/1280 px : fiche complète, sélection de site, champs absents, liens externes sûrs, dimensions et défilement interne sans débordement, chargement/erreur/reprise, fermeture, focus confiné et restauré. Il vérifie aussi le refus HTTP réel d’un visiteur sur la nouvelle route. La fixture `/dev/admin-location-profile-proof` est limitée au développement, sans contournement d’authentification serveur. Recette propriétaire : Pilotage → Voir la fiche, consulter un compte mono-site puis multi-sites, vérifier ses coordonnées/liens et refermer ; les informations et la sélection de site active doivent rester inchangées.

## Métadonnées de partage des jeux — #486

`npm run test:social-metadata -w @okado/web-app` couvre roue et ticket à gratter, l'association établissement/promesse, le sous-titre propre au jeu en description et les replis lorsque des champs sont vides. Un smoke test HTTP sur le HTML initial vérifie `title`, Open Graph et Twitter, puisque les robots de partage doivent lire ces métadonnées sans exécuter le JavaScript.

## Compte rendu attendu

### Composition des affiches Botanique / Élégance — #625

`test:poster-composition` vérifie les largeurs, la conservation des textes et
polices, les variantes roue/ticket et logo texte/image/aucun, le centrage du QR
et son bandeau séparé, ainsi que Botanique éditorial inchangé.
`poster-composition-625.spec.ts` exerce le véritable éditeur dans MerchantShell,
ses miniatures et son PNG téléchargé identique à l’aperçu. Captures à1280×720,
1280×600 et390px ; données fictives et API interceptées. Tous les modules du QR
Botanique sont comparés à la matrice encodant l’URL publique attendue, à la
résolution A4 puis après réduction A5 ; ce n’est pas un test d’impression ni
un scan optique par smartphone. Aucun jeu réel enregistré.

### Réception des webhooks Resend — #573

`npm run test:resend-webhook -w @okado/web-app` utilise le vrai SDK avec signatures HMAC synthétiques : en-têtes Svix, compatibilité historique complète sans mélange/repli abusif, corps brut UTF-8, signature incorrecte, horodatage périmé/futur, JSON invalide, secret absent et panne de stockage. Les événements invalides ne sont jamais persistés ; les erreurs ne divulguent pas les détails internes.

Après `npm run build:web`, `npm run smoke:resend-webhook -w @okado/web-app` lance le vrai serveur compilé et une API de stockage simulée, toutes deux sur loopback, avec clés fictives. Il vérifie les refus HTTP 400 sans appel base, la réponse 200 après mise à jour du suivi et archivage via la vraie DAL, puis HTTP 503 et reprise après une panne simulée. Ces contrôles sont en CI. Aucune base, secret, livraison ou adresse réelle n'est utilisée ; ils ne remplacent pas le replay signé ciblé après déploiement autorisé.

### Fiabilité de Supervision — #491

Non-régression #492 : `e2e/support-scroll.spec.ts` utilise le vrai cadre marchand dans la fixture de développement (`?shell=1`), avec données fictives et API interceptées. À 320/390/1280 px et 1536 × 540 px, vérifier une seule zone verticale scrollable (`main`), aucun débordement du document, légendes accessibles contenues dans chaque tableau, défilement horizontal au clavier, erreur dépliée et fin de page accessible. Aucun changement de permissions ou de données ; la fixture demeure interdite en production.

`test:support-incidents` inclut les tests DAL/page, filtres, pannes partielles, refus administratifs et journalisation planifiée non nominative. La RPC réelle et son rollback sont exécutés sous PGlite : plus de 50 résultats, recherche historique et littérale, pagination sans doublon, microsecondes, établissement, dates et statuts, événements sans envoi associé, états de notification et refus anon/authenticated. `e2e/support-monitoring.spec.ts` vérifie le rendu à 320/390/1280 px, filtres GET, remise à zéro des pages, liens conservant les filtres, absence de débordement, source indisponible et historiques traités. Les données de la fixture sont fictives ; `/dev/support-monitoring` reste HTTP 404 en production. Rejouer aussi les tests de notifications et les suites d’acquittement/tableaux existantes. Aucun envoi ni modification de gain réel.

### Reprise des événements Brevo — #816

`npm run test:brevo-event-retries -w @okado/web-app` vérifie la politique de délais et la limite de tentatives, la RPC SQL sous PGlite (réclamation exclusive, reprise due, échec ancien, interruption ambiguë, RLS, absence d’adresse/clé brute dans Supervision et rollback), l’authentification/les réponses non nominatives de la route cron, ainsi que `is_backfill=false` pour un événement ordinaire et la préservation de `is_backfill=true` lors d’un rattrapage explicite ou d’une reprise du ledger. `test:support-incidents` couvre l’ajout de la nouvelle section admin à la DAL et au rendu ; `e2e/support-monitoring.spec.ts` contrôle la table Brevo et la page aux largeurs 320/390/1280 px. Aucun appel réel à Brevo ni changement dans son compte n’est effectué.

### Incidents d’e-mail traités — #487

Complément #489 : `e2e/support-tables.spec.ts` vérifie les quatre tableaux réels superposés à 320/390/1280 px, en-têtes accessibles, longues erreurs non sécables, absence de débordement de page, défilement au clavier, action d’acquittement conservée, historique et états vides. La fixture `/dev/support-tables` utilise uniquement des données synthétiques, sans accès base ni session, et reste HTTP 404 en production. Les tests serveur existants vérifient aussi le rendu de la vraie page, les filtres actifs/traités et le refus d’un marchand.

`npm run test:support-incidents -w @okado/web-app` couvre les vrais handlers, la DAL et le rendu de Supervision avec infrastructure simulée, puis la migration/RPC et son rollback sous PostgreSQL PGlite : admin uniquement, refus visiteur/marchand/origine étrangère, validation, identité non injectable, timestamp sans perte de précision, conflit sans faux succès, compteur exact au-delà de 20 lignes, filtre traités et exclusion des compteurs Pilotage/navigation. Les tests SQL contrôlent les droits anon/authenticated/service_role, la clôture idempotente, la réapparition après événement/statut nouveau, les anciens événements nuls et la conservation des données et reprises. Aucun e-mail réel ni écriture de production.

`e2e/support-email-incidents.spec.ts` teste le vrai bouton à 320/390/1280 px avec API interceptée : chargement, erreur de conflit, reprise, succès, absence de doublon et de débordement. La fixture est HTTP 404 en production et ne donne aucun accès administrateur. Les refus HTTP de la vraie route sont également exercés. Recette propriétaire : Supervision → Marquer comme traité → vérifier disparition de l’alerte et compteurs, puis filtre Traités → vérifier statut réel et date ; ne pas renvoyer l’e-mail pour ce test.

Chaque demande de merge ou de production doit indiquer, en quelques lignes :

- le résultat utilisateur livré ;
- les parcours testés ;
- les commandes exécutées et leur résultat ;
- les tests manuels à effectuer par le propriétaire ;
- les risques connus ou limites restantes.

## Performances des écrans marchands — #500

`test:page-performance`, les tests SQL complémentaires de `test:metrics` et `e2e/page-performance.spec.ts` contrôlent les charges utiles sans médias, la parité des indicateurs, les ACL privées, l'isolation multi-sites, les conditions des lots, la déduplication des alertes et les invalidations concurrentes. Les tests navigateur utilisent une fixture synthétique 404 en production et aucune base réelle. Voir [protocole avant/après et limites des mesures](releases/2026-10-14-page-performance-500.md).

## Popins de gain — #558

`e2e/gain-popins.spec.ts` couvre la roue et le ticket, en public/prévisualisation,
avec/sans conditions et collecte avant/après jeu. La première popin de gain ne
présente plus les conditions, mais la confirmation détaillée les conserve,
y compris en repli sur le résultat préparé si la réponse finale les omet. Les
tests contrôlent aussi dates/QR/téléchargement, consentement inchangé, échec et
nouvelle tentative, absence de lot et captures mobile/desktop. Serveur local en
mémoire, mutations et sorties HTTPS interceptées : aucun envoi ni écriture réelle.


## Affiliation du compte — #677

`npm run test:affiliates -w @okado/web-app` teste le vrai repository, la route
administrative et la page Mon compte avec infrastructure simulée, puis les vrais
SQL/migration/rollback sous PGlite : pagination, comptes nouvellement inscrits,
activation unique multi-sites, alias, accès et origine refusés, calcul après
interruption/reprise, absence de doublon, fenêtre initiale et droits service_role.
Les fixtures financières sont synthétiques ; aucun paiement réel n’est effectué.
`e2e/affiliate-accounts.spec.ts` exerce les vrais tableau, réglages, formulaire
Mon compte et copie du lien dans le cadre de navigation à 1280×720/600 et sur
mobile 320/390 px. API et sorties HTTPS sont interceptées. La fixture dédiée
est inaccessible hors développement (404 en production).

## Replay bêta fermée — #712

Complément #755 du 7 novembre : la présence du CSS dans un paquet ne suffit pas.
La recette reconstruit les vrais snapshots du SDK dans un lecteur rrweb indépendant
avec le vrai `MerchantShell`, à 1280×720, 1280×600 et 390×844. Elle vérifie la
géométrie de la navigation, ses icônes, les titres/KPI et le menu mobile, en plus
de l'absence des données privées fictives. Voir
[diagnostic et recette](releases/2026-11-07-replay-layout-755.md).

`test:beta-replay` couvre phase serveur, comptes futurs, mauvais projet, expiration
et API authentifiée non cachée. `e2e/beta-replay.spec.ts` vérifie le SDK et recorder
réels avec requêtes interceptées : absence/refus/accord cookies, DOM décompressé
masqué, identité, déconnexion, route publique, arrêt global et erreur serveur.
Les suites de consentement et identité existantes doivent rester vertes. Aucune
capture réelle n’est autorisée par l’exécution de ces tests synthétiques.

## Récupération du mot de passe — #798

test:password-recovery vérifie l’empreinte d’adresse non réversible, la validation
du jeton Supabase avant la mise à jour, la liaison au même utilisateur, la reprise
après un mot de passe refusé, la déconnexion et le modèle d’e-mail.
e2e/password-recovery.spec.ts teste la demande, le message générique, le rate limit,
l’accès direct, le retrait du fragment, la validation des champs et la réussite avec
les routes API interceptées. Aucun compte Supabase, e-mail ou destinataire réel
n’est utilisé. La recette fournisseur reste manuelle sur un compte et une boîte de
test autorisés.
