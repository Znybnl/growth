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

Le raccordement B à `8b1ace0` utilise le crochet privé `crm_source_recovery.contacts_home_evidence_r10(workspace,location,scope,loyalty_scope,generation,revision,receipt)`. Fournir `game`, `manual`, `loyalty` par source applicable et `verified_at` comme instant de la borne réellement évaluée. La source Fidélité peut être `absent` si elle est hors périmètre. Ne pas renouveler artificiellement `verified_at` à chaque lecture. Pour les jours certifiés, fournir `first_seen_from` et `first_seen_until` avec `first_seen_until <= verified_at`. Une journée civile n’est chiffrable que si elle est entièrement incluse et qu’aucun fait antérieur manquant ne peut changer l’appartenance au jour. La couverture globale peut rester partielle même quand certains jours sont certifiés. Une journée inconnue a `count: null`, une totalité inconnue a `total: null`. Les autres panneaux de l’accueil rendent indépendamment. Le crochet reste fermé tant que la borne opérationnelle n’est pas démontrée. Le seuil de cinq secondes se vérifie dans un essai d’écriture jusqu’à visibilité réelle, avec attente du réveil et requête HTTP.

En incident, suspendre les agrégats des sources concernées avant la restauration. Leur réouverture exige le rapprochement avec le témoin courant indépendant, le rejeu des effacements, une génération et un reçu renouvelés, puis la reconstruction et le rapprochement de la projection. Une preuve antérieure, un ancien déploiement ou un cache ne permet aucune publication après suspension. Protéger la réponse par `private, no-store`. Les sources indépendantes peuvent rester visibles selon leurs propres droits et leur couverture.

## Candidat de lecture sur les sources courantes

Le pilote C peut lire la projection B2 sans armer le journal global. L’autorisation repose sur la configuration SQL du site, le rattachement monosite et l’adhésion relue en SQL. Cette autorisation n’apporte pas un nouveau reçu de restauration. Le crochet de #1172 reste fermé en son absence.

Pour raccorder la lecture courante, B peut utiliser le même instantané de la projection et la même décision de couverture que la liste. Une lecture réussie pour le site ne certifie pas les jours pendant lesquels les premières collectes sont inconnues. Quel que soit le mode, la couverture et `verified_at` doivent correspondre à l’état effectivement vérifié, et les totaux généraux restent indépendants de la période du graphique.

### Sortie de la vérification C

La RPC serveur `contacts_history_pilot_1091('loyalty_projection', scope, args, proof)` renvoie `projectionEvidence` uniquement après un résultat autorisé et prêt. Les champs `workspaceId`, `locationId`, `scopeId`, `game`, `manual`, `loyalty` et `verifiedAt` décrivent le périmètre et l’instantané réellement contrôlés. Les bornes `firstSeenFrom` et `firstSeenUntil` sont nulles tant qu’une fenêtre de premières collectes ne peut pas être certifiée. La projection conserve l’instant de collecte observé lors d’une finalisation. La date de participation reste celle du jeu.

Dans un essai d’intégration de #1172, appeler au même instantané le lecteur de preuve C, confronter les trois identifiants, puis adapter les champs vers `contacts_home_evidence_r10`. Le crochet B actuel exige aussi un reçu du journal en mode armé. Pour le mode sources courantes, B doit utiliser un appel serveur commun au même instantané et conserver les verrouillages du pilote. Un reçu historique ou une date renouvelée par le client ne peut pas ouvrir l’agrégat. Les points restent inconnus en l’absence de bornes. Le raccordement côté lecteur B reste nécessaire avant publication et ne conditionne pas les autres panneaux D.

## Certificat borné pour le pilote courant

La migration séparée `20270101100000_contacts_home_checkpoint_r10.sql` ne fait pas partie des quatre scripts de #1170. Le producteur `public.refresh_contacts_home_checkpoint_r10(p_user,p_workspace,p_location,p_scope)` est réservé au serveur. Il s’appuie sur la validation exacte de la projection C et n’exécute aucun agrégat quotidien. Le producteur est destiné à un traitement hors requête d’accueil. Il ne faut pas l’appeler à chaque affichage pour compenser une preuve absente.

Le lecteur privé `crm_source_recovery.contacts_home_current_evidence_r10(p_workspace,p_location,p_scope,p_loyalty_scope)` renvoie zéro ou une ligne. B doit l’appeler dans le CTE `evidence` de sa RPC, sous les verrous de droits, de scope et de mode de lecture. En mode courant, le journal doit rester désarmé et suspendu et la capture doit viser le même périmètre. Une preuve externe fournie mais refusée ne constitue pas un motif de repli sur le mode courant. Transmettre `p_loyalty_scope` uniquement après le contrôle Fidélité live de B, dans le même instantané. Une demande Fidélité refusée masque le total multisource.

Le certificat conserve l’instant de vérification. La file, une mutation de la projection, une nouvelle configuration ou une restauration suspendent la couverture. Le lecteur ne calcule aucun total et ne rapproche aucune ligne source. Il lit les bornes quotidiennes certifiées si elles existent. B compte les groupes déjà dédupliqués de la projection, dont les collectes sans participation, puis les cartes seules selon ses règles existantes. Un total nul n’est publiable qu’après validation de toutes les sources demandées.

L’utilisation opérationnelle exige le raccordement du producteur à la maintenance autorisée, la validation du lecteur B au même instantané et le maintien de la procédure de suspension avant restauration. La migration seule ne démarre aucun traitement.

### Renouvellement sur la maintenance existante

L’API de maintenance déjà protégée peut renouveler le certificat après un traitement réussi du pilote si `OKADO_CONTACTS_HOME_R10_CHECKPOINT_ENABLED=true`. Ce réglage reste absent lors de la livraison inactive. `refresh_contacts_home_for_pilot_r10` retrouve en SQL le site du pilote, son scope actif et une adhésion existante. Il réutilise le producteur et refuse la file en attente. Aucun identifiant d’utilisateur n’est renvoyé. L’accueil ne déclenche aucun renouvellement.

### Renouvellement incrémental du stock

Après une collecte de jeu ou une écriture manuelle réussie, le réveil peut appeler `advance_contacts_home_for_pilot_r10`. Le serveur limite ce chemin au pilote autorisé, lorsque le certificat R10 et le réveil sont activés et qu’aucun lecteur de reprise externe n’est configuré. Le SQL réutilise les workers de projection existants, par lot de 20 entrées par source. Une révision issue d’une vérification exhaustive sert d’ancrage. Le traitement du delta et le renouvellement se font dans la même transaction, une fois les deux files vidées. Les requêtes d’accueil ne déclenchent aucun rapprochement, et le réveil borné ne fait aucun rapprochement exhaustif sur ce chemin.

Lorsqu’un lot laisse des entrées en file, `stock_pending=true` signale une transition dont le total est masqué. Une révocation d’accès, une modification du périmètre, une restriction ou une transition de restauration peut fermer la preuve. Aucune valeur antérieure n’est servie pendant la transition. Le traitement quotidien reste le chemin de récupération, de vérification exhaustive et de réouverture après un changement qui invalide l’ancrage. Le renouvellement incrémental exige une recette HTTP et navigateur pour qualifier l’objectif inférieur à cinq secondes.

### Fenêtre quotidienne Jeux et CRM manuel

La première validation exhaustive définit le début d’observation d’un scope actif à rattachement monosite sans échéance. Elle ne certifie aucune journée rétrospective. La maintenance suivante compare aussi les clés de groupes, leur nombre de faits et leur vraie date initiale. En cas de concordance, la borne de fin devient l’instant vérifié. Le lecteur B inclut seulement les journées civiles terminées entièrement contenues entre les deux bornes. Cela permet d’afficher un zéro couvert dans les périodes de 7, 14 ou 30 jours. Les jours antérieurs à l’ancrage, les journées partielles et les sources inconnues gardent une valeur nulle.

Le chemin incrémental préserve une fenêtre déjà certifiée sans prolonger sa borne. Un effacement, une restriction, un changement de scope, une restauration ou une écriture hors de la projection contrôlée invalide l’ancrage. La fenêtre repart d’une validation exhaustive. Le SQL ne produit aucune borne journalière pour une demande incluant Fidélité tant que ses premières apparitions ne sont pas prouvées. Cette version ne reconstitue pas les jours antérieurs à l’ancrage.
