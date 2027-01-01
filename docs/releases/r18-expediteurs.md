# R18 — Identité d’expédition

Gains et codes Fidélité utilisent le même constructeur d’en-têtes. Lorsque `OKADO_TRANSACTIONAL_SENDER_ENABLED=true`, l’adresse est `contact@okado.app`, le nom est celui du commerce avec repli `Okado`, et les réponses utilisent `contact@okado.app` par défaut. Les personnalisations existantes Gains conservent leur priorité. La commande revient au transport existant lorsque le flag est absent ou désactivé.

## Vérifications d’exploitation avant activation

Le constructeur d’en-têtes, les e-mails de gains et le parcours d’identification Fidélité sont testés avec des messages simulés. Le DNS publié contient le sélecteur DKIM Resend, un enregistrement DMARC et les trois MX OVHcloud. La clé Resend d’envoi répond « restricted_api_key » à la lecture des domaines. Elle ne permet pas de confirmer leur statut depuis l’API.

1. Dans **Resend → Domains → okado.app**, vérifier le statut **Verified** et l’envoi activé. Dans **API Keys**, vérifier que la clé du projet peut envoyer depuis ce domaine, avec un accès **Sending access** limité à okado.app ou à tous les domaines autorisés. [Domains](https://resend.com/domains) · [API Keys](https://resend.com/api-keys)
2. Dans **OVHcloud → Web Cloud → Emails → MX Plan → okado.app**, vérifier que contact@okado.app apparaît dans **Compte email** ou est routé vers la boîte suivie. Pour une redirection, ouvrir **Redirections**. Pour un alias Zimbra ou OWA, ouvrir **Compte email → ⋮ → Gérer les alias** sur la boîte cible. Le résultat attendu est une destination surveillée pour les réponses. [Console OVHcloud](https://www.ovh.com/manager/) · [Alias et redirections](https://docs.ovhcloud.com/fr/guides/web-cloud/email-and-collaborative-solutions/common-email-features/feature-redirections)
