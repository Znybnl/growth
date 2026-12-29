# P1-13 — Dossier de recette et procédure de livraison

Ce document prépare la PR #1067 liée à #1066. Il ne donne aucun accord de migration, de restauration, d'habilitation ou d'activation réelle. Les tests utilisent uniquement des données synthétiques ; l'envoi d'e-mail est simulé. La recette terrain reste à réaliser dans un environnement adapté.

## Migration : ordre unique à préparer, exécution séparément autorisée

1. Confirmer la cible, la sauvegarde et le plan de retour arrière. Les migrations sont exécutées manuellement dans le SQL Editor. La collision historique `20261211120000` est suivie dans [#1075](https://github.com/Znybnl/growth/issues/1075) : les neuf migrations P1-13 ne dépendent pas de ce numéro, mais l'activation dépend notamment des objets de facturation marchande. Vérifier leurs objets, contraintes et privilèges sur la cible ; ne pas renommer ni rejouer les migrations historiques ni créer d'historique artificiel. Arrêter si les prérequis réels sont absents ou incertains.
2. Garder `OKADO_LOYALTY_ENABLED` et `OKADO_LOYALTY_CHECKOUT_ENABLED` désactivés dans l'environnement visé, vérifier le refus effectif sur la version servie et attendre la fin des requêtes. Le réglage Vercel et sa propagation exigent une intervention autorisée : voir [procédure de restauration](loyalty-lifecycle-1066.md).
3. En ordre chronologique, préparer les neuf migrations `20261225120000_loyalty_pilot_authorizations_1066.sql`, `20261225121000_loyalty_pilot_guard_1066.sql`, `20261225122000_loyalty_pilot_merchant_1066.sql`, `20261225123000_loyalty_pilot_presentation_1066.sql`, `20261225124000_loyalty_pilot_identity_1066.sql`, `20261225125000_loyalty_pilot_card_1066.sql`, `20261225130000_loyalty_pilot_admin_1066.sql`, `20261225140000_loyalty_program_transition_1066.sql` et `20261225150000_loyalty_identity_restriction_1066.sql`. Les migrations P1-07 à P1-12 sont des prérequis, à confirmer par l'historique réel.
4. Exécuter les contrôles en lecture seule et les migrations dans l'ordre ci-dessous, uniquement après autorisation. Chaque contrôle doit retourner `true` pour chaque colonne ; une erreur, une valeur `false` ou `null` impose l'arrêt. Conserver les preuves sans données personnelles. Le premier précontrôle de facturation est `scripts/precheck-loyalty-prerequisites-1066.sql`.
5. Déployer l'application correspondante uniquement après accord et succès des contrôles SQL, flags toujours arrêtés. Vérifier les droits, l'absence d'habilitation initiale inattendue et le refus des routes. La migration de restriction doit précéder le code applicatif qui appelle sa RPC, sinon les sessions sont refusées par défaut.
6. La réouverture, l'habilitation de commerces et l'activation des programmes exigent chacune une autorisation explicite. Aucun état de recette synthétique ne constitue un GO terrain.

| Version | Précontrôle immédiatement avant | Postcontrôle immédiatement après |
|---|---|---|
| 20261225120000 | `precheck-loyalty-pilot-1066.sql` | `check-loyalty-pilot-1066.sql` |
| 20261225121000 | `precheck-loyalty-pilot-guard-1066.sql` | `check-loyalty-pilot-guard-1066.sql` |
| 20261225122000 | `precheck-loyalty-pilot-merchant-1066.sql` | `check-loyalty-pilot-merchant-1066.sql` |
| 20261225123000 | `precheck-loyalty-pilot-presentation-1066.sql` | `check-loyalty-pilot-presentation-1066.sql` |
| 20261225124000 | `precheck-loyalty-pilot-identity-1066.sql` | `check-loyalty-pilot-identity-1066.sql` |
| 20261225125000 | `precheck-loyalty-pilot-card-1066.sql` | `check-loyalty-pilot-card-1066.sql` |
| 20261225130000 | `precheck-loyalty-pilot-admin-1066.sql` | `check-loyalty-pilot-admin-1066.sql` |
| 20261225140000 | `precheck-loyalty-program-transition-1066.sql` | `check-loyalty-program-transition-1066.sql` |
| 20261225150000 | `precheck-loyalty-restriction-1066.sql` | `check-loyalty-restriction-1066.sql` |

Tous ces contrôles SQL sont dans `scripts/`. Le contrôle du registre vide doit précéder toute habilitation ; aucun contrôle n'active de flag ni de programme.

En cas d'échec, arrêter les flags et les requêtes, ne pas effacer de données et examiner les scripts `scripts/rollback-loyalty-*-1066.sql` en ordre inverse, avec leurs gardes et dépendances. Les marqueurs de restriction, habilitations et programmes actifs peuvent interdire le rollback ; ne pas les supprimer pour forcer le retour arrière. Les scripts ne prouvent pas à eux seuls l'état Vercel. Un retour arrière réel nécessite son propre plan et son autorisation.

## Preuves et limites

Les scripts PostgreSQL locaux `loyalty-pilot-foundation-1066`, `loyalty-pilot-guard-1066`, `loyalty-pilot-merchant-1066`, `loyalty-pilot-public-1066`, `loyalty-pilot-admin-1066`, `loyalty-program-transition-1066` et `loyalty-lifecycle-synthetic-1066` couvrent des permissions, habilitations, transactions concurrentes et droits acquis. Le scénario de transition enchaîne activation, code, session, carte, QR, tampons, récompense, désactivation/réactivation, utilisation et statistiques dans une base locale. La simulation ne remplace ni un essai du fournisseur d'e-mail ni une recette terrain.

Les captures locales de l'administration et de l'activation ont été inspectées dans les sous-lots précédents. L'identification et la carte clientes ont été inspectées à 1280 px et 390 px : formulaire, code, carte, récompense et action de déconnexion sont lisibles ; le test vérifie l'absence de débordement mobile. La fixture de test intercepte uniquement la requête serveur vers une adresse locale synthétique, renvoie une habilitation pour un scope fixe et refuse un autre scope. Les API clientes sont simulées, sans e-mail ni base réelle ; ce contrôle visuel ne prouve pas une recette terrain.

La restriction d'accès ne constitue pas un effacement complet. La restauration ancienne n'est pas détectée automatiquement, et la checklist ne verrouille pas Vercel. Sans journal externe fiable et suffisamment récent permettant de réconcilier restrictions, révocations et droits, maintenir Fidélité désactivée. Les durées validées sont des paramètres de recette seulement ; la purge réelle reste à confirmer.
