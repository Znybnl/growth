# P1-15 — procédure SQL de livraison

Cette procédure est préparatoire. L'application réelle, l'activation des flags et le retour arrière en production exigent une autorisation distincte. Préserver une sauvegarde vérifiée et identifier les dépendances d'autres branches, notamment P1-16, avant toute opération. Garder les consommateurs Wallet et les flags désactivés pendant la migration.

Exécuter les lignes ci-dessous **dans l'ordre**, dans une connexion PostgreSQL à la cible explicitement vérifiée. Pour chaque ligne : exécuter son précontrôle, vérifier manuellement que toutes les colonnes renvoient `true`, appliquer la migration, puis exécuter le postcontrôle et vérifier à nouveau toutes les colonnes. Un résultat `false`, une erreur ou une dépendance manquante arrête la procédure. Les précontrôles sont séquentiels : certains nécessitent la migration précédente.

| Précontrôle `scripts/` | Migration `supabase/migrations/` | Postcontrôle `scripts/` |
| --- | --- | --- |
| `precheck-wallet-1076.sql` | `20261225100000_wallet_cards_1076.sql` | `check-wallet-1076.sql` |
| `precheck-wallet-projection-1076.sql` | `20261225110000_wallet_projection_1076.sql` | `check-wallet-projection-1076.sql` |
| `precheck-wallet-issue-1076.sql` | `20261225160000_wallet_issue_1076.sql` | `check-wallet-issue-1076.sql` |
| `precheck-wallet-resolve-1076.sql` | `20261225170000_wallet_resolve_1076.sql` | `check-wallet-resolve-1076.sql` |
| `precheck-wallet-revoke-1076.sql` | `20261225180000_wallet_revoke_1076.sql` | `check-wallet-revoke-1076.sql` |
| `precheck-wallet-sync-1076.sql` | `20261225190000_wallet_sync_1076.sql` | `check-wallet-sync-1076.sql` |
| `precheck-wallet-checkout-1076.sql` | `20261225200000_wallet_checkout_context_1076.sql` | `check-wallet-checkout-1076.sql` |
| `precheck-wallet-checkout-scan-1076.sql` | `20261225220000_wallet_checkout_scan_1076.sql` | `check-wallet-checkout-scan-1076.sql` |
| `precheck-apple-wallet-reference-1076.sql` | `20261226010000_apple_wallet_reference_1076.sql` | `check-apple-wallet-reference-1076.sql` |
| `precheck-apple-wallet-updates-1076.sql` | `20261226100000_apple_wallet_updates_1076.sql` | `check-apple-wallet-updates-1076.sql` |
| `precheck-apple-wallet-push-1076.sql` | `20261226110000_apple_wallet_push_1076.sql` | `check-apple-wallet-push-1076.sql` |
| `precheck-wallet-schedule-1076.sql` | `20261226120000_wallet_schedule_1076.sql` | `check-wallet-schedule-1076.sql` |

Pour une répétition isolée, utiliser par exemple `psql -X -v ON_ERROR_STOP=1 -f scripts/precheck-wallet-1076.sql`, puis les deux fichiers correspondants avec les mêmes options et la connexion autorisée. En production, utiliser le processus de migration approuvé qui enregistre aussi les versions appliquées dans l'historique Supabase : exécuter des fichiers avec `psql` seul ne met pas cet historique à jour. Ne pas modifier artificiellement cet historique. Un code de sortie nul ne prouve pas qu'un précontrôle booléen est vrai. Ne jamais utiliser une clé Supabase service-role comme mot de passe PostgreSQL.

Les douze versions P1-15 sont distinctes et ordonnées dans le tableau. Des migrations historiques antérieures partagent déjà certains préfixes, notamment `20261211120000` ; elles ne sont pas modifiées par P1-15. Vérifier la compatibilité du processus de migration et de l'historique de la cible avec ces doublons avant toute application ; si l'outil refuse l'historique, arrêter et résoudre ce point séparément.

Pour un retour arrière autorisé, arrêter d'abord les consommateurs, examiner les dépendances ajoutées après P1-15 et exécuter les scripts homonymes dans `supabase/rollback/` dans l'ordre inverse du tableau. Les protections refusent notamment la suppression de cartes, réémissions, intentions, contextes, références ou inscriptions existants et d'une réconciliation en cours. Ne pas supprimer ces données pour forcer le rollback : préserver les droits et préparer une migration corrective. Les migrations qui retirent uniquement des fonctions restent dépendantes de la présence éventuelle de fonctions ajoutées ultérieurement.

Avant activation, vérifier les secrets et identifiants documentés dans [le contrat Wallet](wallet-storage-1076.md), les flags, le Quality Gate, les contrôles Vercel, puis effectuer la recette iPhone, APNs et lecteur physique. L'acceptation d'une notification APNs ne confirme pas l'actualisation du pass.

## Configuration à préparer

Le représentant autorisé devra disposer d'un compte Apple Developer, d'un Pass Type ID (`APPLE_WALLET_PASS_TYPE_ID`) et du Team ID (`APPLE_WALLET_TEAM_ID`). Fournir le certificat Pass Type ID (`APPLE_WALLET_SIGNER_CERT_PEM`), sa clé privée (`APPLE_WALLET_SIGNER_KEY_PEM` et, si nécessaire, `APPLE_WALLET_SIGNER_KEY_PASSPHRASE`) et le certificat intermédiaire Apple WWDR approprié (`APPLE_WALLET_WWDR_CERT_PEM`). Le même certificat de pass sert aux notifications APNs. Fournir aussi le badge SVG officiel sous licence, encodé dans `APPLE_WALLET_BADGE_SVG_BASE64`, l'URL HTTPS de service `APPLE_WALLET_WEB_SERVICE_URL` et `APPLE_WALLET_APNS_ENVIRONMENT` (`sandbox` ou `production`).

Préparer des clés indépendantes de 32 octets en base64url : `APPLE_WALLET_REFERENCE_ACTIVE_KEY_VERSION` et `APPLE_WALLET_REFERENCE_KEYS_JSON`, `APPLE_WALLET_SERVICE_ACTIVE_KEY_VERSION` et `APPLE_WALLET_SERVICE_KEYS_JSON`, `APPLE_WALLET_PUSH_ACTIVE_KEY_VERSION` et `APPLE_WALLET_PUSH_KEYS_JSON`, ainsi que `APPLE_WALLET_DEVICE_KEY`. Conserver les versions anciennes nécessaires aux passes et inscriptions existants. `CRON_SECRET` reste le secret du planificateur existant. Ne pas exposer ces valeurs ni les références dans les journaux.

Les flags `OKADO_LOYALTY_APPLE_WALLET_ENABLED`, `OKADO_LOYALTY_APPLE_WALLET_UPDATES_ENABLED`, `OKADO_LOYALTY_APPLE_APNS_ENABLED` et `OKADO_LOYALTY_WALLET_SYNC_ENABLED` restent désactivés jusqu'à décision explicite. Les prérequis Fidélité et caisse, notamment `OKADO_LOYALTY_ENABLED` et `OKADO_LOYALTY_CHECKOUT_ENABLED`, suivent leurs propres autorisations. La recette iPhone doit aussi vérifier la conservation et le masquage des chemins d'accès par la plateforme : le protocole Apple place l'identifiant d'appareil dans l'URL.
