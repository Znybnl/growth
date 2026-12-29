# Équipes, invitations et rôles — P1-06

Décision validée par le propriétaire dans [#1048](https://github.com/Znybnl/growth/issues/1048). Cette matrice concerne les nouvelles opérations de gestion d'équipe ; les droits existants Okado 1.0 ne changent pas.

| Rôle cible | Owner | Admin | Manager | Caisse | Analyste |
|---|---|---|---|---|---|
| Owner | Non | Non | Non | Non | Non |
| Admin | Oui | Non | Non | Non | Non |
| Manager | Oui | Oui | Non | Non | Non |
| Caisse | Oui | Oui | Non | Non | Non |
| Analyste | Oui | Oui | Non | Non | Non |

La matrice s'applique aux invitations, changements de droits, suspensions et révocations. Pour un changement de rôle, l'acteur doit pouvoir gérer à la fois le rôle actuel et le rôle demandé. Personne ne modifie ses propres privilèges ; le transfert de propriété est hors périmètre. Les établissements affectés doivent être explicitement autorisés pour l'acteur. La vérification doit aussi porter sur les établissements actuellement associés à la cible pour éviter une modification indirecte hors périmètre.

Une invitation est valable sept jours, à usage unique et révocable ; sa réémission invalide l'ancienne. Un compte Auth existant est réutilisé après vérification de son identité. Une invitation ne déclenche aucun abonnement ni essai Stripe. La révocation doit prendre effet aux accès suivants, même si la session est déjà ouverte ; aucune donnée historique ni droit existant n'est modifié automatiquement.

## État de préparation

Les politiques pures `team-access-policy.ts` et `team-invitation-policy.ts` testent la matrice et les limites temporelles sur données synthétiques. Une migration additive prépare des tables privées vides pour les invitations et leurs établissements ; elle n'a pas été appliquée en production. La contrainte composite interdit les établissements d'un autre workspace, RLS est active et les rôles publics n'ont aucun privilège ; service_role contourne RLS et doit appliquer les contrôles d'accès. Le rollback refuse toute suppression si des invitations existent.

Les fonctions SQL privées préparées couvrent l'émission et la réémission atomiques, la révocation d'une invitation, son acceptation unique pour un compte marchand lié et les changements d'accès. Elles revérifient rôle et établissements en base et verrouillent les preuves ; elles ne vérifient pas elles-mêmes l'identité Supabase de la requête. Un adaptateur serveur préparatoire exige `OKADO_TEAMS_ENABLED=true`, une identité Auth vérifiée et une adresse confirmée ; il ne configure pas ce flag. L'e-mail de vérification Auth exige également `OKADO_TEAM_EMAIL_ENABLED=true`. Les tests intégrés utilisent Auth simulée et PGlite avec des fixtures.

Le script `npm run test:team-concurrency-local -w @okado/web-app` crée une instance PostgreSQL jetable, sur boucle locale uniquement, depuis le répertoire d'exécutables absolu `P106_POSTGRES_BIN`. Il ne lit aucun fichier `.env` ni URL de base. Six courses à deux sessions ont été vérifiées : révocation contre acceptation, double acceptation, suspension contre émission, double provisionnement, suspension contre modification d'accès et réémission contre acceptation. Les scénarios attendent les verrous puis contrôlent le refus et les données de test ; la dernière course peut entraîner l'annulation d'une transaction par PostgreSQL, sans double résultat. Ils ne couvrent pas toutes les courses possibles. L'instance est arrêtée après le test ; son répertoire de cache local est conservé.

Une route POST désactivée par défaut prépare les commandes et contrôle origine, taille et limitation ; les écrans de gestion et d'acceptation restent derrière le même flag. Le lien d'invitation utilise un fragment pour éviter l'envoi du jeton dans le chemin HTTP ; il est présenté pour transmission manuelle et aucun e-mail n'est envoyé.

Ces éléments ne constituent pas encore un flux validé : la recette Auth réelle (dont PKCE et URL de retour autorisée) et les courses non couvertes restent à terminer. Pour un compte historique sans liaison explicite, l'acceptation peut réutiliser une session marchande existante et son identité Auth confirmée, sans créer de nouvelle liaison ni modifier les adhésions antérieures ; l'accès Contacts conserve ses propres preuves strictes. Sans session marchande établie, la provision refuse de rattacher un compte marchand existant par simple adresse. Elle n'écrit ni abonnement ni essai ; une identité nouvellement provisionnée reçoit une liaison Auth explicite et un mot de passe legacy inutilisable. Un e-mail déjà remis au fournisseur ne peut être rappelé, mais une invitation révoquée est refusée à l'acceptation. Ne pas activer ces fonctions avant les contrôles requis.

La [documentation Supabase Auth](https://supabase.com/docs/guides/auth/users) indique qu'une invitation Auth vers une adresse appartenant déjà à un utilisateur confirmé renvoie une erreur. Il faut donc distinguer le compte existant authentifié du nouvel utilisateur, sans recréer ou modifier un compte existant par simple correspondance d'adresse. Le lecteur serveur doit vérifier l'utilisateur Auth et son adresse confirmée ; ce test ne suffit pas à lui seul à établir son lien à un compte marchand ou à autoriser une mutation.
