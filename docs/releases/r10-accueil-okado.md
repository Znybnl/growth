# Accueil Okado 2.0 — R10

Le HTML autonome validé est la référence visuelle. Ses blocs intégrés ne sont pas identiques aux fichiers CSS et JavaScript séparés. L’application reprend la composition avec ses composants, son cadre marchand et ses données serveur. Les exemples du scénario de revue sont limités à la route de développement existante.

- Les Jeux gardent leur historique et règles d’agrégation existants. Un taux sans gain est présenté sans pourcentage. Les fonctions de premier jeu, de diffusion, de stock, de retrait et de consultation restent disponibles.
- Contacts utilise les lecteurs autorisés de #1172. La lecture initiale fournit les indicateurs et l’actualisation conditionnelle relit le stock. Son périmètre et ses droits sont vérifiés. Le rapprochement et la preuve de couverture restent chez B et C. Les valeurs inconnues restent nulles. Aucune lecture de la liste complète.
- Fidélité lit les intentions du registre, par établissement pour les opérations et au niveau du programme ou du périmètre partagé quand la carte web n’a pas de site de création. Un lien vérifié compte une fois, quel que soit le nombre de passes et d’appareils. L’onglet « Nouvelles cartes » compte les premières relations du périmètre, pas les installations Wallet.
- Les périodes du graphique laissent les indicateurs intacts. Contacts et Fidélité utilisent les jours civils clos. Jeux conserve ses limites existantes. La légende affiche les dates réellement utilisées.

Le compteur Contacts affiche « Mise à jour en cours » lorsque le lecteur signale une mutation en attente. En l’absence de version certifiée, l’accueil effectue au plus deux lectures isolées vers 1 et 3 secondes quand l’onglet est visible. Les lectures revérifient la session active, l’établissement et les droits. Si le compteur reste en attente au second essai, il devient temporairement indisponible et les relances s’arrêtent. Le total réapparaît après certification, y compris si certains jours restent inconnus. La relance utilise la lecture du stock seul quand aucun jour certifié n’a été affiché. Sinon, le serveur compare les dates et valeurs visibles à une nouvelle lecture autorisée. Une perte de preuve retire la série Contacts de l’écran. Un refus retire aussi le compteur. Les autres séries et la période restent accessibles. Le délai cible de cinq secondes doit être qualifié sur le chemin complet, du producteur du certificat à la lecture par le navigateur.

Quand `OKADO_CONTACTS_HOME_LIVE_REFRESH_ENABLED` est actif et que le lecteur fournit une version certifiée, l’ouverture utilise la lecture initiale. Un instantané ancien au retour de navigation, une reprise de visibilité ou la confirmation locale d’une création ou modification Contacts déclenchent une vérification du stock. Le signal inter-onglets contient uniquement un message constant ; chaque lecture revérifie les droits du site et du périmètre actifs.

Hors événements, la première échéance est répartie entre une et deux minutes et les suivantes sont espacées d’au moins une minute. La vérification s’arrête hors du premier plan ou après cinq minutes sans interaction, et elle reprend au retour. Une seule lecture peut être en cours et les signaux rapprochés sont regroupés. Le compteur affiché reste en place pendant la lecture. Une révocation constatée retire le compteur et la série.

Le total global reste masqué quand les droits Fidélité ne permettent pas de le certifier. Si le serveur confirme une série et un total standard indépendants, l’accueil les identifie par « Jeux et ajouts manuels ». Le jeton présenté au lecteur appartient au périmètre chiffré qui est affiché.

Le plafond périodique représente environ 1,7, 5 et 8,3 lectures par seconde pour 100, 300 et 500 sessions actives, hors signaux de navigation et de mutation. L’essai précédent à trois secondes avait généré 33,3, 100 et 166,7 lectures par seconde, avec des expirations de connexion ou de verrou à 300 et 500 onglets sur un même site. Le flag reste désactivé par défaut en attendant une qualification représentative.

Le banc PostgreSQL 17.12 local, réparti sur trois bases de fixture indépendantes, a traité sans erreur 100, 300 puis 500 lectures pour une minute par palier. Le p95 HTTP mesuré était de 18, 20 puis 18 ms. Une rafale de 500 retours simultanés est passée avec un p95 de 935 ms. Ces mesures excluent l’authentification Vercel et la topologie multisite dans une seule base.

## Intégration du lecteur et du certificat

Le lecteur B [#1172](https://github.com/Znybnl/growth/pull/1172) est testé à `544978f`. C a confirmé `4d9b31d` pour le certificat [#1180](https://github.com/Znybnl/growth/pull/1180), dont la publication est séparée. La PR #1176 contient les trois migrations dans cet ordre :

1. `20270101090000` · agrégats Contacts du lecteur B.
2. `20270101100000` · certificat courant et journalier de C.
3. `20270101130500` · indicateurs Fidélité de l’accueil.

Les six tests SQL et serveur, les dix scénarios Chromium sur l’intégration synthétique et le rejeu séparé du worker historique ont réussi. L’essai couvre les périodes de 7, 14 et 30 jours, la séparation entre inconnus et zéros certifiés, le repli Jeux et ajouts manuels, et la fermeture du panneau après perte de droits.

Le correctif de regroupement de B (`bfc9da0`) compte une seule fois une carte autonome et le groupe Jeux/CRM autorisé qui partage son adresse canonique dans le même établissement. La série retient la première date admissible. Aucun lien n’est écrit. Avant activation de R10, livrer le correctif Contacts compagnon pour que la liste et le compteur appliquent la même règle.

## Contacts standard · #1188
En mode `rollout`, l’accueil demande un agrégat des contacts actuels de l’établissement actif, y compris à Boutique Démo. La lecture ne dépend ni de Fidélité ni d’un scope client quand seuls les jeux sont accessibles. Les droits marchands et la provenance des faits sont vérifiés dans la base. L’identité Auth explicitement reliée reste nécessaire pour inclure les ajouts manuels. Le compteur précise « Jeux » ou « Jeux et ajouts manuels », et la série date la première collecte admissible de chaque contact encore visible. Un jour sans couverture établie reste indisponible. Le zéro indique un jour couvert sans nouvelle entrée. La lecture standard utilise les revalidations normales de la page.

#1188 s’installe après l’accueil #1176. Les trois réglages R10 restent inactifs jusqu’à la qualification des indicateurs standard et du rapprochement avec #1186. Les scripts de #1176 et #1186 sont indépendants de l’extension.

## Installation inactive

Après autorisation, ouvrir le SQL Editor Supabase existant et utiliser un seul jeu de fichiers issu du même commit de #1176.

1. Exécuter [01-precontrole.sql](../../supabase/install/r10-home-1176/01-precontrole.sql). Toutes les colonnes doivent être à `true`. Le script vérifie les dépendances SQL déjà installées (Fidélité, B1/B2, journal de reprise et pilote Contacts) et l’absence d’objets R10.
2. Exécuter [02-installation.sql](../../supabase/install/r10-home-1176/02-installation.sql) en une fois. La transaction contient uniquement les trois migrations R10. Elle répète les contrôles avant et après le DDL et annule l’installation en cas d’écart. Prévoir un créneau calme pour la création des index et des déclencheurs. Un dépassement de quatre secondes lors d’une prise de verrou annule l’installation. Si le client perd la réponse, exécuter le postcontrôle avant toute nouvelle tentative.
3. Exécuter [03-postcontrole.sql](../../supabase/install/r10-home-1176/03-postcontrole.sql) avant activation. Attendre six résultats `true`. Les cinq RPC publiques sont réservées à `service_role` et à leurs propriétaires. Les lecteurs privés et les fonctions de déclencheur restent hors accès direct de `anon`, `authenticated` et `service_role`. Le certificat est protégé par des ACL et la RLS.
4. Livrer le candidat à Dublin avec les trois réglages R10 désactivés. Vérifier le domaine de production et le SHA servi. Une activation de l’accueil est une décision distincte.

L’installation peut amorcer une ligne privée sans preuve pour le site pilote déjà configuré. Elle ne modifie aucun droit marchand, ne configure aucun site et ne certifie aucune donnée. Elle ne rejoue aucune migration existante et n’écrit pas dans l’historique Supabase.

| Réglage `growth` côté serveur | Effet avec `true` | Dépendances |
| --- | --- | --- |
| `OKADO_MERCHANT_HOME_R10_ENABLED` | Affiche le nouvel Accueil aux sessions marchandes authentifiées, selon les permissions et l’établissement actif. | Les actions et les panneaux gardent leurs propres habilitations. La vue multi-établissements agrégée affiche les Jeux uniquement. |
| `OKADO_CONTACTS_HOME_R10_CHECKPOINT_ENABLED` | Autorise la certification du pilote via les réveils et la maintenance Contacts existants. | Réveil Contacts activé, historique pilote actif et établissement pilote configuré. Le mode Contacts généralisé conserve ce chemin pour Boutique Démo. Le chemin incrémental requiert le mode courant sans lecteur externe. |
| `OKADO_CONTACTS_HOME_LIVE_REFRESH_ENABLED` | Relit le stock Contacts d’un accueil ouvert si une version certifiée est disponible. | Accueil R10 actif et onglet visible et actif. Après la première échéance, au plus une lecture périodique par minute, indépendamment des contrôles liés aux événements de navigation et d’édition. Laisser désactivé pour la première livraison. |

Un commerce Okado 1.0 garde ses indicateurs et actions Jeux. La Fidélité sans programme affiche une invitation à le créer si l’utilisateur en a le droit. Sans accès Contacts le panneau est masqué. Avec accès et sans couverture attestée, les chiffres concernés sont indisponibles. L’accueil continue d’afficher les autres domaines. Un zéro exige une couverture démontrée. Une série certifiée peut rester visible alors que le total est indisponible. La généralisation Contacts [#1184](https://github.com/Znybnl/growth/pull/1184) conserve sa lecture standard par établissement. En mode `rollout`, Boutique Démo garde le chemin R10 du pilote. Hors pilote, R10 laisse les indicateurs Contacts indisponibles lorsque le panneau est autorisé. Le total de la liste standard ne constitue pas un certificat R10.

Pour suspendre l’interface, désactiver `OKADO_MERCHANT_HOME_R10_ENABLED` et redéployer le dernier commit autorisé. Désactiver aussi le checkpoint si le producteur doit être suspendu et le rafraîchissement si les lectures périodiques doivent cesser. Le réglage du checkpoint ne révoque pas une preuve existante. Le [retour SQL protégé](../../supabase/install/r10-home-1176/04-retour.sql) est réservé à une installation avant activation, avec confirmation explicite. Il vérifie l’état des objets et refuse de supprimer un certificat établi, ouvert ou déjà modifié. Le retour applicatif conserve le schéma.

Pour rejouer les séries certifiées dans Chromium, fournir le JSON produit par le mode local `closed-days` du harnais PGlite via `OKADO_R10_CERTIFIED_DAYS_FIXTURE`. Le test compare les dates et chaque cellule des périodes de 7, 14 et 30 jours à trois étapes de la couverture et conserve deux captures.
