# Statistiques de fidélité — P1-12A.1 (#1063)

Fonction interne `loyalty_statistics_1063` : agrégats calculés dans PostgreSQL sur `loyalty_stamps_1051`. Aucun identifiant client n'est renvoyé. Le serveur vérifie la session liée et les deux flags `OKADO_LOYALTY_ENABLED` et `OKADO_CUSTOMER_STATISTICS_ENABLED` ; la fonction SQL vérifie de nouveau le rôle, l'établissement actif, le workspace, le scope et les droits sur tous les établissements historiquement liés au scope. Cette restriction prudente est nécessaire car l'historique complet sert à déterminer le premier tampon. Une sélection d'établissement invalide est refusée.

- **Tampons** : nombre de lignes du registre sur la période, le programme et les établissements sélectionnés. L'unicité de `action_key` dans le scope empêche les répétitions idempotentes.
- **Clients actifs** : nombre de contacts distincts parmi ces lignes, comptés une seule fois même si leurs tampons proviennent de plusieurs établissements.
- **Nouveaux clients** : contacts dont le premier tampon historique dans le scope et le programme sélectionné (ou tous les programmes si aucun filtre) a été attribué dans la période et dans un établissement sélectionné. Une égalité d'horodatage est départagée par l'identifiant du tampon. Le premier tampon est recherché avant filtrage des établissements pour éviter de qualifier un client existant de nouveau. Ce n'est pas une mesure de visites ou d'achats.

La fonction de synthèse utilise une période `[début, fin)` en instants UTC explicites. Les filtres `null` signifient tous les programmes ou tous les établissements autorisés du scope. Période maximale de la fonction de synthèse : 3660 jours.

## Cycles, récompenses et récurrence — P1-12A.2

Les mesures suivantes sont calculées dans le même scope et, le cas échéant, pour le programme sélectionné. Les comptes distincts utilisent le contact du scope, jamais une somme de comptes par établissement. Les tampons sont des actions de fidélité, pas des achats ni des visites.

- **Cycles terminés** (`completedCycles`) : nombre de lignes de `loyalty_cycles_1051` dont `completed_at` est dans la période.
- **Cycles en cours** (`ongoingCycles`) : stock à l'instant de la requête SQL (`now()`), indépendamment de la période choisie : cycles commencés au plus tard à cet instant et non encore terminés à cet instant.
- **Récompenses obtenues** (`awardedRewards`) : nombre de lignes de `loyalty_rewards_1051` dont `awarded_at` est dans la période. Les conditions et seuils historiques demeurent ceux enregistrés dans le cycle et la récompense ; aucune valeur du programme actuel ne les remplace.
- **Tampons moyens par client actif** (`stampsPerActiveClient`) : tampons de la période divisés par les contacts distincts ayant reçu au moins un tampon dans cette même période et sélection. Sans client actif, le résultat est `null` (dénominateur nul).
- **Clients ayant plusieurs actions** (`multipleActionClients`) : nombre de contacts ayant au moins deux tampons pendant la période et dans les établissements sélectionnés. Une répétition idempotente ne crée pas de ligne supplémentaire.
- **Clients ayant repris un cycle** (`restartedCycleClients`) : nombre de contacts distincts ayant commencé pendant la période un cycle pour lequel existe un cycle précédent terminé au plus tard au démarrage, dans le même programme et scope. Plusieurs reprises par un même contact comptent une fois.
- **Part des clients récurrents** (`recurrentClientShare`) : clients ayant plusieurs actions divisés par les clients actifs de la même sélection et période. La valeur est une proportion entre 0 et 1 ; elle vaut `null` sans client actif.

Les cycles et récompenses obtenues n'ont pas d'établissement dans le registre. Ainsi, `completedCycles`, `ongoingCycles`, `awardedRewards` et `restartedCycleClients` valent `null` dès qu'un filtre d'établissement explicite est transmis, même si celui-ci contient tous les établissements connus. Pour ces mesures, seul le scope complet sans filtre permet un compte fiable. Les mesures fondées sur les tampons restent filtrables par établissement. Pour un scope sans activité, les comptes connus valent zéro et les ratios sans dénominateur valent `null`.

Migration additive : vérifier les dépendances et la disponibilité du nom/version avant application manuelle ; exécuter dans une transaction. Contrôler ensuite les deux index, la fonction et ses grants ; seul `service_role` peut l'exécuter. Retour arrière : `supabase/rollback/20261224140000_loyalty_statistics_1063.sql`. Aucune opération de production n'est autorisée par ce lot.

Pour P1-12A.2, après P1-12A.1 : exécuter `scripts/precheck-loyalty-statistics-cycles-1063.sql`, vérifier manuellement l'unicité de la version parmi les branches actives, puis appliquer `supabase/migrations/20261224150000_loyalty_statistics_cycles_1063.sql` dans une transaction. Tous les booléens du postcontrôle `scripts/check-loyalty-statistics-cycles-1063.sql` doivent être vrais. Le retour arrière `supabase/rollback/20261224150000_loyalty_statistics_cycles_1063.sql` rétablit la fonction P1-12A.1 et ses droits ; le retour arrière P1-12A.1 doit être exécuté ensuite si nécessaire. Aucun historique de migration artificiel n'est créé.

## Tableau de bord — P1-12B

La route `/loyalty/statistics` et l'API interne `/api/loyalty/statistics` exigent les deux flags et la capacité statistique ; elles refusent l'accès par défaut. La fonction SQL du tableau appelle la synthèse existante et son contrôle des droits, puis agrège les tampons et récompenses pour les séries et les établissements. Elle ne renvoie aucune ligne individuelle ni aucun identifiant de contact. Les sites historiques du scope sont affichés si tous sont autorisés ; les utilisateurs n'ayant qu'un accès partiel au scope sont refusés.

Les périodes prédéfinies et personnalisées sont calculées en jours calendaires dans le fuseau de l'établissement actif, avec des bornes inclusives dans l'interface et une borne de fin exclusive en base ; les changements d'heure sont pris en compte. Les périodes personnalisées sont limitées à 366 jours. Les points sont quotidiens jusqu'à 32 jours, puis regroupés par tranches de 7 ou 30 jours. Les clients sont dédupliqués par point et par établissement ; ils ne doivent pas être additionnés pour obtenir le total du scope. Les récompenses par point sont indisponibles lorsqu'un établissement est filtré.

La migration additive `20261224160000_loyalty_dashboard_1063.sql` suit les migrations P1-12A. Les contrôles `scripts/precheck-loyalty-dashboard-1063.sql` et `scripts/check-loyalty-dashboard-1063.sql` doivent être vrais, après vérification manuelle d'unicité de la version. Le retour arrière `supabase/rollback/20261224160000_loyalty_dashboard_1063.sql` retire uniquement la fonction du tableau ; l'exécuter avant les retours arrière P1-12A. Aucune opération de production n'est autorisée par ce lot.

Recette visuelle locale : `e2e/loyalty-statistics-1063.spec.ts` utilise exclusivement des réponses synthétiques dans le vrai cadre marchand. Les captures conservées dans `docs/design/loyalty-statistics-1063/` ont été inspectées à 1280 × 720, 1280 × 600, 768 × 900 et 390 × 844 : filtres, période personnalisée, graphique, état vide, erreur et indicateurs indisponibles. Les tests vérifient l'absence de débordement horizontal et l'accès aux actions ; les captures ne sont pas des références approuvées automatiquement.

## Utilisations — P1-12C

Source : `loyalty_reward_redemptions_1062` de P1-11, jointe à `loyalty_rewards_1051` par récompense, workspace et scope. Une clé primaire sur `reward_id` interdit plusieurs validations pour une récompense ; l'établissement est celui enregistré lors de la validation, sans attribution fictive à l'établissement d'obtention.

- **Récompenses utilisées** (`usedRewards`) : nombre de validations dont `used_at` est dans `[début, fin)`, y compris les récompenses obtenues avant la période. Le filtre d'établissement porte sur l'établissement réel de validation. La courbe et la répartition par établissement comptent les mêmes faits.
- **Récompenses disponibles** (`availableRewards`) : stock, à l'instant de la requête, des récompenses obtenues au plus tard à cet instant et sans validation au plus tard à cet instant. Ce stock ne varie pas avec la période de flux sélectionnée.
- **Taux d'utilisation** (`rewardUsageRate`) : parmi toutes les récompenses obtenues au plus tard à l'instant du relevé dans le scope et le programme choisi, proportion déjà utilisées à cet instant. Le numérateur et le dénominateur appartiennent à cette même population ; il ne s'agit pas du rapport entre deux flux de la période. Sans récompense dans cette population, le taux est `null`.

Les stocks et le taux sont `null` avec un filtre d'établissement car la provenance des récompenses obtenues n'est pas enregistrée. Les utilisations restent filtrables grâce à l'établissement de validation. Une période sans utilisation retourne zéro. La série d'utilisations respecte le fuseau et les tranches du tableau. Les fonctions refusent les droits partiels sur le scope, comme en P1-12A.

La procédure unique d'application et de retour arrière est dans `docs/livraison-p1-12-1063.md`. Les essais locaux utilisent la migration P1-11 présente dans `main` après son intégration au commit `c78b39a`.

Les captures `recompenses-1280x720.png`, `recompenses-1280x600.png`, `recompenses-768x900.png` et `recompenses-390x844.png` dans `docs/design/loyalty-statistics-1063/` montrent les nouveaux indicateurs avec des données synthétiques ; elles ont été inspectées avant intégration définitive.
