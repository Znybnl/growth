# Fidélité D1 — parcours marchand (#1111)

Le commerçant retrouve son programme actif à l'ouverture, ou son premier programme s'il n'y en a pas d'actif. Il peut créer un autre programme, avec l'établissement courant présélectionné, l'enregistrer inactif ou demander son activation. La création et la transition sont deux opérations successives : si l'activation n'est pas confirmée, le programme enregistré est conservé et son état doit être vérifié avant reprise. Les contrôles existants d'habilitation, de périmètre, d'abonnement et de conflit restent dans la transition transactionnelle. Une réponse de création perdue n'établit pas si le programme a été créé ; l'interface demande de vérifier la liste avant de réessayer.

Depuis un programme enregistré, le lien et le QR d'inscription utilisent le scope fourni par le contexte marchand vérifié. Le QR peut être téléchargé ou imprimé ; un lien permet d'ouvrir le parcours client et un autre la caisse. Le QR d'inscription est distinct de la présentation personnelle d'un client en caisse. Un programme inactif affiche un avertissement avant diffusion. Aucun secret ou identifiant client n'est inclus dans le lien.

Les captures `docs/design/loyalty-d1-1111/` utilisent des fixtures locales : les vues « avant » montrent la création initiale ; les vues « après » montrent le partage pour un programme enregistré. Elles ne constituent pas une recette avec un compte réel ou un lecteur physique. Vérifier en recette la copie, l'impression, la lisibilité du QR et les résultats d'une activation refusée ou d'une réponse perdue.

Retour arrière : revenir sur le code applicatif. Aucune migration, activation de flag ou donnée n'est ajoutée par ce lot ; conserver les programmes et droits déjà créés.
