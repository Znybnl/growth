# Consentement marketing à l’inscription Fidélité

Le libellé sous l’adresse est « J’accepte de recevoir par e-mail les offres et actualités de [nom du commerce]. » La case est facultative et décochée, avec la mention « Désinscription à tout moment », le responsable du traitement et le lien « Informations de confidentialité ». Après une première vérification, un indice local sans adresse évite de reproposer le choix sur le même navigateur. Sur un nouveau navigateur, le serveur conserve le statut réel et ignore le choix positif d’une identité déjà inscrite dans ce parcours.

Après vérification, « Mes préférences e-mail » se déplie sur la carte entre Google Wallet et la déconnexion. « Me désinscrire des e-mails commerciaux » écrit un retrait dans le registre commun et affiche une confirmation. La désinscription commerciale n’affecte pas les codes de connexion, leurs renvois ou les e-mails de gains. Une connexion ultérieure avec la case décochée préserve le choix existant. Le registre conserve la priorité de l’opposition. Les valeurs d’OTP, d’adresse et de cookie restent hors de la référence de preuve.

## Installation et retour arrière

Laisser `OKADO_LOYALTY_MARKETING_CONSENT_ENABLED=false`. Les fichiers sont prêts à copier en entier dans le SQL Editor Supabase, après autorisation séparée. Le dossier contient uniquement le lot Consentement Fidélité.

| Ordre | Script | Résultat attendu |
| --- | --- | --- |
| 1 | [Précontrôle](../../supabase/install/loyalty-marketing-1177/01-precontrole.sql) | Toutes les colonnes valent `true`. Le catalogue expose les dépendances attendues et aucun fragment du lot. |
| 2 | [Installation](../../supabase/install/loyalty-marketing-1177/02-installation.sql) | Une transaction réexécute les contrôles avant et après l’installation de la seule migration `20270101130000`. Toute erreur annule la transaction. |
| 3 | [Postcontrôle](../../supabase/install/loyalty-marketing-1177/03-postcontrole.sql) | Toutes les colonnes valent `true`. Les fonctions d’entrée sont réservées au serveur et aucun choix n’est en attente avant activation. |
| Retour | [Retour arrière protégé](../../supabase/install/loyalty-marketing-1177/04-retour.sql) | Après désactivation du flag et expiration ou consommation des demandes contenant un choix. Le registre commun conserve les consentements, retraits et oppositions déjà enregistrés. Relancer le précontrôle pour constater que l’extension a été retirée. |

Arrêter si un contrôle renvoie `false` ou en cas d’erreur. Le Quality Gate vérifie la correspondance des scripts avec leurs sources et leur exécution sur base isolée. Les vérifications d’envoi utilisent uniquement des transports simulés.
