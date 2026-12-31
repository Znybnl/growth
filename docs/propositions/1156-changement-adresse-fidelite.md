# #1156 — Changement d’adresse d’une identité Fidélité

Le [prototype interactif](1156-changement-adresse-fidelite.html) emploie uniquement des données fictives. Ouvrir le fichier dans un navigateur. Les deux onglets présentent la fiche marchande et la confirmation côté client. L’adresse fictive `deja.utilisee@example.test` illustre le refus générique après vérification de la nouvelle adresse.

## Parcours marchand

Sur la fiche, **Modifier les coordonnées** corrige l’adresse CRM manuelle. **Demander un changement d’adresse** ouvre une confirmation dans la section Fidélité. Elle est réservée à un marchand autorisé pour une identité et une carte liées explicitement au périmètre. Une homonymie, une association fondée seulement sur l’adresse, une fiche ambiguë ou une identité restreinte ne permettent pas cette action.

Le marchand lance une invitation adressée au canal actuellement vérifié. Il ne saisit pas la nouvelle adresse et ne voit ni le code ni le lien de confirmation. La fiche affiche le statut de la demande, par exemple en attente, terminée ou expirée. Le client peut également démarrer depuis sa carte web.

## Parcours client

1. Un client récemment authentifié prouve qu’il contrôle l’identité actuelle. Le parcours de la maquette illustre une preuve envoyée à l’adresse actuellement vérifiée. Le lien Wallet seul ne vaut pas preuve.
2. Le client choisit la nouvelle adresse et confirme son contrôle avec un code ou un lien à usage unique, à durée courte, lié à la demande. Les réessais et les renvois sont bornés.
3. Le serveur confirme le changement après une dernière vérification de l’identité, de son statut, du périmètre, de la version et de l’unicité. S’il existe une collision, l’écran affiche une réponse générique et ouvre le chemin d’assistance. La demande peut expirer sans effet. Une récupération sans accès à l’adresse actuelle relève d’un parcours d’assistance distinct.
4. Le client conserve la même carte. Le mécanisme transactionnel d’e-mail existant peut notifier l’ancienne adresse pour rendre le changement contestable. Il reprend l’envoi de manière idempotente et sans bloquer la transaction.

## Contrat et tests attendus

- Une transaction conserve l’identifiant stable de l’identité, le lien explicite avec le contact, la carte, les tampons, les récompenses, leur consommation et les associations Wallet. La réémission d’un Wallet constitue une opération séparée. Le passage déjà associé reste le même.
- Les faits historiquement rattachés gardent leurs références, dates et provenance. Les envois passés conservent leurs destinataires d’origine. Un regroupement visuel par adresse ne crée aucun rattachement ou droit.
- L’opération est idempotente et atomique. Elle refuse les collisions dans le périmètre sans divulguer l’autre compte. Tester la concurrence, les liens rejoués, l’expiration, la restriction, l’effacement et la révocation d’un droit.
- L’adresse de connexion et la preuve sont modifiées ou consommées dans la même transaction. Révoquer les anciens liens, défis et sessions concernés. Une demande inachevée garde l’adresse en service. Les codes et les adresses restent hors des journaux techniques.
- Les oppositions restent à la portée où elles ont été enregistrées. Les préférences propres à un point de contact gardent leur provenance. La nouvelle adresse n’hérite d’aucun consentement marketing.
- Tester le refus intercommerce, l’absence de transfert de droits et la continuité des deux Wallet par identifiant stable. Tester les deux actions marchandes sur mobile et PC.
- Cette proposition est à valider avant la mise en œuvre finale. Le prototype s’exécute hors de l’application et ses formulaires simulent les écrans. Aucun envoi réel, mutation d’identité ou changement de schéma n’y est connecté.
