# Généralisation de Contacts · #1182

Boutique Démo reste la recette du pilote #1170. Ce lot prépare l’ouverture à tous les comptes existants et futurs. Le mode général est éteint à l’installation et la procédure Boutique Démo reste inchangée.

## Accès et données

Contacts standard dépend du site actif, de l’adhésion et du rôle. Propriétaire, administrateur et manager consultent dans les limites actuelles. La création et la modification restent réservées au propriétaire et à l’administrateur selon leur autorisation. Le personnel de caisse et les analystes ne gagnent aucun droit Contacts. La navigation et le serveur doivent relire l’affectation du site actif après un changement d’établissement ou une révocation.

Le code distingue `contacts_standard` des capacités d’import, de Fidélité et de marketing. La variable historique `OKADO_CRM_UI_ENABLED` demeure la porte de livraison de #1170. Elle ne représente pas un abonnement CRM avancé. Le retrait des modules complémentaires ne retire aucune fiche standard autorisée. L’historique des jeux se rattache à la campagne, à son établissement et à l’adhésion. Un logo, une carte ou un programme Fidélité n’entre pas dans cette décision.

Les faits CRM existants sont attachés à leur scope, qui peut avoir eu plusieurs établissements. En l’absence de provenance par site, préserver la vérification d’accès à tous les sites rattachés, y compris les rattachements historiques. Ne fusionner aucun scope et ne déplacer aucune fiche lors d’un changement d’offre. Pour un établissement sans profil client, le périmètre technique des jeux se crée depuis le couple canonique workspace/établissement. Le profil CRM destiné à l’écriture manuelle exige encore une source approuvée pour l’identité du responsable et la configuration vérifiée. Le scheduler ne fabrique pas ces valeurs. L’intégration devra réutiliser les informations validées à l’ouverture du compte et créer le profil dans une transaction idempotente. Fidélité garde son autorisation indépendante.

## Planification additive

La migration `20270102010000_contacts_rollout_scheduler_1182.sql` installe un registre privé par couple workspace/établissement, un arrêt global et une admission bornée :

- `off` interdit toute nouvelle prise et invalide les baux antérieurs.
- `batch` admet la liste d’établissements choisie dans une opération centrale. Les lots sont cumulatifs et le passage de `all` à `batch` ne rend pas les établissements simplement découverts admissibles.
- `all` découvre les anciens établissements par pages et inscrit les nouveaux établissements actifs à leur création. Une reprise parcourt à nouveau le catalogue pour récupérer une arrivée derrière son curseur. L’inscription technique est idempotente et ne crée aucun scope CRM.
- Les workers réservent au plus 20 établissements avec `SKIP LOCKED`. Un site qui a encore du travail retourne derrière les sites déjà dus. Le bail expire après 60 secondes. L’acquittement exige le même workspace, le même site, le jeton et l’époque de la commande globale. Un déplacement ou une désactivation invalide l’ancien travail sans le transporter vers le nouveau workspace.

Le registre ne contient aucun fait client. Une admission ou un marqueur d’amorçage ne prouve ni disponibilité de l’historique ni droit de lecture. Ce lot ne branche pas encore les consommateurs, le menu ni l’écriture manuelle.

## Raccordements avant ouverture

1. Installer un lecteur et un worker à périmètre explicite. La file actuelle, sa preuve de complétude et son verrouillage ne sont pas multiétablissements. Chaque lecture doit vérifier uniquement l’état de son site et refuser un bootstrap incomplet. Chaque tâche doit borner le lot et n’acquitter le bail qu’avec les effets de projection dans la même transaction. Une mutation, une restriction, un effacement et une révocation doivent fermer le bon périmètre avant exposition.
2. Préparer l’initialisation automatique des profils CRM quand les données de configuration sont déjà vérifiées, et vérifier la reprise admissible des historiques. Afficher un vrai état vide pour un site neuf couvert, et un état de reprise distinct tant que la couverture ne permet pas de publier des chiffres.
3. Brancher le réveil après collecte sur le site autorisé et réutiliser la maintenance existante pour la reprise. La cadence quotidienne seule ne garantit pas la fraîcheur sur les nouvelles collectes. Mesurer l’absorption des rafales et les reprises après interruption, avec de vrais workers et plusieurs centaines de sites aux volumes hétérogènes.
4. Mettre à jour R10 dans un lot distinct. B conserve la preuve liée au workspace, au site et à l’état de couverture. Fidélité enrichit le total uniquement si elle est applicable et autorisée. D conserve les autres panneaux quand Contacts est indisponible. Un scope client absent ne bloque pas la consultation des jeux par site ni ne certifie les agrégats R10.
5. Conserver le verrou de restauration et les procédures d’effacement. Le changement de cadence ne justifie aucune évolution de purge ou de rétention avant la livraison Okado 2.0. Les exports et les usages marketing conservent leurs propres portes.

## Contrôles de livraison

Exécuter `node --test apps/web-app/src/lib/contacts-rollout-scheduler-1182.test.mjs` sur des données fictives. La recette couvre l’admission centrale, 420 établissements, le refus intersite, l’expiration logique, la suspension, le repli en mode lot et une mutation de workspace. La variante PostgreSQL native exige une base vide jetable `okado_contacts_rollout_ci`, un serveur en boucle locale, `P103_TEST_DATA_DIRECTORY`, son port `PGPORT` et `OKADO_CONTACTS_ROLLOUT_PG_TEST=true`. Elle réserve 240 tâches avec 12 workers pendant qu’un établissement est verrouillé. La mesure porte uniquement sur l’admission et ne qualifie pas encore la durée de traitement des faits ou la fraîcheur HTTP.

### Recette de traitement multisite

La recette native de charge utilise une base vide jetable `okado_contacts_rollout_workload_ci` sur PostgreSQL local, le chemin du cluster dans `P103_TEST_DATA_DIRECTORY`, son port `PGPORT`, son nom dans `PGDATABASE` et `OKADO_CONTACTS_ROLLOUT_WORKLOAD=true`. Exécuter `node --test apps/web-app/src/lib/contacts-rollout-workload-1182.test.mjs`. Le script vérifie l’identité du cluster et de la base avant toute écriture.

Douze workers traitent 420 établissements synthétiques avec le scheduler et la fonction de regroupement utilisée par Contacts. La fixture vérifie 7 684 faits Jeux, 848 groupes, 24 contacts manuels fusionnés avec un groupe existant, un fait effacé absent et le refus d’un accès à un autre établissement du même workspace. Un nouveau site Jeux sans scope ni Fidélité entre automatiquement dans le registre. La recette suit sa liste vide, sa première collecte et son effacement. Une seconde vague mêle 419 petits établissements à un lot de 1 000 faits du grand établissement. Sur deux essais locaux, le p95 d’un petit établissement est compris entre 39 et 74 ms pendant l’initialisation et entre 25 et 58 ms pendant cette vague. Ces mesures décrivent la charge de la fixture à 6 000 faits pour le grand établissement. La fixture alimente directement les tables de projection par site. Elle ne qualifie ni le worker multisite applicatif, ni le chemin HTTP, ni la capacité à 300 000 faits.

Après recette Boutique Démo et autorisation distincte, installer les migrations générales à l’arrêt. Tester des lots hétérogènes en vérifiant les refus, le suivi des lots, les parcours 1.0, les nouveaux sites et les scopes partagés. Passer en mode général seulement après validation des performances et de la procédure de suspension. Le retour opérationnel consiste à fermer globalement l’accès et remettre la planification à `off`. Le rollback SQL du registre exige la suspension et l’expiration des baux. Aucune reprise historique ne doit être déclenchée par l’installation seule.
