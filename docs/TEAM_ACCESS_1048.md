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

Les politiques pures `team-access-policy.ts` et `team-invitation-policy.ts` testent la matrice et les limites temporelles sur données synthétiques. Elles ne constituent pas encore un flux fonctionnel : les faits doivent être obtenus depuis les sources serveur faisant autorité et les transitions appliquées atomiquement, avec des tests d'intégration et de concurrence. Aucune invitation, interface, route, stockage ni intégration Auth n'est livré à ce stade. Ne pas activer ou utiliser ces fonctions comme preuve d'un contrôle réel de révocation ou d'identité.

La [documentation Supabase Auth](https://supabase.com/docs/guides/auth/users) indique qu'une invitation Auth vers une adresse appartenant déjà à un utilisateur confirmé renvoie une erreur. Il faut donc distinguer le compte existant authentifié du nouvel utilisateur, sans recréer ou modifier un compte existant par simple correspondance d'adresse. Le lecteur serveur doit vérifier l'utilisateur Auth et son adresse confirmée ; ce test ne suffit pas à lui seul à établir son lien à un compte marchand ou à autoriser une mutation.
