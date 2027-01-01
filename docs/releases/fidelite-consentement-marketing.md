# Consentement marketing à l’inscription Fidélité

Le libellé sous l’adresse est « J’accepte de recevoir par e-mail les offres, actualités et avantages de [nom du commerce]. Je pourrai me désinscrire à tout moment. » La case est facultative et décochée, suivie du responsable de traitement et du lien « Informations de confidentialité ». Après une première vérification, un indice local sans adresse évite de reproposer le choix sur le même navigateur. Sur un nouveau navigateur, le serveur conserve le statut réel et ignore le choix positif d’une identité déjà inscrite dans ce parcours.

Après vérification, « Préférences marketing » sur la carte indique si l’utilisateur est inscrit, non inscrit ou s’il a formulé une opposition. « Retirer mon consentement » écrit un retrait dans le registre commun. Une case décochée, une simple connexion et un renvoi du code ne modifient aucun événement. Le registre conserve la priorité de l’opposition. Les valeurs d’OTP, d’adresse et de cookie ne sont pas incluses dans la référence de preuve.

## Préparation et retour arrière

Laisser `OKADO_LOYALTY_MARKETING_CONSENT_ENABLED=false` jusqu’à validation de la notice et du parcours. La migration additive étend uniquement la table OTP et ajoute des fonctions serveur. Précontrôle : présence du registre CRM, de la liaison identité–contact, des fonctions d’OTP, de la garde pilote et de la vue de préférences. Postcontrôle : fonctions d’entrée accessibles à `service_role` uniquement et fonction interne sans accès direct, nouvelles colonnes nulles avant activation, test des retraits et rejeux. En cas d’arrêt, désactiver le flag avant de retirer le code. Toute preuve et tout retrait déjà inscrits dans le registre doivent être conservés. Une suppression du matériel d’attente nécessite l’expiration des challenges en cours.

Le test de recette utilise une boîte e-mail simulée et ne touche aucun contact réel.
