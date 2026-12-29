# Retours de recette Fidélité — vérification D1

État vérifié dans la PR D1 ; aucun point n'est considéré livré tant que la PR n'est pas fusionnée et déployée. Les lenteurs rapportées ne sont pas encore mesurées. Les vues de recette utilisent des données synthétiques.

| Réf. | Retour | État dans D1 / suite |
| --- | --- | --- |
| R01 | Icône cadeau du titre Fidélité | Corrigé dans D1 ; test navigateur du titre sans icône. |
| R02 | Chargement lent de Fidélité | Non traité : mesure et optimisation à mener dans le lot chargement. |
| R03 | Titre immédiat et squelette propre à Fidélité | Non traité : lot chargement/navigation. |
| R04 | Apparence et hiérarchie de l'aperçu carte | Non traité : lot présentation. |
| R05 | Établissement courant coché | Corrigé pour un nouveau programme ; le site seul est présélectionné. |
| R06 | Navigation lente entre Fidélité et statistiques | Non traité : lot chargement/navigation. |
| R07 | Icône du titre Statistiques fidélité | Corrigé dans D1 ; test navigateur du titre sans icône. |
| R08 | Statistiques sans programme : invitation et absence de chargement des graphiques | Non traité : lot statistiques/chargement. |
| R09 | Statistiques lentes sans données | Non traité : mesure nécessaire dans le lot statistiques/chargement. |
| R10 | Adapter l'accueil à la carte de fidélité | Non traité : cadrage du parcours d'accueil. |
| R11 | Confirmation de création peu visible | Corrigé après enregistrement/activation ; état non confirmé en cas de réponse ambiguë. |
| R12 | Activation lors de la création | Action principale après confirmation explicite, ou enregistrement inactif. Deux opérations : le programme reste enregistré si l'activation n'est pas confirmée ; une clé de reprise évite la duplication de la même demande. Migration additive à autoriser avant livraison. |
| R13 | Animation des traitements invisibles | Partiel : les boutons de sauvegarde sont désactivés et affichent un état d'enregistrement. Les autres traitements ne sont pas harmonisés ; lot chargement/navigation. |
| R14 | Liste Nouveau programme / Programme 1 | Corrigé dans D1 : sélection du programme actif ou premier programme, libellé de récompense et statut. |
| R15 | Suite du parcours et lien client | Corrigé dans D1 : lien, copie, QR téléchargeable/imprimable, aperçu et distinction du QR personnel ; le lien et le QR sont masqués pour le programme inactif, même si un autre programme du scope est actif. Recette réelle encore nécessaire. |
| R16 | Caisse fidélité introuvable | Accès direct ajouté depuis le programme ; droits et flags continuent d'être vérifiés par la caisse. Tester avec une session marchande réelle. |
| R17 | Logo Okado sur la page cliente | Non traité : lot présentation/identité. |
| R18 | Expéditeur de l'email fidélité | Non traité : comparer nom et adresse effectivement reçus aux emails de gain sans déclencher d'envoi non autorisé. |
| R19 | Squelette de la carte cliente | Non traité : lot chargement client. |

L'accès direct à la caisse et la diffusion ont été testés sur fixtures et ne constituent pas une preuve de fonctionnement sur un appareil, une imprimante ou un compte réels. Les opérations existantes de caisse et les protections du registre sont conservées.
