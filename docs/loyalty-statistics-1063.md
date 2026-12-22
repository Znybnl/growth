# Statistiques de fidélité — P1-12A.1 (#1063)

Fonction interne `loyalty_statistics_1063` : agrégats calculés dans PostgreSQL sur `loyalty_stamps_1051`. Aucun identifiant client n'est renvoyé. Le serveur vérifie la session liée et les deux flags `OKADO_LOYALTY_ENABLED` et `OKADO_CUSTOMER_STATISTICS_ENABLED` ; la fonction SQL vérifie de nouveau le rôle, l'établissement actif, le workspace, le scope et les droits sur tous les établissements historiquement liés au scope. Cette restriction prudente est nécessaire car l'historique complet sert à déterminer le premier tampon. Une sélection d'établissement invalide est refusée.

- **Tampons** : nombre de lignes du registre sur la période, le programme et les établissements sélectionnés. L'unicité de `action_key` dans le scope empêche les répétitions idempotentes.
- **Clients actifs** : nombre de contacts distincts parmi ces lignes, comptés une seule fois même si leurs tampons proviennent de plusieurs établissements.
- **Nouveaux clients** : contacts dont le premier tampon historique dans le scope et le programme sélectionné (ou tous les programmes si aucun filtre) a été attribué dans la période et dans un établissement sélectionné. Une égalité d'horodatage est départagée par l'identifiant du tampon. Le premier tampon est recherché avant filtrage des établissements pour éviter de qualifier un client existant de nouveau. Ce n'est pas une mesure de visites ou d'achats.

La période est `[début, fin)` en instants UTC explicites ; les conversions de dates locales sont à la charge du futur appelant. Les filtres `null` signifient tous les programmes ou tous les établissements autorisés du scope. Période maximale : 3660 jours. Aucune route ni interface n'est exposée à ce stade.

## Cycles, récompenses et récurrence — P1-12A.2

Les mesures suivantes sont calculées dans le même scope et, le cas échéant, pour le programme sélectionné. Les comptes distincts utilisent le contact du scope, jamais une somme de comptes par établissement. Les tampons sont des actions de fidélité, pas des achats ni des visites.

- **Cycles terminés** (`completedCycles`) : nombre de lignes de `loyalty_cycles_1051` dont `completed_at` est dans la période.
- **Cycles en cours** (`ongoingCycles`) : stock à l'instant de la requête SQL (`now()`), indépendamment de la période choisie : cycles commencés au plus tard à cet instant et non encore terminés à cet instant.
- **Récompenses obtenues** (`awardedRewards`) : nombre de lignes de `loyalty_rewards_1051` dont `awarded_at` est dans la période. Les conditions et seuils historiques demeurent ceux enregistrés dans le cycle et la récompense ; aucune valeur du programme actuel ne les remplace.
- **Tampons moyens par client actif** (`stampsPerActiveClient`) : tampons de la période divisés par les contacts distincts ayant reçu au moins un tampon dans cette même période et sélection. Sans client actif, le résultat est `null` (dénominateur nul).
- **Clients ayant plusieurs actions** (`multipleActionClients`) : nombre de contacts ayant au moins deux tampons pendant la période et dans les établissements sélectionnés. Une répétition idempotente ne crée pas de ligne supplémentaire.
- **Clients ayant repris un cycle** (`restartedCycleClients`) : nombre de contacts distincts ayant commencé pendant la période un cycle pour lequel existe un cycle précédent terminé au plus tard au démarrage, dans le même programme et scope. Plusieurs reprises par un même contact comptent une fois.
- **Part des clients récurrents** (`recurrentClientShare`) : clients ayant plusieurs actions divisés par les clients actifs de la même sélection et période. La valeur est une proportion entre 0 et 1 ; elle vaut `null` sans client actif.

Les cycles et récompenses n'ont pas d'établissement dans le registre. Ainsi, `completedCycles`, `ongoingCycles`, `awardedRewards` et `restartedCycleClients` valent `null` dès qu'un filtre d'établissement explicite est transmis, même si celui-ci contient tous les établissements connus. Pour ces mesures, seul le scope complet sans filtre permet un compte fiable. Les mesures fondées sur les tampons restent filtrables par établissement. Pour un scope sans activité, les comptes connus valent zéro et les ratios sans dénominateur valent `null`. Les récompenses utilisées et leurs stocks et taux restent hors périmètre en attente de P1-11.

Migration additive : vérifier les dépendances et la disponibilité du nom/version avant application manuelle ; exécuter dans une transaction. Contrôler ensuite les deux index, la fonction et ses grants ; seul `service_role` peut l'exécuter. Retour arrière : `supabase/rollback/20261224140000_loyalty_statistics_1063.sql`. Aucune opération de production n'est autorisée par ce lot.

Pour P1-12A.2, après P1-12A.1 : exécuter `scripts/precheck-loyalty-statistics-cycles-1063.sql`, vérifier manuellement l'unicité de la version parmi les branches actives, puis appliquer `supabase/migrations/20261224150000_loyalty_statistics_cycles_1063.sql` dans une transaction. Tous les booléens du postcontrôle `scripts/check-loyalty-statistics-cycles-1063.sql` doivent être vrais. Le retour arrière `supabase/rollback/20261224150000_loyalty_statistics_cycles_1063.sql` rétablit la fonction P1-12A.1 et ses droits ; le retour arrière P1-12A.1 doit être exécuté ensuite si nécessaire. Aucun historique de migration artificiel n'est créé.
