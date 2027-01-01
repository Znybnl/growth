# TLS du validateur PostgreSQL Google Wallet

La sonde Vercel exécutée à Dublin a confirmé que le pooler Supabase présente une chaîne refusée avec la confiance Node par défaut. La connexion aboutit avec le certificat racine du projet Supabase. L’authentification, le rôle validateur et la lecture de contrôle ont alors réussi.

Le client PostgreSQL du validateur accepte le certificat racine Supabase au format PEM dans la variable serveur `OKADO_GOOGLE_WALLET_VALIDATOR_DATABASE_CA_PEM`. Il vérifie le certificat et le nom du serveur. Sans certificat dédié, il utilise les autorités de confiance de Node avec la même vérification stricte. Un PEM invalide ferme le validateur. Le certificat configuré s’applique uniquement à son pool PostgreSQL.

Le code contrôle directement les paramètres TLS du client. `node-postgres` peut remplacer les options SSL si l’URI en contient. Le lecteur écarte donc les options TLS de l’URI tout en conservant les coordonnées du serveur, les données de connexion et les autres options. [Configuration TLS de node-postgres](https://node-postgres.com/features/ssl)

## Mise en service après autorisation

1. Récupérer le certificat racine PEM depuis les paramètres de connexion du projet Supabase existant. [Vérification SSL Supabase](https://supabase.com/docs/guides/database/connecting-to-postgres#ssl)
2. Renseigner le PEM dans `OKADO_GOOGLE_WALLET_VALIDATOR_DATABASE_CA_PEM` pour Vercel Production. Conserver l’URI et les droits actuels du validateur.
3. Vérifier depuis un déploiement protégé et hors trafic la chaîne et le nom d’hôte, le login dédié, le rôle et la lecture seule. La recette commerciale et les flags font l’objet d’une décision distincte.
4. Conserver le déploiement Washington fonctionnel comme cible de retour arrière. Le correctif ne modifie aucun schéma, aucun rôle ni aucune donnée métier.
