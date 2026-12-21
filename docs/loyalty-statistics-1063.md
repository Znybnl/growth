# Statistiques de fidélité — P1-12A.1 (#1063)

Fonction interne `loyalty_statistics_1063` : agrégats calculés dans PostgreSQL sur `loyalty_stamps_1051`. Aucun identifiant client n'est renvoyé. Le serveur vérifie la session liée et les deux flags `OKADO_LOYALTY_ENABLED` et `OKADO_CUSTOMER_STATISTICS_ENABLED` ; la fonction SQL vérifie de nouveau le rôle, l'établissement actif, le workspace, le scope et les droits sur tous les établissements historiquement liés au scope. Cette restriction prudente est nécessaire car l'historique complet sert à déterminer le premier tampon. Une sélection d'établissement invalide est refusée.

- **Tampons** : nombre de lignes du registre sur la période, le programme et les établissements sélectionnés. L'unicité de `action_key` dans le scope empêche les répétitions idempotentes.
- **Clients actifs** : nombre de contacts distincts parmi ces lignes, comptés une seule fois même si leurs tampons proviennent de plusieurs établissements.
- **Nouveaux clients** : contacts dont le premier tampon historique dans le scope et le programme sélectionné (ou tous les programmes si aucun filtre) a été attribué dans la période et dans un établissement sélectionné. Une égalité d'horodatage est départagée par l'identifiant du tampon. Le premier tampon est recherché avant filtrage des établissements pour éviter de qualifier un client existant de nouveau. Ce n'est pas une mesure de visites ou d'achats.

La période est `[début, fin)` en instants UTC explicites ; les conversions de dates locales sont à la charge du futur appelant. Les filtres `null` signifient tous les programmes ou tous les établissements autorisés du scope. Une période sans faits retourne trois zéros. Période maximale : 3660 jours. Aucune route ni interface n'est exposée à ce stade.

Migration additive : vérifier les dépendances et la disponibilité du nom/version avant application manuelle ; exécuter dans une transaction. Contrôler ensuite les deux index, la fonction et ses grants ; seul `service_role` peut l'exécuter. Retour arrière : `supabase/rollback/20261224140000_loyalty_statistics_1063.sql`. Aucune opération de production n'est autorisée par ce lot.
