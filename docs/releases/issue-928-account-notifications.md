# Issue #928 — Compte utilisateur et notifications de gains

## Résultat

- Prénom et nom peuvent être vides dans **Mon compte → Utilisateur** ; l’e-mail de connexion reste requis.
- La préférence de notification est unique par utilisateur et couvre tous ses établissements autorisés. Chaque notification et chaque synthèse restent associées à un établissement et à son fuseau local.
- Les fréquences déjà activées par établissement sont fusionnées par union lors de la migration, puis projetées à chaque site où l’utilisateur a actuellement accès. C’est le choix confirmé par Pierre-Henri BRUNELLE le 5 décembre 2026. La fusion conserve ses choix, et peut les appliquer à d’autres établissements de son compte ; aucun gain historique n’est rejoué.
- L’adresse de destination reste l’e-mail actuel du compte ; les accès sont contrôlés au déclenchement et avant l’envoi.

## Migration et retour arrière

La migration `20261205_user_gain_notification_preferences_928.sql` crée une table globale protégée par RLS, fusionne les canaux par utilisateur, met à jour la projection historique et adapte la file d’attente. La table historique reste disponible pour la compatibilité avec la version antérieure et les clés étrangères de l’outbox. Aucune donnée de gain n’est supprimée ou recréée.

Si le déploiement applicatif doit être annulé, promouvoir le dernier déploiement sain puis exécuter, si nécessaire, `supabase/rollback/20261205_user_gain_notification_preferences_928.sql`. Ce script projette la préférence globale actuelle vers les établissements toujours autorisés pour que l’ancienne interface retrouve un état cohérent. Conserver la table globale et ses RPC ; aucune suppression destructive n’est requise.

## Contrôles à la livraison

- [x] Tests SQL isolés : migration union, utilisateurs séparés, accès multisites, retrait d’accès, envoi à l’adresse du compte (`test:gain-notifications`, 41/41).
- [x] Tests API/UI : préférence globale, défaut désactivé, origine fiable, erreur sans faux succès, plusieurs largeurs d’écran (`test:e2e`, 11/11 ; écrans 320, 390 et 1280 px).
- [x] Prénom/nom vides acceptés dans l’interface et la validation serveur (`test:marketing-action-library`, 10/10).
- [x] Lint et build de `@okado/web-app` : build réussi ; lint sans erreur, avec quatre avertissements préexistants hors périmètre.
- [x] Profil Pilotage et isolation des utilisateurs (`test:admin-profiles`, 17/17).
- [ ] Avant production : sauvegarde, application de la migration, `check:supabase`, `smoke:security`, validation propriétaire.

Les contrôles sur une base locale ne remplacent pas la vérification du schéma cible. Cette PR ne demande ni merge ni déploiement avant validation explicite du propriétaire.
