# P1-08 — registre fidélité (#1051)

Le registre est isolé des jeux et utilise les contacts et scopes CRM existants. Un contact synthétique représente l'interface d'identité en attendant P1-07 : aucun rapprochement d'identité ni accès client n'est réalisé ici. Un programme et son rattachement explicite au site doivent être actifs, et le site doit appartenir au scope actif au moment de l'action. Un index interdit deux rattachements actifs pour un même site.

La RPC privée accepte une clé stable d'action unique dans le scope. La réutilisation avec d'autres paramètres est rejetée. Elle verrouille l'action et le contact dans une même transaction, capture les conditions à la création du cycle et attribue une récompense unique à la clôture du cycle. Les rôles publics ne peuvent pas accéder au registre ; le service ne peut pas modifier directement les tampons, cycles ou récompenses. Tout futur appelant doit vérifier l'identité, les permissions et le flag `OKADO_LOYALTY_ENABLED` côté serveur ; ce lot n'ajoute aucun appelant et n'active aucun flag.

Le rollback SQL refuse toute suppression si des données existent ; après création de données, toute intervention nécessite un plan de conservation des droits et une validation distincte. Aucune migration de production n'est autorisée par cette PR. Les jeux et gains existants ne sont pas modifiés.

La clé d'action doit être produite par une source autorisée et stable : deux clés différentes pour la même action physique ne peuvent pas être reconnues comme des doublons par le registre. Aucun flux de caisse ni contrôle d'éligibilité métier n'est exposé par ce lot.

La preuve PGlite couvre les contraintes, les rejeux séquentiels, les scopes, les droits et le rollback. Le script `apps/web-app/scripts/loyalty-concurrency-local.mjs` lance aussi PostgreSQL 17 local jetable et vérifie le verrouillage de deux sessions lors d'un rejeu et du franchissement du seuil. Installer séparément `embedded-postgres@17.12.0-beta.19` dans un répertoire temporaire, définir `P1051_PG_PACKAGE_DIR` vers ce répertoire absolu, puis lancer le script depuis la racine. Aucune base existante n'est utilisée.
