# Autorisation des futures capacités Contacts — P1-01

## Matrice P1-05 validée — #1046

Le propriétaire a validé cette matrice pour les seules nouvelles fonctions Okado 2.0. Toute capacité ou tout rôle non explicitement autorisé est refusé ; les droits Okado 1.0 restent inchangés.

| Capacité | Owner | Admin | Manager | Caisse | Analyste |
|---|---|---|---|---|---|
| Lire les contacts autorisés | ✓ | ✓ | ✓ | — | — |
| Ajouter des contacts | ✓ | ✓ | — | — | — |
| Importer et exporter | ✓ | ✓ | — | — | — |
| Configurer la fidélité | ✓ | ✓ | — | — | — |
| Consulter une carte en caisse | ✓ | ✓ | ✓ | ✓ | — |
| Attribuer des tampons | ✓ | ✓ | ✓ | ✓ | — |
| Valider une récompense fidélité | ✓ | ✓ | ✓ | ✓ | — |
| Préparer des campagnes marketing | ✓ | ✓ | — | — | — |
| Autoriser un envoi marketing | ✓ | ✓ | — | — | — |
| Consulter les statistiques agrégées | ✓ | ✓ | ✓ | — | ✓ |

La politique existante est étendue : `contacts_manage` couvre l'ajout et l'export existants ; `contacts_import` reste distinct. Les nouvelles capacités Fidélité, Marketing et statistiques utilisent respectivement `OKADO_LOYALTY_ENABLED`, `OKADO_MARKETING_ENABLED` et `OKADO_CUSTOMER_STATISTICS_ENABLED`, strictement `true` pour être activés. Aucun flag n'est configuré ou activé ici. Les flags ne confèrent jamais un droit à eux seuls.

Ces décisions constituent un contrat serveur préparatoire, pas des modules fonctionnels ni une autorisation suffisante d'accès aux données. Le résolveur Contacts de #1045 reste réservé à Contacts et ses contrôles SQL transactionnels sont conservés. Avant utilisation réelle des autres capacités, chaque module doit brancher un lecteur serveur vérifiant Auth et les preuves à chaque requête, assurer isolation et contrôle transactionnel des données, traiter les révocations concurrentes et tester les parcours réels. La carte caisse doit rester minimale ; les statistiques ne doivent contenir que des agrégats. Les règles d'éligibilité métier, les preuves de consentement et l'autorisation d'envoi ne sont pas remplacées par cette matrice. Aucune migration, donnée historique, route ou activation n'est ajoutée.

Retour arrière : retirer ce code ; les nouveaux flags restent désactivés et aucun état de données n'est à restaurer. Les tests de politique utilisent des preuves synthétiques ; ils ne démontrent ni Auth réelle ni contrôles en base pour les futurs modules.

## Contrat initial P1-01

La phase 1 introduit un contrat de décision interne, sans stockage de scope, sans route, sans intégration aux parcours existants et sans accès à des contacts. Aucun scope n'est déduit des données historiques. La politique refuse par défaut si une preuve est absente, incohérente, suspendue, illisible ou si le flag applicable n'est pas explicitement activé.

Un futur adaptateur serveur devra vérifier l'identité Supabase Auth et lire, à chaque requête, l'adhésion active et son rôle, le workspace, l'autorisation de l'établissement et une association de scope active depuis des sources faisant autorité. Les identifiants de la requête ne sont que des sélecteurs : ils sont comparés aux preuves, jamais traités comme preuves. L'adaptateur doit distinguer absence, suspension et erreur et refuser dans tous ces cas ; il ne doit pas utiliser le repli legacy owner de #1019. Ne jamais accepter depuis le client un lecteur, un rôle, un flag ou une preuve. `customer-scope-access.ts` est réservé au serveur ; la politique pure est utilisée par le serveur pour vérifier les preuves obtenues.

Les flags indépendants `OKADO_CRM_UI_ENABLED` et `OKADO_CRM_IMPORT_ENABLED` ne sont vrais que pour la valeur exacte `true`. Ils ne constituent pas une autorisation ; aucun flag n'est configuré ou activé dans cette PR. La matrice validée ci-dessus autorise owner/admin/manager pour la lecture et owner/admin pour gestion/import, sous réserve d'une adhésion et de sites/scope vérifiés.

L'adaptateur serveur résout le contexte depuis la session et les associations en base, exige le lien Auth explicite, refuse les lectures incomplètes et exige l'accès à tous les établissements associés au scope, y compris historiquement : les fiches ne comportent pas encore de provenance par établissement. Les opérations SQL Contacts répètent les contrôles d'adhésion, rôle, site et scope dans la même instruction que la lecture ou la création ; l'adaptateur seul ne suffit pas à autoriser les données. Ne pas mettre en cache une preuve au-delà de la requête. Les tests synthétiques ne démontrent ni les droits de production ni les courses entre sessions réelles. Avant activation, vérifier ces courses, l'intégration effective et la protection #1019 ou équivalente, ainsi que les prérequis d'effacement et de restauration de P1-03.

Tests synthétiques : G07/G18 couvrent les refus de workspace/site/scope étrangers ; G08 couvre l'association de site dans un scope et le refus d'une association absente, sans encore démontrer le partage réel ; G11 simule suspension et changement de rôle entre appels ; G17 couvre les flags absents ou désactivés. G16 et les scénarios intégrés complets restent à effectuer avec les futurs adaptateurs et jeux réels de test isolés. Aucune migration, donnée CRM ou mutation Stripe n'est introduite.

Rollback : ne pas activer les flags ; retirer ou revenir sur le code applicatif. Aucune donnée ni migration à annuler. Une future activation, les tests intégrés et toute migration restent soumis à une autorisation séparée.
