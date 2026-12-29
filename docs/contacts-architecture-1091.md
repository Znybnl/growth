# Contacts durables — arbitrage avant modification structurelle

État : proposition à discuter, non implémentée. #1043 est fusionnée mais les issues #1098, #1099 et #1100 sont ouvertes. Aucune écriture ni migration de production n'est autorisée par ce document.

| Option | Lecture | Écriture et maintenance | Effacement, droits et limites |
| --- | --- | --- | --- |
| 1. Lecture dynamique | Regroupe les faits autorisés à chaque demande ; aucun préremplissage. Le coût augmente avec le volume et les totaux demandés. | Simple à réconcilier avec les sources ; pas de copie persistante. L'optimisation et les index peuvent réduire le coût, sans garantir l'objectif à tous les volumes. | Exige une preuve d'effacement et des droits avant regroupement. La fermeture actuelle interdit l'historique lorsque sa couverture ne peut être démontrée. |
| 2. Matérialisation par #1043 | Une lecture de fiches CRM indexées peut être rapide. | Le bridge est une opération explicite et sélective, avec qualification et contrôle des collisions ; il n'est pas aujourd'hui un pipeline automatique de toutes les participations. Chaque projection a un cycle de vie à réconcilier. | Les projections #1043 sont exclues de Contacts tant que leur visibilité n'est pas démontrée. L'effacement d'une projection n'efface pas son lead. Faire du bridge une reprise automatique changerait son contrat, ses preuves et les droits associés. |
| 3. Projection de lecture hybride | Une liste indexée peut éviter le regroupement complet à chaque consultation ; les détails peuvent rester fondés sur les sources autorisées. Les objectifs doivent être mesurés. | Index dérivé, alimenté de façon idempotente et réconciliable, avec état visible si la projection est en retard. Il faut gérer les retards, reprises, changements de site et doublons d'événements sans bloquer le jeu. | Une projection de lecture n'est ni une identité CRM concurrente, ni une preuve de consentement ou de droit Fidélité. Elle doit suivre les effacements prouvés et rester fermée pour les segments non couverts après restauration. Les droits sont réévalués au moment de la lecture. |

## Proposition de cible

Étudier l'option 3 comme **index de lecture dérivé**, distinct des identités CRM déjà existantes. Conserver les identifiants de provenance de chaque source et les faits de jeu inchangés. Un regroupement par adresse ne crée aucune identité, association Fidélité, fusion ni consentement. Les fiches CRM durables continuent d'utiliser le modèle et les opérations CRM existants ; le bridge #1043 reste une matérialisation explicite, non une condition de consultation.

La création ou mise à jour d'une participation publierait un changement minimal dans un mécanisme transactionnel à définir, puis une mise à jour idempotente de la projection. Une reprise progressive et bornée serait comparée aux sources ; aucune reprise historique réelle ne serait lancée automatiquement. La liste afficherait explicitement un état incomplet si une portion n'est pas à jour ou si sa couverture d'effacement est inconnue ; un export complet serait refusé dans ce cas. Le détail relirait les faits et droits au moment de l'accès.

Cette cible nécessite un arbitrage sur le déclenchement et la fiabilité des mises à jour, les bornes de fraîcheur et de reprise, le comportement en cas d'erreur, les droits des membres multisites, la suppression et le verrou de restauration. Un index de recherche sur des données personnelles impose aussi une durée de vie, un effacement et une protection appropriés ; il ne suffit pas d'effacer la ligne CRM. Les interfaces et preuves des issues #1098, #1099 et #1100 sont nécessaires avant toute ouverture réelle.

## Décisions à présenter avant toute modification structurelle

1. Confirmer l'option hybride comme cible et définir si la création d'une fiche CRM durable doit être distincte de la présence dans l'index de lecture.
2. Choisir le délai de mise à jour acceptable et la conduite à tenir lorsqu'une participation vient d'être enregistrée mais n'est pas encore indexée.
3. Valider le périmètre de la reprise progressive, sa supervision et son arrêt ; aucune association multisite implicite.
4. Valider, avec les chantiers d'effacement et de restauration, les preuves nécessaires avant exposition, les durées, l'effacement des projections et le retour arrière.

Les mesures de la requête actuelle sont une base de comparaison, pas une preuve que l'une de ces options atteint les objectifs. La recette synthétique ne constitue pas une autorisation d'utiliser des données réelles ou de modifier le commerce de démonstration.

## Mesure complémentaire sur PostgreSQL 17.12

Avec 100 000 faits dans le site demandé et autant dans un autre site, une table temporaire a repris les 10 003 groupes du même résultat SQL. Aucun historique réel n’a été utilisé. Le calcul complet et la création des index ont pris environ 5,4 s, pour 2,7 Mo index compris. Trois passages chauds ont donné une médiane de 2,3 ms pour 25 lignes, 1,3 ms pour une clé exacte et 15,9 ms pour 1 001 lignes. Ces temps mesurent uniquement les lectures de la projection brute. Ils excluent l’authentification, les anciens prénoms, les préférences, la preuve d’effacement, la fraîcheur, le détail et le réseau. La projection temporaire n’a pas exercé de rejeu incrémental.

La lecture dynamique du même volume a varié de plusieurs secondes selon la charge locale. Les variantes testées de filtrage précoce ou de sous-requête corrélée n’ont pas été retenues. Sur un passage comparable, la sous-requête corrélée a porté la liste de 1,6 à 8,0 s et l’export de 1,8 à 7,0 s, malgré quelques gains sur les lectures sélectives. En présence du journal, le plan actuel n’a exécuté aucun scan de la table des leads ni des événements dans ce scénario. Ajouter un filtre équivalent dans la branche des participations ne procurait donc pas de gain mesurable.

La projection hybride mérite une recette ciblée sur la fraîcheur et le coût de mise à jour par source. Une reconstruction périodique de la projection complète déplace le calcul et ne résout pas le retrait immédiat d’une source. Le candidat actuel conserve la lecture dynamique, avec les clés de participation préparées avant jointure et la fiche limitée à son groupe autorisé. Il n’expose aucun nouvel historique tant qu’une preuve d’effacement indépendante manque. Les trois options conservent le même projet PostgreSQL. Une matérialisation systématique par #1043 demanderait une décision distincte sur l’extension du contrat CRM et son cycle de vie.
