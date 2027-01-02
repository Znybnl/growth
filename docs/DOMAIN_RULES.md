# Règles métier — Okado

## Télémétrie opérationnelle serveur — décision du 29 octobre 2026, #710

Le propriétaire autorise les mesures techniques côté serveur nécessaires au
fonctionnement, à la stabilité et à la sécurité du SaaS indépendamment du choix
de cookies de mesure : appels de routes, durées, statuts et fréquence technique
par fonctionnalité. La finalité est l’exploitation ; elle ne permet pas un
suivi comportemental individuel, un replay ou une mesure marketing sans accord.
Les mesures nouvelles n’incluent ni utilisateur, compte, adresse IP, cookie,
corps, URL libre ou identifiant de jeu/joueur. Le contrat ou l’intérêt légitime
évoqués par le propriétaire sont à rattacher à la nécessité de chaque finalité,
pas à une exemption générale de toute collecte. Les statistiques de requêtes
ne sont jamais présentées comme des utilisateurs uniques ou des clics.

## Représentation des lots sur la roue — #628

Chaque lot éligible (libellé renseigné, probabilité positive) doit être représenté
au moins une fois, ainsi que la perte lorsqu'elle existe. La cible visuelle de
secteurs ne doit jamais masquer un lot distinct : réduire les répétitions, puis
augmenter le nombre de secteurs si nécessaire. Le résultat exact du tirage reste
présent pour l'animation. Cette présentation ne modifie ni chances réelles,
stocks, tirages ou résultats enregistrés. Décision propriétaire du 23 octobre 2026.

Tous les templates de roue affichent un nombre pair de secteurs. Si une cible ou le nombre de résultats distincts impose un nombre impair, le rendu arrondit au nombre pair supérieur et répète visuellement un résultat déjà représenté. Cette répétition ne change ni les probabilités, ni les lots éligibles, ni le résultat du tirage. La parité évite que deux secteurs de même couleur se touchent à la jonction lorsque le template alterne deux couleurs. Règle validée pour l’issue #846.

Ce document regroupe les invariants fonctionnels approuvés d'Okado. Il ne remplace pas un avis juridique. Toute évolution du consentement, des données personnelles, des avis Google ou des règles de retrait doit être validée par le propriétaire avant implémentation.

## Consultation administrative des établissements — #475

La fiche dans Pilotage est réservée à l’administration de la plateforme et consultable uniquement en lecture seule. Chaque site présenté est résolu via les associations existantes du compte, sans modifier le site actif de la session. La réponse serveur utilise une liste explicite de champs : coordonnées, identité, liens marketing et paramètres non secrets. Aucun PIN, empreinte/chiffrement de PIN, jeton, mot de passe ou identifiant privé Stripe n’est transmis. Le navigateur ne mémorise pas ces profils dans un stockage persistant et la réponse HTTP est privée et non mise en cache.

### Comptes et établissements dans Pilotage — #688

Le KPI « Comptes » compte les comptes marchands inscrits, une seule fois par
workspace possédant au moins un établissement et un propriétaire actif associé
à un utilisateur existant. Il reprend l'annuaire de comptes déjà utilisé en
administration des affiliés, indépendamment de l'activation de l'affiliation.
Plusieurs sites ou utilisateurs ne multiplient pas le compte. Un conteneur
technique sans propriétaire inscrit n'est pas un compte marchand inscrit.

Le KPI « Établissements » compte tous les établissements enregistrés, en
conservant le périmètre historique, y compris les établissements archivés.
L'accès commercial (abonnement actif ou essai valide) est porté par le compte
marchand / workspace et ne se compte qu'une fois par compte, quel que soit son
nombre d'établissements. Le nombre d'établissements dont l'onboarding est
terminé reste affiché séparément ; aucun droit ni donnée de facturation n'est
modifié par le tableau de Pilotage.
Les totaux restent globaux lorsque l'annuaire des utilisateurs est filtré.

### Titulaire de l’essai et de l’abonnement — #979

Chaque établissement est lié à un utilisateur titulaire. Cet utilisateur porte les dates d’essai et d’abonnement. Les parcours marchands et publics utilisent les échéances du titulaire de l’établissement. Une campagne publique applique ce droit même sans session utilisateur. Les échéances sont enregistrées au niveau du titulaire. Le rattachement de plusieurs établissements au même titulaire ne crée qu’un seul droit commercial.

### Abonnement Pro multidevise — #1089

Décision propriétaire du 28 décembre 2026. Pour les nouvelles souscriptions activées, l’offre mensuelle est de 20 EUR HT en France, 29 CAD HT au Canada et 20 CHF HT en Suisse. Le marchand confirme le pays de facturation avant d’ouvrir Checkout. Le pays détermine le tarif présenté et la devise, et Stripe Tax calcule les taxes selon l’adresse réelle et les immatriculations actives. Le tarif historique EUR reste actif pour les abonnements existants. Les deux tarifs sont éligibles à l’affiliation lorsque les autres conditions de commission sont remplies.

### Dernière connexion dans Pilotage — #411

Chaque ligne affiche la dernière connexion réussie de son utilisateur, fournie
par Supabase Auth, et non la date d'inscription ou la dernière visite d'une page.
La date est affichée dans le fuseau du navigateur. Une absence explicitement
confirmée donne « Jamais connecté » ; une donnée manquante, ambiguë ou inaccessible
donne « Indisponible ». Lecture administrative côté serveur uniquement, sans
modifier les sessions ni transmettre les identifiants internes Auth. Voir
[la livraison et les limites](releases/2026-10-25-admin-last-sign-in-411.md).

## Affiliation du compte marchand — #677

Décision propriétaire du 28 octobre 2026 : l'affiliation appartient au compte
marchand (workspace), indépendamment de l'établissement sélectionné. Un seul
programme et un seul parrainage par compte ; les sites d'un même compte ne
peuvent pas se parrainer entre eux. Seul l'administrateur plateforme active le
programme, désactivé par défaut, et modifie son taux ou sa durée.

La gestion des affiliés recense les comptes inscrits depuis les propriétaires
du workspace, avec leur identité/e-mail de connexion et les plus récents en
premier. Elle ne dépend ni de l'existence d'une fiche d'affiliation ni de la
consultation de sa carte. Les anciens codes des établissements sont conservés
comme alias d'un programme commun, sans supprimer ni recalculer l'historique.
La carte apparaît dans Mon compte, onglet Utilisateur, pour les propriétaires
et administrateurs d'un compte dont l'affiliation est activée.

La période d'éligibilité court pendant 12 mois calendaires par défaut à partir
du premier paiement, avec une borne de fin exclusive. Une résiliation ne rompt
pas l'attribution au parrain. Une reprise avec un nouvel abonnement pendant la
période initiale génère à nouveau des commissions sur les factures payées ; les
pauses ne prolongent pas cette période. Deux mois payés, trois mois interrompus
puis deux mois payés donnent quatre mois commissionnés. Une facture ne peut
produire qu'une commission, même si Stripe la renvoie. Les versements restent
manuels ; aucun transfert n'est déclenché par le marquage « Payée ».

## Autorité et périmètre

- Les administrateurs de la plateforme sont les personnes explicitement autorisées par l’allowlist serveur. Pierre-Henri BRUNELLE reste l'unique valideur des PR, merges et déploiements en production.
- Chaque marchand est responsable de traitement des données de ses contacts : il décide de l'usage des contacts, du respect du règlement de son jeu et de la remise des lots à ses clients.
- Okado agit comme sous-traitant technique pour les traitements réalisés au moyen de la plateforme, conformément aux instructions documentées du marchand et au contrat applicable.
- Un marchand ne consulte et ne pilote que ses établissements, ses jeux, ses résultats et ses paramètres autorisés.
- Le personnel du commerce ne possède pas de compte Okado dédié. Il peut ouvrir la page de retrait avec le QR code présenté par le joueur et confirme la remise avec le PIN marchand.
- Un joueur ne peut pas accéder à l'espace marchand depuis les parcours publics de jeu ou de retrait.
- Depuis Pilotage, l’administrateur plateforme peut consulter et modifier les jeux existants des marchands et leur affiche, indépendamment de leur créateur (issue #467). Chaque accès est vérifié côté serveur ; une sauvegarde vérifie également le rattachement jeu/établissement/compte. Cette assistance ne change ni la session, ni le propriétaire du jeu, ni la fiche établissement. La publication reste explicite et suit les validations habituelles. Les sauvegardes administratives sont journalisées ; l’audit de création existant est préservé.
- L’administrateur plateforme peut dupliquer un jeu de son établissement actif vers des établissements d’un compte marchand choisi (issue #469). La duplication crée des brouillons indépendants, avec leurs propres identifiants/QR, les stocks initiaux et aucun historique, contact ou gain copié. Le serveur vérifie la propriété de la source et tous les établissements cibles avant création. La confirmation propose explicitement d’adapter logo, liens marketing et expéditeur/adresse de réponse au destinataire ; si cette option est désactivée, les informations du modèle sont conservées et doivent être revues avant publication. Les médias importés sont copiés dans le stockage cible pour ne pas dépendre du nettoyage de la source. La fiche établissement, la session, les souscriptions et la source ne sont pas modifiées ; les créations sont journalisées.

## Cycle de vie d'un jeu

- Toute duplication de jeu conserve la configuration de chaque lot, dont ses conditions d’utilisation et son réglage « Achat requis ». Elle conserve également le réglage « Clic Google requis », mais jamais l’accord Google lié au jeu source : le nouveau jeu doit recevoir son propre accord avant activation. La copie est indépendante, reprend le stock initial et reste un brouillon ; le jeu source et ses historiques, contacts et gains ne sont pas modifiés ni copiés.

- Confirmation après sauvegarde — #577 : l’aperçu isolé est l’action principale,
  le QR de diffusion est visible et son téléchargement reste explicite.
  Un brouillon peut exporter son QR sans être publié ; son statut et l’accès
  disponible seulement après publication sont indiqués. L’ouverture ne compte
  pas comme un téléchargement. L’accès au QR de test reste dans le Wizard.
  La fréquence de cette confirmation n’est pas modifiée.
- Décision propriétaire du 24 octobre 2026 (#645) : dans le Wizard d’un jeu
  publié, une seule action « Enregistrer les modifications » remplace le couple
  Enregistrer/Publier. La sauvegarde applique les validations de publication et
  met immédiatement à jour le jeu en ligne, en conservant son statut. Cela
  s’applique aussi aux sauvegardes avant prévisualisation ou navigation, et dès
  la première publication sans rechargement. Un brouillon conserve les actions
  distinctes « Enregistrer le brouillon » et « Publier ». Aucune version de
  travail séparée du jeu publié n’est créée.

- L’administration peut télécharger le QR de diffusion d’un jeu marchand depuis Pilotage et l’éditeur dédié (issue #470), après vérification serveur de son rôle et du contexte du jeu. Le téléchargement ne publie pas un brouillon, n’ajoute pas de jeton de prévisualisation et ne modifie pas les indicateurs du marchand. Un QR de brouillon est identifié comme à diffuser après publication.

- Un jeu peut être enregistré en **brouillon**, même incomplet.
- La publication d'un jeu est bloquée tant que les données obligatoires ou les règles de dotation ne sont pas valides.
- Un brouillon reste prévisualisable, mais son QR code de diffusion ne doit pas être présenté comme un QR code public actif.
- Le mot **jeu** est utilisé dans l'interface ; **campagne** est réservé aux usages techniques ou historiques.

## Dotations et probabilités

- Compositions sectorielles — #623, décision propriétaire du 23 octobre 2026 :
  les nouveaux jeux démarrent sans lot fixe. Le marchand choisit explicitement
  une recette du catalogue actif, avec Équilibré recommandé, ou crée ses lots.
  Les recettes sont définies par secteur/sous-secteur et type de restauration,
  non par classement automatique des coûts. Profils proposés :
  Budget maîtrisé25/15 (40% gagnant), Équilibré35/25/10 (70%),
  Généreux50/30/20 (100%). Chaque profil contient une seule remise en pourcentage.
  Une suggestion manquante/inactive ne peut pas être inventée ou remplacée
  silencieusement ; seules les recettes complètes sont proposées. Les conditions
  des nouvelles suggestions standard hors Beauté sont copiées et l'achat requis
  est prérempli si leur condition l'impose. Les copies restent modifiables.
  Aucun lot/stock/coût/condition de jeu existant ni suggestion personnalisée
  n'est modifié. Catalogue et matrice : [release #623](releases/2026-10-23-sector-prize-compositions-623.md).

- Budget théorique — #609 phase 5, SFD §7 : moyenne par participation = Σ(probabilité / 100 × coût unitaire), projection pour 100 = moyenne ×100, sans coût de la part perdante ni plafonnement par stock. Estimation indicative supposant tous les gains attribués utilisés, jamais une promesse de dépense réelle. Si un lot de chance positive a un coût inconnu, ne pas afficher de total complet ; indiquer le nombre de coûts manquants et permettre leur saisie. Un zéro explicitement saisi est connu. Les anciennes valeurs numériques, y compris zéro, ne sont pas réinterprétées ; le marqueur facultatif `estimatedUnitCostKnown:false` des réglages du lot conserve les nouveaux coûts non renseignés à la sauvegarde et à la copie. Aucun calcul historique ni moteur de tirage n’est modifié.
- Les limites existantes des règles sont contrôlées explicitement avant sauvegarde : validité0–365jours, intervalle1–365jours, disponibilité0–8760heures, valeurs entières. Les dates et le sens des valeurs stockées ne sont pas recalculés par cette refonte. Le total>100% est refusé par l’API aussi en brouillon, conformément à la décision locale de l’atelier ; le brouillon incomplet à0% reste permis.

- Compositions — #609, phase 4, SFD §12 : propositions indicatives issues du catalogue actif déjà filtré pour l’activité, pas d’un catalogue parallèle. Elles ne remplacent que les lots du brouillon après choix explicite ; une composition non vide exige confirmation, annuler conserve ses données. Les nouveaux lots sont indépendants, modifiables et à stock illimité comme les suggestions, sans reprise de stock historique. Les règles globales et les anciens jeux ne changent pas ; PERDU reste une part calculée. Les validations habituelles de sauvegarde/publication continuent de s’appliquer.

- Atelier de composition — #609, décision propriétaire du 20 octobre 2026 : les probabilités sont modifiables directement dans la liste. Une somme provisoire supérieure à 100 % est autorisée dans l’éditeur local ; l’enregistrement d’un lot dans cette composition reste possible avec une alerte immédiate, unique et non bloquante. L’enregistrement du jeu, sa publication et le passage à l’étape suivante restent bloqués tant que la somme dépasse 100 %. Chaque probabilité individuelle reste comprise entre 0 et 100 %.
- La part « PERDU » est calculée par `max(0, 100 − somme des probabilités des lots gagnants)` et reste informative : aucun lot perdant, stock ou coût associé n’est créé en base. Les paramètres existants de disponibilité, validité et délai de participation sont regroupés après les lots sans changement de leurs valeurs ni des calculs métier.
- Bibliothèque du wizard — #609, phase 2 : les suggestions reprennent le catalogue existant du secteur/sous-secteur. Les ajouts rapides empêchent les doublons accidentels et créent des copies modifiables dans le brouillon. Si la chance suggérée dépasse la part disponible, le marchand choisit explicitement une valeur ou annule ; aucune probabilité des autres lots n’est modifiée automatiquement. Les dépassements provisoires suivent la règle locale de l’atelier de composition ci-dessus.
- Réutilisation — #609, phase 3 (SFD §11, lancement validé le 21 octobre) : « Mes lots » ne lit que les lots des autres jeux du même établissement, jamais ceux d'un autre site du compte. La copie possède un nouvel identifiant et conserve libellé, chance, coût, conditions et achat requis sans lien dynamique vers l'original. Le stock restant de l'ancien jeu n'est jamais lu ni repris ; le stock initial limité proposé doit être confirmé ou modifié, avec possibilité de choisir Illimité. Les doublons de configuration identique sont regroupés en conservant l'occurrence la plus récente ; des conditions, stocks, coûts, chances ou exigences d'achat différents restent distincts.
- Le catalogue de suggestions est indépendant des lots déjà enregistrés dans les jeux. Sa refonte ne modifie aucun lot, gain, stock, coût, condition ou probabilité existant (issue #466, décision propriétaire du 6 octobre 2026).
- Les six sous-secteurs Beauté sont : Beauté généraliste / multi-activité, Coiffure, Ongles, Regard — cils & sourcils, Massage & Spa, Soins visage & corps. Les anciennes catégories ambiguës ne sont conservées que si un établissement ou une suggestion les utilise ; aucune reclassification automatique. Les suggestions personnalisées restent intactes.
- Les probabilités de bibliothèque sont des valeurs individuelles proposées, pas une distribution à normaliser. Seuls les lots choisis entrent dans le calcul du jeu.
- Décision propriétaire du 25 octobre 2026 (#477) : le sous-secteur explicitement
  Beauté généraliste / multi-activité accède aux suggestions actives des six
  bibliothèques Beauté et aux suggestions générales non classées déjà accessibles.
  L’union conserve les valeurs et dédoublonne par identifiant, pas par libellé.
  Les autres profils, le repli sans sous-secteur/ancien profil et les recettes
  métier conservent leur périmètre. Aucun profil ou lot enregistré n’est modifié.
- Complément propriétaire #477 : dans cette union généraliste, Suggestions peut
  être filtré par sous-secteur, avec Tous par défaut et les suggestions non
  classées accessibles séparément. Filtre local identique dans les deux éditeurs,
  sans modifier le profil, les lots ajoutés, Mes lots ou les compositions.
  Fermeture ou changement de contexte réinitialise la sélection sur Tous.
- À l'ajout d'une suggestion Beauté, sa condition suggérée préremplit les conditions d'utilisation. « Achat requis pour le retrait » est activé lorsque cette condition impose une prestation payante ou une nouvelle pose ; une réduction à tarif normal ou un cadeau autonome ne l'active pas. Ces réglages restent modifiables, sans recalcul rétroactif sur les lots existants.

- Un lot publiable doit avoir un libellé, une quantité disponible strictement positive et des conditions de retrait cohérentes.
- SFD Lots #609, §6.3 : la publication exige au moins un lot avec une probabilité de gain strictement positive. Une composition à 0 % peut rester un brouillon incomplet ; elle ne peut pas être publiée.
- Lorsque « Jeu 100 % gagnant » est activé, la somme des probabilités des lots doit être exactement égale à 100 % au moment de la publication.
- Décision propriétaire du 23 octobre 2026 — #629 : cocher « Jeu 100 % gagnant » ne modifie pas les chances saisies. Lors du tirage réel dans ce mode, seuls les lots à probabilité strictement positive et stock disponible (ou illimité) sont éligibles. Leur probabilité effective est `probabilité configurée / somme des probabilités éligibles`, sans plancher à 1 %, sans modifier les valeurs en base. Un lot à 0 % ne gagne jamais. Si aucun lot n'est éligible, refuser la nouvelle partie sans créer de session, participation ou gain. Ce mode ne produit pas de perte. Le comportement de prévisualisation, qui peut forcer un gain, est conservé ; le tirage normal ne change pas. Les segments visuels ne participent jamais au tirage.
- La modification opérationnelle du stock concerne le **stock disponible** ; le stock initial reste la référence de création. Dans le Wizard et l’éditeur classique, une sauvegarde sans modification du stock conserve le disponible courant. Si le disponible a changé depuis la saisie, le marchand voit la nouvelle valeur avant de confirmer sa modification (issue #975).
- Un lot déjà gagné reste lié aux gains existants. Dans le wizard, « Retirer des prochains tirages » conserve le lot et son stock, puis fixe sa chance à 0 %. Pour un jeu 100 % gagnant, le marchand doit répartir les points manquants avant d’enregistrer le jeu actif (issue #978). Si un gain est déjà connu à l’ouverture du wizard, la confirmation propose le retrait des prochains tirages et masque la suppression (issue #984).
- Les anomalies de dotation doivent être affichées dans la section concernée avant la publication.

## Parcours joueur et actions marketing

### Cohérence des indicateurs — #498

Décision propriétaire du 13 octobre 2026 : traiter les recommandations de #498.
Un même indicateur utilise la même source et la même formule à périmètre égal.

- « Clics sur les actions marketing » compte les événements réels Google, sociaux et liens personnalisés, indépendamment du formulaire. Ce n'est pas une preuve d'avis publié ou de suivi. Le total et les volumes par action reposent sur ces clics ; les anciens clics sans identifiant stable restent non attribués. Une reprise technique d'un même événement n'ajoute pas de clic ; deux clics volontaires distincts sont deux événements.
- La conversion globale est le ratio des totaux de participations/scans, arrondi une fois, jamais une moyenne des taux par jeu. Pas de bornage artificiel à 100 % ; zéro si aucun scan.
- Les opt-ins sont les enregistrements ayant un consentement marketing, pas des personnes uniques. Un échec de lecture n'est pas un zéro réel.
- « Gains à suivre » / « À retirer » : lot associé, statut claimed, expiration absente ou non passée. Une disponibilité future reste à suivre ; ce compteur ne promet pas que le retrait est déjà possible. Les pertes, lignes sans lot, gains retirés/expirés sont exclus. Les incidents techniques de Supervision gardent leur propre périmètre.
- La date de retrait effective vient de redeemed_at. Pour l'historique où elle manque, seule la dernière preuve de retrait postérieure à la création du gain et à sa dernière réinitialisation est utilisable, jamais une date estimée. Les cas non datables restent dans le total mais sont signalés/exclus des répartitions par période. Une réinitialisation annule le retrait courant ; le prochain retrait possède sa nouvelle date.
- Les graphiques couvrent des jours calendaires UTC complets ; les synthèses gardent leurs périodes locales closes et leur contenu figé. Aucun e-mail historique n'est rejoué.
- Stock faible : stock fini et initial positif, restant strictement positif et au plus max(1, ceil(initial × 20 %)). Stock nul = épuisé, catégorie distincte ; illimité = aucune alerte de seuil. Les alertes opérationnelles portent sur les jeux actifs. Ces états n'interviennent jamais dans la consommation ou les participations.
- Pilotage compte les comptes marchands ayant un abonnement actif ou un essai valide, une seule fois par workspace, cohérent avec l'état présenté dans les lignes. Un essai applicatif n'exige pas Stripe. Le total des établissements reste un KPI séparé ; la colonne Commerce liste tous les établissements du compte, y compris archivés, en les signalant. Cette présentation ne modifie aucun droit ou donnée de facturation.
- Les totaux ne dépendent pas d'une page REST ni des filtres de recherche/pagination des contacts. L'interface distingue contacts collectés, participations, gains et personnes uniques.

- Décision propriétaire du 13 octobre 2026 (#496) : une **participation** est une partie effectivement commencée, distincte du scan et du contact. Elle est comptée une fois par session, que le joueur gagne ou perde, fournisse ou non ses coordonnées. Pour la roue, le tirage préparé au clic Jouer démarre immédiatement ; pour le ticket, seule la première action de grattage compte, pas sa préparation. Le formulaire et ses reprises n'ajoutent pas de partie. Les prévisualisations sont exclues.
- Les KPI Participations, courbes et sélecteurs utilisent ce même comptage. Conversion = participations / scans ; coût par participation = coût estimé des gains / participations (0 sans partie). Contacts, opt-ins, gagnants, retraits et coût par contact restent séparés. Les listes/exports de contacts n'inventent aucune coordonnée pour les parties anonymes.
- L'historique utilise les événements de jeu persistés et les contacts effectivement finalisés, rattachés à la même session lorsque ce lien existe. Une session simplement préparée ne constitue pas une preuve historique de grattage. Les parties anciennes non tracées ne sont pas reconstituées par estimation.

- Les actions marketing sont proposées avant la participation au jeu.
- Les actions sont séquencées par visite : action 1 pour la première visite, action 2 pour la deuxième, puis ainsi de suite.
- Décision propriétaire du 17 octobre 2026 (#564) : les liens réutilisables appartiennent à chaque établissement et correspondent aux champs de **Mon compte**. Configurer une destination absente depuis la bibliothèque du Wizard enregistre uniquement ce lien, puis ajoute l'action au jeu. Une modification d'action existante concerne ce jeu uniquement ; les autres jeux ne sont pas réécrits.
- Précision propriétaire #564 : Réservation est retirée des actions proposées et des valeurs initiales du Wizard administrateur, le joueur étant déjà sur place. Les liens de rendez-vous du profil et les actions des jeux existants ne sont pas supprimés. L'ajout de liens personnalisés reste possible lorsqu'une action personnalisée existe déjà, dans la limite de 12 actions ; un lien supplémentaire n'écrase pas le lien personnalisé valide de Mon compte.
- Un jeu sans action marketing est autorisé. Le Wizard et l'éditeur classique demandent une confirmation explicite avant l'enregistrement d'un jeu actif sans action ; annuler n'enregistre ni ne publie. L'enregistrement d'un brouillon sans action ne demande pas cette confirmation. Une action renseignée mais invalide reste bloquante à la publication ; aucune URL générique n'est créée pour la remplacer.
- La collecte d'e-mail avant le jeu est une option indépendante des actions marketing. Elle ne doit jamais être traitée comme une action de visite.
- Décisions propriétaire #981 et #1086. Quand la collecte avant jeu est active, la validation du formulaire enregistre les coordonnées nécessaires à la participation. Le contact reste disponible si la personne quitte la visite. L’accord de prospection reste facultatif et seule une acceptation affirmative enregistre une preuve. La partie rattache cette fiche et son choix de prospection au résultat lorsqu’elle est finalisée. La collecte seule ne compte aucune participation et n’attribue aucun gain.
- Les événements d’ouverture, de formulaire validé, de clic Google et de premier grattage peuvent être reliés par un identifiant de visite aléatoire. Un même bouton Google compte une seule fois dans les indicateurs par campagne et par visite. Les clics historiques sans identifiant de visite conservent leur comptage.
- L'objectif choisi lors de la création sert uniquement à proposer une configuration initiale des actions. Après publication, sa modification ne doit pas écraser les actions configurées.
- Décision propriétaire #553 : le Wizard masque ce choix et utilise `review_prompt` (« Obtenir des avis ») pour les nouveaux jeux. Une édition conserve l'objectif, les actions et la collecte e-mail enregistrés ; aucune conversion de campagne ni action sans URL renseignée n'est déclenchée par ce masquage.
- Décision propriétaire du 23 octobre 2026 (#638, précision #641), validation juridique confirmée par le propriétaire : le marchand peut exiger le **clic** sur l’action Google proposée avant le jeu, option désactivée par défaut. Après l’enregistrement réussi du clic, le bouton « Jouer » apparaît après un délai de 5 secondes. Un clic non enregistré ne déclenche pas ce délai et ne débloque pas le jeu. L’activation exige l’acceptation explicite d’un avertissement versionné sur les règles Google, enregistrée avec le marchand, l’utilisateur et l’horodatage serveur. La version actuelle indique seulement que la pratique peut contrevenir aux règles de Google ; elle précise que le participant n’a aucune obligation de publier un avis et qu’Okado ne peut vérifier ni la publication ni le contenu. La publication, le contenu et la note d’un avis ne sont jamais contrôlés ni exigés. Les autres actions et l’absence d’action Google n’imposent aucun clic. Chaque participation nouvelle conserve son contexte de clic et le type d’action serveur ; l’historique sans preuve reste inconnu.

## Règlement des jeux au Canada — #1096 et #1140

Un établissement est canadien si son fuseau est canadien ou si l’adresse de sa fiche Google est située au Canada. Ses jeux affichent le règlement canadien avant la participation. Dans l’éditeur, le courriel public est proposé à partir du compte utilisateur, le fuseau à partir de l’établissement et la valeur unitaire publique en CAD à partir du coût de revient connu du lot. Les valeurs déjà saisies restent prioritaires. Le règlement indique le territoire de l’établissement, les personnes admissibles, la date et l’heure de publication et la disponibilité jusqu’à désactivation. La publication fixe la date, y compris via « Mes jeux ».

La personne qui a créé l’établissement dans Okado traite les demandes de confidentialité des joueurs au nom de l’établissement, au courriel public renseigné pour le jeu. L’établissement gère ses envois promotionnels et les retraits. Okado enregistre le choix facultatif du joueur pour le compte de l’établissement.

Le règlement affiche par lot la quantité initiale, le stock disponible et la valeur marchande approximative unitaire en CAD, distincte du coût de revient. Le retrait se fait par présentation du QR code au commerçant. La période de retrait figure dans la confirmation de gain. [#1096](https://github.com/Znybnl/growth/issues/1096)

## Prévisualisation

- La prévisualisation utilise un lien ou QR code temporaire distinct du QR code de diffusion.
- Ses participations sont explicitement identifiées comme des tests ; elles ne décrémentent pas le stock et n'alimentent pas les indicateurs de production.
- Le parcours de prévisualisation doit permettre de tester l'ensemble du parcours, y compris l'e-mail de gain de test.
- Un jeton de prévisualisation expiré ou invalide doit conduire à un écran compréhensible, sans exposer de donnée interne.

## Gain et retrait

- Un gain obtenu donne accès à un code et un QR code de retrait, ainsi qu'aux conditions de disponibilité applicables.
- Les indicateurs « lots utilisés » et « taux de consommation » sont calculés à partir des gains attribués et des retraits effectifs, jamais du stock initial ou disponible. Un lot à stock illimité compte comme tout autre lot : taux de consommation = nombre de lots retirés ÷ nombre de lots gagnés × 100 ; si aucun lot n'a été gagné, le taux est de 0 %.
- La page de retrait doit afficher au personnel le lot, les conditions, la période de validité et le statut du retrait avant confirmation.
- Le retrait standard est confirmé au moyen du PIN marchand et journalisé.
- Lorsque le lot exige un achat, le personnel confirme l’avoir vérifié avant de valider le retrait, en caisse comme dans Résultats. Les deux parcours appliquent la même vérification transactionnelle et enregistrent la confirmation. Aucune exception administrative à cette obligation.
- Le **retrait exceptionnel** conserve les critères d'éligibilité approuvés : il ne concerne qu'un gain expiré ou pas encore disponible et n'autorise pas le retrait d'un lot déjà retiré ou invalide. Avant confirmation, le personnel voit le lot, ses conditions, l'obligation d'achat éventuelle, ses dates de disponibilité et de fin de validité, son statut, et la raison pour laquelle le retrait standard est impossible lorsque celle-ci peut être communiquée sans risque. L'interface explique que l'opération remet le lot malgré l'impossibilité du retrait standard et qu'elle est journalisée ; la commande de confirmation est distincte du retrait standard.
- Le retrait exceptionnel exige un motif d'au moins 8 caractères et le PIN marchand. L'obligation d'achat, lorsqu'elle s'applique, demeure requise. Les RPC transactionnelles conservent le contrôle d'état et l'idempotence pour empêcher un double retrait.
- Tout retrait exceptionnel doit être journalisé avec, au minimum, sa date, l'établissement, le jeu, le gain, le code de retrait, le motif et le statut final. Le personnel n'ayant pas de compte individuel, le journal ne permet pas toujours d'identifier la personne ayant saisi le PIN.

## Données, consentement et conservation

- Inscription marchand par e-mail — #878 : prénom et nom sont facultatifs à la création du compte et peuvent rester absents jusqu’à une saisie ultérieure dans Mon compte. Ne jamais créer de valeur fictive ni déduire l’identité du compte à partir de l’adresse e-mail. La case CGV reste distincte de tout consentement marketing. Le parcours Google conserve les noms effectivement fournis par son fournisseur ; aucun autre parcours d’authentification n’est modifié.

- Pages de jeu participant — décision propriétaire du 16 novembre 2026 (#800) :
  aucun bandeau ni commande de cookies ne doit gêner l'accès au jeu. Les cookies
  de mesure ne sont pas créés sur ces pages. Les cookies techniques de comptage
  des scans et de limitation des participations sont maintenus provisoirement
  jusqu'à leur remplacement ; les préférences de mesure du marchand sont conservées.

- Les données strictement nécessaires à l'exécution du jeu ou à l'envoi d'un gain peuvent être demandées lorsque cette exécution le justifie. L'information présentée au joueur doit expliquer cette finalité.
- Le consentement à la prospection marketing est une case distincte, décochée par défaut, spécifique et révocable. Il ne conditionne ni la participation au jeu ni la réception ou le retrait d'un gain.
- Une case obligatoire peut recueillir l'acceptation des règles du jeu et l'information relative au traitement nécessaire à la participation ; elle ne doit pas être libellée comme un consentement marketing.
- Une durée de conservation illimitée des données personnelles n'est pas autorisée. La politique opérationnelle validée prévoit au maximum trois ans en base active, puis un archivage à accès restreint jusqu'à cinq ans, avant suppression ou anonymisation. Cette politique reste soumise à validation juridique par finalité.
- À défaut de politique validée, aucune durée n'est encore figée dans le produit. Une durée paramétrable par marchand ne pourra être proposée que dans les limites de la politique centrale d'Okado, avec une valeur par défaut et un plafond conformes.

### Proposition de politique à valider avant implémentation

| Catégorie | Finalité | Proposition de conservation | Sort à l'échéance |
|---|---|---|---|
| Données personnelles de contact et de participation | Exécution du jeu, communications autorisées, preuve du gain et gestion des réclamations | 3 ans en base active, puis archivage restreint jusqu'à 5 ans maximum, à compter du dernier événement métier pertinent | Suppression ou anonymisation à 5 ans ; les oppositions nécessaires restent limitées à ce qui est strictement utile. |
| QR codes et jetons de prévisualisation | Test temporaire du parcours | Durée courte liée à l'expiration du jeton | Suppression automatique. |
| Données agrégées | Statistiques produit sans ré-identification | Sans limite si l'anonymisation est effective | Conservation des seules données anonymes. |

Les durées ci-dessus restent des propositions par finalité, non un avis juridique.
Le SQL historique `20260831_personal_data_lifecycle.sql` existe et calcule ses
seuils depuis `created_at`, pas depuis le dernier événement métier. Il ne prouve
ni l'activation de la maintenance, ni une politique adaptée à toutes les données.
Le [dossier #508](DATA_PROCESSING_REGISTER.md) distingue les finalités et les preuves manquantes.

### Mesure d'usage — #508 et évolution #862, 28 novembre 2026

Le 28 novembre, le propriétaire confirme l’accord juridique pour utiliser la
fonction cookieless de PostHog et demande une mesure qui ne dépende pas du choix
de cookies. Sur des routes autorisées de la vitrine et du SaaS, ce flux mesure
pages vues, CTA/démos et les étapes de début/fin d’inscription, y compris avant
choix, après refus et après retrait. Le flux utilise `cookieless_mode: "always"`,
`person_profiles: "never"`, aucune identification au compte et aucun stockage
cookie/local/session. Les jeux publics et leurs aperçus restent exclus. Seuls
les noms de routes, UTM courts validés et domaines référents d’une liste fermée
sont transmis ; aucun URL complet, coordonnée ou contenu libre.

Ce flux est un traitement distinct : il n’est pas arrêté par Gérer les cookies.
Le choix versionné reste obligatoire pour le flux PostHog identifié v1 et Vercel
Analytics. Accepter et refuser gardent la même visibilité ; le choix dure au
maximum 180 jours sans renouvellement à la visite. Le retrait arrête le flux v1
et efface ses identifiants stockés, mais n’arrête pas le flux cookieless et
n’efface pas les événements déjà hébergés. Les détails et limites sont décrits
dans [le plan de tracking #862](ANALYTICS_TRACKING.md#mesure-posthog-cookieless--862-28-novembre-2026).
Aucune autorisation de purge n'est déduite de cette décision.

Décision propriétaire du 18 octobre 2026 (#592) : utiliser une identité de
compte stable entre établissements et afficher l'e-mail de connexion dans le
profil PostHog des utilisateurs connectés ayant accepté la mesure. L'adresse
provient de la session/payload authentifié ; elle peut être actualisée sans
changer d'identité. Cette exception porte sur le profil du compte, pas sur les
coordonnées des joueurs ou les propriétés libres des événements. La mention
de mesure et la politique publique précisent cet usage. Aucun nom, mot de passe,
PIN, contenu de campagne ou e-mail de joueur n'est ajouté.

### Replay bêta — décision du 30 octobre 2026, #712

Le propriétaire confirme une autorisation contractuelle bêta validée avec le
juridique pour la relecture des sessions SaaS à des fins d’amélioration. Sa dernière
instruction couvre tous les comptes de la bêta, y compris ceux créés après le
30 octobre 2026. Le contrôle est la phase serveur explicite `closed_beta`, pas
une date de création ni une préférence du navigateur. Passer en phase `public`
avant l’ouverture publique arrête ce dispositif pour tous les comptes.
Cette exception ne modifie pas le consentement de la mesure d’audience ci-dessus,
ne concerne pas les joueurs et ne vaut pas preuve individuelle d’accord.
Dans les pages SaaS enregistrées, tout le contenu est visible, y compris les
libellés, descriptions, lots, valeurs de champs non sensibles, téléphones et URL.
Seuls les mots de passe et le nom, prénom et e-mail des participants sont masqués ;
les valeurs participantes doivent être balisées précisément avec
`data-replay-private`, sans masquer leur conteneur ni les informations voisines.
Les images importées et canvas hors aperçu restent exclus. Aucun écran de joueur
n'est enregistré.
[Périmètre, masquage, activation et retour arrière](releases/2026-10-30-closed-beta-replay-712.md).

## Relance d’expiration du gain — #304

Décisions propriétaire du 12 octobre 2026 : préférence commune au compte marchand et à ses établissements, désactivée par défaut, délai personnalisable (7 jours initialement). Le destinataire est le gagnant, pas le marchand. Une seule relance par gain réel encore disponible/non retiré, à validité initiale d’au moins 20 jours, le jour civil J−N calculé dans le fuseau du site, lors du passage quotidien Vercel ; aucun rattrapage d’un jour passé. Le propriétaire confirme que 9 h est approximatif : la fenêtre de cinq minutes et la planification Supabase spécifique sont abandonnées. L’activation/modification avant le passage effectif du jour est prise en compte ; aucun rappel antérieur n’est rejoué. Le changement de délai ne rejoue pas une relance déjà tentée/transmise. Paramétrage par propriétaire/administrateur du compte, contrôle serveur et isolation des comptes. Envoi Resend existant, pas de nouvelle offre Vercel. Le format reprend l’e-mail initial, sans changer celui-ci, les conditions/dates, stocks, retrait ou consentement. Désactivation revérifiée avant déclenchement ; une requête fournisseur déjà déclenchée ne peut être rappelée. [Limites temporelles, données et recette](releases/reward-expiry-reminders-304.md).

## Notifications de gains aux utilisateurs d’établissement (Issues #473, #484 et #928)

- Décision propriétaire : les tâches de notifications et leurs reprises n’exécutent pas de purge. La maintenance historique requiert une activation opérationnelle distincte et explicite ; elle reste désactivée par défaut. Configurer l’authentification du planificateur ne vaut pas autorisation de supprimer des données.

- Les notifications destinées aux utilisateurs d’établissement gardent un ton professionnel : aucun émoticône cadeau ajouté par le modèle dans l’objet, le titre, le contenu HTML ou la version texte (retour propriétaire sur la PR #474). Les libellés dynamiques et l’e-mail de gain du participant ne sont pas modifiés par cette décision.
- Préférence personnelle unique par utilisateur, désactivée par défaut, applicable à tous ses établissements autorisés. Chaque notification et synthèse reste limitée à un seul établissement et utilise le fuseau de celui-ci. L’adresse destinataire vient du compte ; les droits actifs et l’adresse courante sont revérifiés avant chaque envoi.
- Lors de la migration #928 des anciennes lignes utilisateur/établissement, les fréquences activées sont fusionnées (union) par utilisateur, puis cette préférence globale est projetée aux établissements auxquels il a accès. Ce choix validé par le propriétaire conserve les options déjà activées ; il peut donc les appliquer aux autres établissements autorisés. Aucun gain antérieur à l’activation d’une fréquence n’est réinjecté.
- Pilotage → Voir la fiche consulte cette préférence pour l’utilisateur de la ligne et la présente pour chaque établissement autorisé affiché, sans la modifier. L’association utilisateur/compte est contrôlée côté serveur avant lecture ; aucun mélange des préférences d’autres membres. Aucune ligne = désactivé ; un échec de base n’est pas une préférence désactivée.
- Seuls les gains réels persistés après activation sont notifiés (roue ou ticket, collecte avant ou après jeu). Ni perte, ni participation simulée, ni ancien gain rejoué.
- Synthèses quotidienne, hebdomadaire et mensuelle sur périodes locales closes, lors d'un passage quotidien le matin en heure de France, à horaire indicatif (choix propriétaire, sans garantie de 9 h ni changement de forfait). Le seuil SQL de 9 h locale reste une condition d'éligibilité, pas une promesse de réception ; hors du fuseau français une période peut attendre le passage suivant. Aucun e-mail vide. Listing détaillé complet par date/heure, prénom et nom, jeu et lot, fractionné en parties numérotées si nécessaire.
- Décision propriétaire du 6 octobre : prénom et nom de la participation autorisés dans l’alerte immédiate et les synthèses. Pas d’e-mail du joueur, QR, code de retrait ni accès public aux résultats. Le lien Mon compte vérifie les droits sur l’établissement et ne modifie pas les préférences. La modification des préférences n’affecte pas la collecte, le résultat, le stock, le consentement, le retrait ou l’e-mail du joueur.
- Les tentatives ambiguës ne sont pas rejouées automatiquement au-delà de la fenêtre d’idempotence du fournisseur. Une désactivation stoppe les envois non encore acceptés. Les noms sont lus lors de la préparation, uniquement dans le snapshot/payload privé, jamais dans les événements ni les logs. Ces snapshots sont expurgés après acceptation, annulation et effacement d’une participation ; aucun archivage nominatif supplémentaire.

## Séquence d’onboarding des comptes marchands dans Brevo — #816

- La création du compte marchand (e-mail ou Google) déclenche l’entrée dans la séquence d’e-mails professionnels de démarrage et de suivi de l’essai. Ces messages portent sur l’activité professionnelle et l’essai Okado ; ce déclenchement ne constitue pas un consentement marketing général.
- Au formulaire d’inscription, Okado informe du but de ces messages et fournit un moyen simple de s’y opposer. Chaque e-mail comporte aussi le mécanisme d’opposition/désinscription de Brevo. Une opposition ou un blocage enregistré dans Brevo prévaut sur les événements applicatifs.
- Les événements transmis à Brevo correspondent aux transitions persistées : essai commencé, onboarding terminé, premier jeu publié, première participation hors prévisualisation, premier retrait hors prévisualisation, état d’abonnement mis à jour et compteurs agrégés. Ces événements ne prouvent pas qu’une participation vient d’un client externe : les tests internes sur un jeu publié ne sont pas identifiables à ce jour. Ne pas envoyer un texte affirmant « un client a joué » ni déclencher les messages dépendant d’une participation client confirmée tant que ce signal n’existe pas. Les scans sont exclus des métriques tant que les tests internes ne sont pas distingués.
- Les événements ne contiennent aucune donnée de joueur, de lot, de PIN, de paiement, de texte libre ou d’identifiant de session. Les données marchandes sont limitées à l’identité professionnelle, au secteur/à la ville, au fuseau, aux dates d’essai, à l’état d’abonnement, à l’état d’onboarding, aux liens d’application et aux compteurs agrégés de participations/retraits.
- Chaque jalon utilise une clé de déduplication persistée. Les échecs d’envoi sont journalisés sans adresse e-mail ; les automations doivent désactiver la réentrée et réévaluer l’opposition ainsi que l’état du compte avant chaque envoi.
- Les événements acceptés puis refusés explicitement par Brevo avec HTTP 429 ou 5xx sont repris automatiquement, au plus cinq tentatives au total, selon une attente croissante (6 h, 12 h, 24 h puis 48 h). Le worker quotidien ne bloque aucune inscription, mutation ou participation. Les autres réponses d’erreur et les résultats réseau ambigus passent à « à vérifier » sans renvoi automatique, afin d’éviter un déclenchement en double si Brevo a accepté l’événement sans que l’application ait reçu la réponse.
- Le ledger de reprise ne conserve pas l’adresse e-mail : il référence l’utilisateur marchand, retrouve son adresse courante au moment de la reprise et supprime les lignes par cascade lors de l’effacement de l’utilisateur ou du marchand. Les journaux et Supervision affichent uniquement l’événement, l’établissement, les tentatives, les dates et un code/statut d’erreur ; ni adresse, ni propriétés d’événement, ni clé de déduplication brute.
- Supervision, réservée à l’administration, présente la file, les événements en reprise, ceux à vérifier et le dernier passage planifié. Les résultats HTTP 5xx sont réessayés malgré une possibilité résiduelle de doublon si le fournisseur a traité la demande avant de répondre en erreur ; les délais réseau sans réponse ne le sont pas.
- Les délais et branches sont gérés dans les automations Brevo. L’application actualise ses attributs de contact d’état aux transitions d’inscription, onboarding, publication, participation, retrait, extension d’essai et abonnement. Les dates fixes de l’essai servent au calcul des délais ; l’automation vérifie à l’envoi les conditions qu’elle peut lire, dont l’état courant d’abonnement et des jeux. Ne pas utiliser un booléen « essai actif » synchronisé uniquement aux transitions, car il deviendrait périmé à l’échéance. La blocklist et l’opposition Brevo restent prioritaires. L’ajout d’un email au parcours ne nécessite pas de nouvelle tâche planifiée dans l’application.
- Les attributs personnalisés d’état ne sont transmis qu’après leur création et vérification dans le compte Brevo. L’interrupteur serveur `BREVO_SEQUENCE_STATE_ATTRIBUTES_ENABLED` reste désactivé par défaut jusqu’à cette configuration et au rattrapage ponctuel des contacts existants. Les événements ordinaires portent explicitement `is_backfill=false` ; les événements historiques de rattrapage portent `is_backfill=true` et restent exclus de l’entrée dans une automation.
- Les emails qui affirment qu’un client a participé, le premier bilan qui dépend de cette participation, et la variante d’échéance avec activité restent suspendus tant qu’Okado ne sait pas distinguer un client d’un essai interne sur jeu publié. Les compteurs de participations/retraits persistés ne sont pas une preuve d’activité client.

## Règle de changement

- Décision propriétaire du 25 octobre 2026 (#609) : dans « Mes lots », la dernière utilisation correspond à la dernière réutilisation enregistrée dans un jeu. La date est produite côté serveur et sauvegardée atomiquement avec la copie ; annuler un ajout ou sauvegarder sans nouvelle réutilisation ne l'avance pas. Les preuves du jeu courant contribuent au classement, mais ses lots restent exclus des choix. Sans preuve historique, conserver la date de création connue sans inventer de date de réutilisation. Voir `docs/releases/2026-10-25-prize-last-reuse-609.md`.

Toute modification de ce document exige une Issue non triviale, une analyse d'impact et les tests adaptés. Les changements de ce document priment sur les comportements implicites du code existant.

## Contacts — continuité historique (#1091)

Le commerçant renseigne l’adresse e-mail à la création d’un contact manuel. Elle est ensuite en lecture seule, y compris si la fiche regroupe plusieurs sources ou présente une carte de fidélité. Le commerçant peut corriger le prénom et le nom de la source manuelle.

Les participations historiques encore accessibles au commerçant restent consultables sans création préalable d'un périmètre client ni nouvelle formalité. La page Résultats, ses exports et leurs droits restent indépendants. La page Contacts peut regrouper visuellement les sources autorisées d'un même établissement par adresse normalisée, après contrôle des droits propres à chaque source ; elle conserve chaque fait et sa provenance. Ce regroupement ne fusionne aucune identité, ne prouve pas qu'une adresse correspond à une personne unique et ne transfère aucun droit, consentement, opposition ou avantage de fidélité. Aucun rapprochement intercommerce ou partage multisite implicite n'est autorisé.

Les espaces périphériques sont retirés pour la comparaison ; la casse du domaine ASCII est ignorée et la partie locale est conservée selon le contrat existant de #1038. Les points et suffixes ne sont pas supprimés. Les adresses absentes, non valides ou non reconnues ne sont pas regroupées. Le dernier prénom historique non vide est retenu lorsque ni correction explicite ni identité vérifiée correctement rattachée ne prime ; les valeurs antérieures restent consultables et les dates égales sont départagées de façon déterministe. Une ligne de contact ne constitue pas une audience marketing ; un formulaire pré-jeu ne constitue pas à lui seul une participation.

## Fidélité — décisions P1-08 (#1051)

Décisions du propriétaire : un seul programme actif par établissement ; le partage entre établissements est toujours explicite. Une action éligible donne un tampon, sans intégration aux logiciels de caisse externes dans la première version. Le seuil est configurable de 3 à 20 tampons, avec 10 par défaut ; les tampons d’un cycle en cours n’expirent pas.

Le seuil et les conditions du cycle sont figés au démarrage de celui-ci. Les conditions de la récompense sont conservées lors de son attribution. Une modification ultérieure du programme ne retire ni les tampons ni les récompenses déjà acquis. Le registre de fidélité est indépendant des jeux et de leurs gains existants.

## Fidélité — activation et arrêt d'un programme, P1-13 (#1066)

L'habilitation pilote accordée par l'administration interne n'active pas le programme. Un propriétaire ou administrateur marchand autorisé déclenche l'activation après vérification des établissements sélectionnés, de leurs habilitations et des droits commerciaux. Un établissement ne peut disposer que d'un seul programme actif.

La désactivation bloque les nouvelles opérations sans supprimer les tampons, cycles ou récompenses acquis ; leurs conditions initiales restent applicables à la consultation. Une réactivation ne crée aucune récompense et ne remet pas les compteurs à zéro. La désactivation reste possible après expiration de l'abonnement lorsque l'acteur et le périmètre restent autorisés. Pour changer les établissements sélectionnés, le programme doit d'abord être désactivé.

## Contacts standard et modules complémentaires · #1182

Contacts standard fait partie de l’abonnement actuel pour les comptes Okado existants et futurs. Les droits de l’utilisateur et les périmètres autorisés déterminent l’accès. Le périmètre standard inclut la consultation des contacts et historiques admissibles, la création et la modification manuelles, la recherche, les filtres standards et les fiches accessibles.

Le CRM avancé, Fidélité et les usages marketing ont des autorisations distinctes. Un changement vers l’offre inférieure conserve l’accès à la base de contacts et aux historiques dont la consultation reste autorisée. Un ajout manuel, une participation à un jeu ou une carte ne vaut pas consentement marketing. Le périmètre et le tarif de l’offre supérieure seront définis séparément.

La lecture des participants admissibles utilise les sources courantes du site et reste accessible sans périmètre client. L’ouverture d’un scope monosite pour un premier ajout manuel peut utiliser la confirmation explicite du responsable de traitement par le propriétaire ou l’administrateur habilité. Un scope préexistant est préservé. L’usage d’un scope partagé continue d’exiger une provenance et des droits démontrés.

Le lancement conserve les sauvegardes et mécanismes de conservation existants. Une restauration exceptionnelle exige la suspension des accès concernés avant l’opération et une vérification des effacements et restrictions avant réouverture. Toute source dont la réconciliation ne peut être établie demeure fermée.

## E-mails marketing et export Contacts

Contacts présente séparément le statut actuel de l’adresse et les choix passés. La lecture sélectionne uniquement les sources autorisées de l’établissement. Une opposition applicable prime sur un accord ultérieur. Une case marketing laissée vide à un jeu ou à l’inscription Fidélité ne retire pas un accord. Un choix de jeu actuel ou historique apparaît dans la chronologie selon sa provenance. Seuls les actes vérifiés et rattachés au point d’adresse autorisé alimentent le statut « Acceptés ». Une préférence valable pour un point n’est pas copiée vers un autre point ou une autre identité lors d’un regroupement visuel.

L’export unifié reprend le périmètre, la recherche et les filtres de la sélection rendue. Il requiert le rôle propriétaire ou administrateur, le droit d’export, une lecture complète et les mêmes contrôles sur les sources que Contacts. L’export du périmètre standard existe indépendamment de Fidélité. Les dates, origines et statuts sont des informations de consultation. Aucun traitement d’envoi n’est déclenché. [Livraison et suspension](releases/contacts-e-mails-marketing-et-csv.md)
