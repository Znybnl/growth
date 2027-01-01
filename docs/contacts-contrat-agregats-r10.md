# Contrat de lecture Contacts pour R10

B expose le contrat de lecture serveur sur la projection Contacts. D consomme le contrat pour l’accueil. Les règles de filtrage et de regroupement sont communes à Contacts et à R10. Une lecture R10 n’amorce aucun traitement historique.

| État | Condition | Présentation R10 |
| --- | --- | --- |
| Complet | Le serveur a vérifié l’identité, l’adhésion actuelle, le rôle et l’établissement actif. Toutes les sources demandées sont autorisées et complètes. | Un total ou une série peut être publié avec son périmètre et son horodatage. |
| Partiel | Une source indépendante est accessible, mais une autre source requise est fermée, la capture est interrompue ou un retard reste indéterminé. | Masquer les totaux et les séries couvrant l’ensemble du périmètre. |
| Indisponible | Accès refusé, témoin absent ou expiré, révision divergente, opération d’effacement en cours, suspension ou restauration non réconciliée. | Masquer le résultat. Un zéro exige une couverture complète. |

Les sources possibles sont les collectes de jeux admissibles, les contacts manuels et les cartes Fidélité expressément liées et autorisées. Les archives, données hors droits et faits effacés sont omis avant le regroupement et les calculs. Une adresse collectée par un jeu compte pour Contacts même si le tirage manque ou que le joueur a abandonné. Son regroupement utilise le même périmètre et les mêmes règles que la liste. Une adresse commune ne transmet aucun droit, consentement, effacement ou accès à une carte.

Pour les jeux, réutiliser la porte de preuve par établissement de `contacts_history_pilot_1091` et les conditions du lecteur B2. Le résultat doit refléter l’état couvert de la révision du journal, la comparaison de cohérence pendant la transition vers la réconciliation incrémentale, l’initialisation terminée, la capture active et l’absence de travail pertinent non intégré. Le checkpoint d’initialisation seul ne mesure ni la fraîcheur ni la complétude. L’horodatage de fraîcheur doit décrire la dernière borne d’écritures effectivement intégrée. Une borne indisponible ou trop ancienne rend l’indicateur indisponible ou partiel.

Une série quotidienne exige une borne historique démontrée pour l’intervalle entier et les sources demandées. Chaque groupe compte sur le jour civil de sa première collecte admissible connue, dans le fuseau de l’établissement. Utiliser l’instant de collecte avéré de la source. Une date de tirage ou de création CRM ne remplace pas une date de collecte manquante. Les jours non couverts sont absents de la série. Un groupe peut changer de jour ou disparaître après la correction ou l’effacement d’une source. Réutiliser la projection recalculée et son checkpoint pour les totaux et l’ensemble des points.

En incident, suspendre les agrégats des sources concernées avant la restauration. Leur réouverture exige le rapprochement avec le témoin courant indépendant, le rejeu des effacements, une génération et un reçu renouvelés, puis la reconstruction et le rapprochement de la projection. Une preuve antérieure, un ancien déploiement ou un cache ne permet aucune publication après suspension. Protéger la réponse par `private, no-store`. Les sources indépendantes peuvent rester visibles selon leurs propres droits et leur couverture.
