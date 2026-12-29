# P1-16C — raccordement préparatoire Google (#1077)

Contrat examiné en lecture seule : P1-15A.2 `41eaa5d1e3f3f124ace3d6262017e61f8e355e6f`, `docs/wallet-storage-1076.md`, `wallet-provider.ts` et `wallet-pass-projection.ts`. La branche n’est ni fusionnée ni modifiée. Le pont Google utilise les types communs `WalletProviderAdapter` et `WalletProjectionSnapshot` après intégration du socle. Le worker commun reste responsable de relire P1-08, de l’ordre des versions et des reprises. Les tests injectent une association synthétique ; aucun accès réel à la table privée ou au registre n’est ajouté.

Le futur résolveur doit limiter la référence, l’identité, le programme, le workspace et le scope au contexte autorisé, vérifier le fournisseur et la révocation, puis récupérer l’identifiant fournisseur et le matériel chiffré selon le contrat P1-15. L’empreinte de référence Google utilise actuellement le domaine `wallet-google-reference-v1` ; sa compatibilité exacte avec le calcul et les fonctions communes doit être confirmée avant raccordement. Ni stockage parallèle ni fonction SQL ne sont créés ici. La synchronisation est asynchrone : une vérification d’état préalable n’empêche pas à elle seule une course avec la révocation ; le refus immédiat en caisse dépend du contrôle transactionnel commun.

## Passage et rejeu

Un contexte de passage serveur doit pouvoir être réutilisé pour lecture, tampon et récompense ; chaque mutation existante recontrôle les droits, la carte, le scope et l’état du registre et possède sa propre clé d’idempotence. Le scan ne mute jamais le registre. La politique de réservation n’est pas encore fournie par P1-15 : l’interface Google n’impose plus qu’une période n’admette qu’un passage, mais le mécanisme de réservation, la distinction d’un passage légitime et d’une copie et les mesures de P1-13 doivent être définis et testés ensemble. Le test autorisant deux passages dans la même période emploie une fixture permissive : ce n’est ni une protection anti-rejeu ni une proposition de politique de production. Une copie valide dans la fenêtre reste un risque ; arbitrer en recette terrain sans imposer systématiquement une attente de rotation.

## Plan PostgreSQL à implémenter après P1-15A.3/A.4

Ajouter au job synthétique existant deux connexions PostgreSQL indépendantes avec barrières explicites, sans infrastructure additionnelle, et imposer :

1. Résolution isolation workspace/scope/site et refus d’une carte Apple ou révoquée ; association Google réémise distincte, ancienne référence rejetée.
2. Révocation entre résolution et réservation, et entre réservation et mutation : verrouillage ou recontrôle dans la transaction, aucune mutation après révocation.
3. Deux confirmations simultanées avec même clé d’action : une seule mutation P1-08 et résultat idempotent. Deux actions distinctes autorisées durant le même contexte : lecture, tampon et récompense sans rescanner, avec contrôles propres à chaque action.
4. Présentations simultanées même période, même et différents appareils/sites : rejets et acceptations selon politique validée, sans doublon et sans attente de rotation imposée à tout passage distinct. Tester aussi les captures et les faux positifs de cette politique.
5. Crash et reprise autour de la réservation et des mutations ; aucun enregistrement partiel et aucune répétition de mutation ; signalement fournisseur asynchrone indépendamment de la transaction caisse.
6. Conditions limites d’horloge, expiration de contexte et course de réémission ; traces sans QR, secret, référence brute ni données personnelles.

Ces tests ne sont pas exécutables avant disponibilité du contrat transactionnel et ne sont pas revendiqués comme validés. La CI exécute dès maintenant les tests synthétiques du pont par `test:google-wallet`. La recette sur Android et lecteur réel reste obligatoire avant activation.

## Raccordement après P1-15A.4

La dépendance Git locale comprend les commits communs jusqu’à `3fb4446` par le merge `b3c0cdd`, sans copie de migrations. `google-wallet-common-read.ts` appelle `wallet_read_1076` et `wallet_resolve_checkout_1076` avec fournisseur `google` et ne transforme pas une lecture en autorisation de mutation. Son test PGlite exécute les vraies migrations communes sur fixtures synthétiques : émission idempotente, lecture de la projection P1-08, séparation Apple/Google, restriction P1-13 et remplacement. Le job PostgreSQL ajoute un scénario Google à deux connexions pour remplacement et révocation, à exécuter en CI sur une base jetable ; PGlite ne prouve pas les verrous entre connexions.

Le contrat commun ne stocke pas de secret fournisseur et les RPC d’émission/remplacement ne fournissent aucune transaction qui lie le matériel TOTP chiffré à l’association. Ne pas activer l’émission Google ni déclarer sa réémission opérationnelle tant que le socle n’a pas défini et testé la persistance et la récupération atomiques du matériel, leur conservation en cas de réponse perdue et leur révocation. Le lien fournisseur et la validation TOTP ne sont pas raccordés à une route. P1-15B doit fournir le contexte de caisse et les recontrôles de mutation ; P1-15A.3 reste responsable de la synchronisation durable. La résolution seule ne prouve ni le TOTP ni l’autorisation d’une opération.
