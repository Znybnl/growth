# P1-16A — adaptateur Google Wallet (#1077)

Ce sous-lot fournit des composants serveur inactifs, sans route, bouton, flag actif, migration ou stockage. Les tests utilisent uniquement des identifiants fictifs. L’état Fidélité P1-08 reste la source de vérité ; le raccordement aux associations, autorisations, révocations et à la synchronisation durable de P1-15A reste à réaliser. Aucun appel de caisse ni mutation de registre n’est ajouté.

## Contrat fournisseur

La classe et l’objet sont créés via REST. L’objet porte un QR tournant, sans code statique ; son matériel est fourni par le futur socle sécurisé et ne doit jamais être journalisé. La génération et la vérification des codes ne sont pas incluses. L’objet est créé côté serveur avant la signature du lien : le JWT ne contient que son identifiant. Les accès doivent être limités à une session et un scope autorisés par le futur appelant. Ne pas exposer directement les fonctions au navigateur.

Le client utilise les identifiants applicatifs Google côté serveur avec le scope Wallet. La signature via compte de service peut nécessiter l’autorisation IAM de signature ; aucun compte ni secret n’est provisionné. Les modèles et tests ne prouvent pas la compatibilité avec un compte réel. L’activation dépend d’une recette Android et lecteur physique et des protections P1-13.

Les erreurs sont ramenées à un statut et un indicateur de reprise, sans corps fournisseur. Le client indique les délais `Retry-After` bornés, sans programmer de reprise : celle-ci appartient au socle commun. Une insertion interrompue ou terminée par une erreur serveur est ambiguë : sonder l’identifiant avant toute reprise ; l’existence seule ne démontre ni propriété ni correspondance des données. Ne jamais réémettre aveuglément. Les mises à jour doivent être recalculées depuis P1-08 et ordonnées par le futur orchestrateur pour éviter de remplacer un état récent par un état ancien.

`expireObject` demande à Google de marquer le pass expiré. Il ne révoque pas l’autorisation côté Okado, ne garantit ni livraison, ni effacement et ne remplace pas le contrôle serveur immédiat. La réémission exige une nouvelle association et un nouveau matériel de validation dans le socle commun, suivis d’une nouvelle création d’objet ; cet enchaînement n’est pas encore raccordé.

## Préparation et vérifications

Le propriétaire devra valider l’entité émettrice, les droits sur les marques, le projet Cloud et le compte de service, les personnes administratrices et testeurs, puis l’accès public éventuel. Vérifier les quotas, coûts, restrictions de signature et paramètres d’exploitation avant toute activation. Aucune valeur réelle n’est nécessaire pour les tests locaux.

`npm run test:google-wallet -w @okado/web-app` teste modèles, projection, requêtes simulées, erreurs, délais et signature synthétique ; il est intégré au Quality Gate. Ajouter au raccordement les tests d’isolation, révocation, expiration, fenêtres de rotation, concurrence, reprise après crash, multi-sites et multi-appareils, ainsi que télémétrie sans identifiants ni secrets. Ces tests ne remplacent pas la recette fournisseur.

Références : [classes](https://developers.google.com/wallet/reference/rest/v1/loyaltyclass), [objets](https://developers.google.com/wallet/reference/rest/v1/loyaltyobject), [codes tournants](https://developers.google.com/wallet/retail/loyalty-cards/resources/rotating-barcodes).
