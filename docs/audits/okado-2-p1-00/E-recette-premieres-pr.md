# P1-00/E — Recette et premières PR

## Couverture prévue des scénarios

Tous les scénarios sont **à exécuter**, aucun n'est déclaré passé par cet audit. Les numéros correspondent à §17.2 v1.3.

| Scénario | Principales issues et contrôle |
|---|---|
| G01 | 03/04 : ancien jeu, gain, PIN, stock et métriques |
| G02 | 03 : abandon pré-jeu, aucun résultat ni grant inventé |
| G03 | 07–11 : carte sans opt-in et récompense unique |
| G04 | 17–20/27 : preuve, destinataire vérifié et opt-out |
| G05 | 19/20 : retrait après snapshot, avant soumission |
| G06 | 08/11 : double scan et retries concurrents |
| G07 | 01/05 : interdiction cross-tenant/site et caisse limitée |
| G08 | 01/05/08 : partage explicitement autorisé et données minimales |
| G09 | 14–16 : révocation QR et synchronisation Wallet |
| G10 | 08 : changement de règle et droit acquis |
| G11 | 05/06 et #1019 : suspension et session ouverte |
| G12 | 08–11 : expiration et préservation des droits |
| G13 | 17/19/20 : timeout ambigu et webhook dupliqué |
| G14 | 09/10/21/27 : preview sans faits ni envoi client |
| G15 | 02/03/24 et #1020 : effacement, restauration et backfill |
| G16 | 01/06 : contrat et titulaire Stripe non modifiés |
| G17 | 01/03/19 : flags off, arrêt worker et rollback |
| G18 | 01/02 : deux scopes indépendants même workspace |
| G19 | 03/10/12 : aucun gain de jeu exposé sur carte |
| G20 | 06 : invité caisse sans compte facturable |
| G21 | 02/03 : bool historique sans preuve reste inéligible |
| G22 | 24 : import dry-run, doublons et absence d'envoi |
| G23 | 24/20 : preuve externe et opposition préservée |
| G24 | 25 : accueil, navigation, rôles et responsive |
| G25 | 26/28 : sender, domaines, quotas et Stripe |
| G26 | 27 : BAT invalidé après modification |
| G27 | 17/20 : opt-out A/B, suppression technique et gains séparés |
| G28 | 19/20 : lots, quotas, arrêt et erreurs ambiguës |
| G29 | 24/27/20 : purge staging, fournisseur et aucune PII dans logs |

## Proposition P1-01 — PR successives, à autoriser

1. Contrat et tests isolés : mapping workspace/site/scope, erreurs et guards ; flags serveur indépendants off par défaut. Fichiers envisagés : `merchant-account-repository.ts`, `merchant-access.ts`, nouveaux modules de contrôle et tests ; aucun changement silencieux des rôles existants. Décisions préalables D01/D14, statut #1019 et plan de compatibilité.
2. Schéma additif de scopes et association historisée, sans ingestion ni backfill réel ; PK/FK composites, contraintes temporelles, RLS/grants et absence d'accès anon/authenticated selon frontière retenue. Tests SQL 2 tenants, 2 sites, scopes distincts, concurrence et grants. Rollback applicatif par flags ; données et migrations conservées, rollback SQL uniquement après préflight et validation. Complexité élevée.

Acceptation : anciens jeux/caisse fonctionnent ; aucun nouveau flux actif ; erreurs d'autorisation fermées ; contrôles API et base, fixtures synthétiques, lint/build et non-régression auth/Stripe. Les noms et nombre exacts de PR restent soumis au plan approuvé.

## Proposition P1-02 — après 01

1. Tables clients et contacts isolés, contraintes de scope et unicité conservatrice ; aucun rapprochement ni opt-in présumé. 2. Consent events/version de notice, préférences et RPC transactionnelles, opposition prioritaire et droits d'accès minimaux. Ne pas écrire les leads existants.

Décisions D07/D08 et règle de rapprochement à valider ; schéma additif et ACL ; tests SQL unicité, conflit, cross-scope, concurrence/retry, opposition, absence de preuves et suppression ; API/permissions, tests unité normalisation ; E2E lorsque l'interface existe. Rollback code/flags sans supprimer les enregistrements ; procédure de conservation validée avant retrait SQL. Complexité élevée. P1-03, séparée, réalise dry-run et réconciliation avant tout backfill.

## Release

Fixtures synthétiques ; lint et build web, suites `test:participations`, `test:metrics`, `test:stripe-billing`, `test:data-lifecycle`, `test:gain-notifications`, tests SQL et E2E ciblés. Aucune commande exécutée pendant cet audit sauf reproduction PGlite #1020. Vérifier sauvegarde restaurable, état réel des migrations/ACL et consentements avant activation ; validation propriétaire avant merge et déploiement. Aucun environnement de préproduction autonome n'est attesté ; preview produit ne le remplace pas.
