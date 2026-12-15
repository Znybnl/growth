# Implémentation Stripe Billing — phase 2

Suivi de livraison [issue #1007](https://github.com/Znybnl/growth/issues/1007).

État au 15 décembre 2026. Correctifs réalisés dans la branche `codex/stripe-billing-main`, basée sur la dernière version de main récupérée par Git. Aucune migration, modification Stripe ou Supabase, opération de paiement ou livraison en production n’a été effectuée.

## Résolution des constats

| Constat de l’audit | Résolution |
| --- | --- |
| Référence d’abonnement absente des anciennes factures | Lecture des références historiques et actuelles, sous forme d’identifiant ou d’objet développé. |
| Événements non traités | Prise en charge des 14 événements listés ci-dessous, avec relecture de l’abonnement courant. |
| Erreurs confondues avec les signatures invalides | Signature invalide en 400, panne temporaire en 503, traitement et événements ignorés enregistrés séparément. Réponses publiques génériques. |
| Absence de visibilité Stripe | Supervision dédiée avec filtres, références, dates, tentatives et résultat métier. Les données indisponibles sont signalées. |
| Absence de registre durable | Table privée à clé unique Stripe, état, résultat et bail de traitement. |
| Associations insuffisantes | Vérification du mode, du client, du marchand, des métadonnées et de l’abonnement avant écriture. Les incohérences passent en revue manuelle. |
| Écrasement concurrent | Mise à jour conditionnelle par révision, nouvelle lecture Stripe en cas de conflit. Baux récupérables pour les événements. |
| Informations de paiement incomplètes | Synchronisation des états, échéances, résiliation, collecte suspendue, moyen de paiement, dernière facture et état de paiement disponibles. |
| Prolongations concurrentes | Opération persistante unique en cours, clé d’idempotence Stripe, contrôle des dates et traces administratives de succès et d’échec. |
| Réconciliation absente | Tâche quotidienne bornée et action administrative de resynchronisation en lecture seule côté Stripe. |
| Essai présenté comme abonnement actif | Statut d’essai distinct, accès des essais indépendants conservé et calcul partagé de la durée restante. |

## Fonctionnement et limites

Les dates d’essai et d’échéance sont enregistrées dans `merchant_user_billing` pour le titulaire de facturation. Une transaction met à jour le titulaire, l’établissement de facturation et le workspace avec contrôle des révisions. Une opération d’essai concurrente est verrouillée par titulaire.

Le registre conserve des références techniques et des codes d’erreur normalisés. Il ne conserve pas le corps brut des événements. Une réception HTTP 200 peut correspondre à un événement ignoré ou à une association à examiner. La réussite métier est visible dans Supervision. Les événements en échec sont repris par Stripe et par la tâche interne. Après la limite de tentatives, une revue est nécessaire. Le rejeu planifié récupère l’événement via l’API Stripe, dont la disponibilité historique est limitée. Les événements trop anciens nécessitent une investigation manuelle.

Les jalons Brevo de souscription sont conservés avec leur clé de déduplication. Leur échec reste indépendant du résultat de facturation.

La tâche s’exécute quotidiennement à 05 h UTC. Elle reprend au plus 20 événements et réconcilie au plus 20 marchands par passage, en donnant priorité aux moins récemment tentés. Un stock important peut demander plusieurs jours. Une resynchronisation administrative relit Stripe et met à jour les données locales sans modifier l’abonnement distant.

Une prolongation dont le résultat distant est incertain conserve son identifiant d’opération. Réessayer depuis la même fenêtre conserve cet identifiant. Après fermeture ou rechargement, vérifier l’état Stripe et la trace privée avant toute résolution manuelle de l’opération en attente.

Le compteur administratif des comptes avec accès actif inclut les essais et les abonnements actifs. Pilotage conserve son prédicat d’accès partagé. Aucun de ces compteurs ne mesure les encaissements. Les commissions et leurs paiements restent suivis séparément.

Un essai applicatif encore valide continue à donner accès selon la politique existante. Les indicateurs d’accès ne constituent pas des indicateurs de revenu. Une facture payée à zéro ne génère pas de commission ni de conversion payante. Une facture marquée payée peut être réglée par crédit ou hors bande. Le statut du paiement disponible est affiché séparément et ne prouve pas un encaissement bancaire. Les montants HT, taxes, TTC et payés proviennent de Stripe, avec leur devise. Les valeurs absentes restent inconnues. La date de la dernière facture non nulle marquée payée est recherchée parmi les 100 factures payées les plus récemment créées. Elle peut rester inconnue pour un historique plus ancien.

## Affiliation

La formule existante privilégie `total_excluding_tax`, puis `subtotal_excluding_tax`, puis `amount_paid`. Les deux premiers champs sont hors taxes. Le dernier peut inclure les taxes, ce qui empêche de garantir une assiette exclusivement HT. La commission dépend du taux existant en points de base et de la durée d’éligibilité. Les factures à zéro sont exclues.

La fonction existante `record_affiliate_paid_invoice_677` conserve les règles du compte workspace. Un verrou par facture protège son appel et les inversions. L’unicité par facture empêche les doublons. Les événements `charge.refunded`, `refund.created` et `credit_note.created` restent traités, y compris les références modernes via les paiements de facture. Une inversion reçue avant la commission est mémorisée. La politique existante annule intégralement les commissions non payées lors d’un remboursement ou avoir, même partiel. Une commission déjà payée n’est pas annulée automatiquement. Aucun historique n’a été recalculé.

Correction distincte à valider par le propriétaire si souhaitée. Exiger une assiette HT explicite, définir le traitement proportionnel des remboursements partiels et avoirs, ainsi que le traitement des commissions déjà payées. Aucune de ces règles commerciales n’est activée ici.


## Checkout et portail

Le tarif contractuel affiché est de 20 € HT par mois. Stripe fournit les montants de facturation. L’application ne calcule aucun impôt. Avec `STRIPE_CHECKOUT_TAX_ENABLED=true`, les nouvelles sessions demandent une adresse de facturation, activent la collecte facultative du numéro fiscal et proposent le nom juridique via la collecte native de nom d’entreprise. Les mises à jour d’adresse et de nom concernent le client Stripe. Le nom commercial Okado reste inchangé. Le paramétrage s’applique aux nouvelles sessions uniquement. Les abonnements existants ne sont pas modifiés.

Le portail existant reste accessible depuis Mon compte. Sa session utilise le client rattaché au marchand authentifié. Le serveur vérifie le mode et les métadonnées du client lorsqu’elles existent. Dans le Dashboard Stripe, le propriétaire doit vérifier les possibilités de modification de l’adresse et des moyens de paiement, la collecte des identifiants fiscaux et l’historique des factures. Vérifier également la politique de résiliation et les règles d’essai existantes. Aucun réglage du portail n’a été modifié.

## Variables et événements

La nouvelle variable serveur `STRIPE_CHECKOUT_TAX_ENABLED` est désactivée par défaut. Seule la valeur exacte `true` active la collecte sur les nouvelles sessions. Les variables existantes restent `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID_MONTHLY` et `CRON_SECRET`. Conserver leurs valeurs hors du dépôt.

Sélectionner exactement ces événements pour la destination `/api/webhooks/stripe` dans le Dashboard après livraison du code et du schéma, avec validation du propriétaire.

- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `customer.subscription.trial_will_end`
- `customer.subscription.paused`
- `customer.subscription.resumed`
- `invoice.paid`
- `invoice.payment_failed`
- `invoice.payment_action_required`
- `invoice.finalization_failed`
- `charge.refunded`
- `refund.created`
- `credit_note.created`

Vérifier la version de la destination, le mode et le secret de signature correspondant. Les appels sortants utilisent la version configurée dans `lib/stripe.ts`.

## Activation fiscale contrôlée

1. En mode test, le propriétaire vérifie dans Stripe Tax le siège, les immatriculations applicables et le traitement fiscal du produit et du tarif. Confirmer que le prix contractuel est hors taxes. Ces réglages restent sous son contrôle.
2. Exécuter le script de test avec une clé et un tarif de test. Vérifier un client français sans numéro de TVA, l’adresse et le nom juridique facultatif dans Checkout. Contrôler le calcul Stripe et les factures de test.
3. Vérifier dans le portail de test les fonctions décrites plus haut. Conserver la politique de résiliation et les essais.
4. Après validation explicite du propriétaire, activer la variable serveur dans l’environnement autorisé. Contrôler une nouvelle session de test avant toute activation en production. En production, la décision et la modification de configuration restent à la charge du propriétaire.
5. Pour arrêter la collecte sur les nouvelles sessions, remettre la variable à `false` et redéployer la configuration. Les sessions déjà créées et les abonnements existants ne sont pas modifiés par ce changement.

Le test de création des deux sessions Checkout en mode test a réussi sur le prototype local utilisant les mêmes options. Le calcul Stripe Tax de test a échoué avec une configuration de siège manquante. Aucun réglage fiscal n’a été changé. Le scénario de calcul réel et le parcours de saisie complet restent à vérifier après configuration du compte de test.

## Migration et livraison

La migration `supabase/migrations/20261215090000_stripe_billing_reliability.sql` ajoute des colonnes et des tables privées avec RLS, ainsi que des fonctions réservées au rôle serveur. Elle ajoute aussi une révision au titulaire de facturation. Elle ne modifie aucun abonnement ni commission historique. Elle est compatible avec l’ancien code pendant la fenêtre de livraison.

1. Faire valider le commit, le périmètre et les résultats par Pierre-Henri BRUNELLE. Identifier une sauvegarde horodatée selon `docs/BACKUP_RESTORE.md`.
2. Sur la cible expressément autorisée, appliquer la migration suivant `docs/MIGRATION_RELEASE_RUNBOOK.md`. Vérifier les droits des tables et fonctions, notamment le refus des rôles publics.
3. Exécuter les contrôles du schéma et de sécurité adaptés à la cible, puis les tests Stripe, le lint et le build. Déployer uniquement après validation explicite du propriétaire.
4. Vérifier le SHA déployé, l’accès à Supervision, le portail et la tâche Vercel. Faire vérifier la sélection des événements dans Stripe. Maintenir le paramètre fiscal désactivé jusqu’à validation distincte.

### Retour arrière

Revenir d’abord au déploiement applicatif précédent et arrêter la tâche Stripe. Conserver le schéma étendu si possible. Pour retirer le schéma, exporter et conserver les registres d’événements, d’opérations d’essai, d’actions administratives et d’inversions d’affiliation dans un emplacement sécurisé. Le script `supabase/rollback/20261215090000_stripe_billing_reliability.sql` supprime ces données et les nouvelles colonnes. Son exécution en production nécessite une validation explicite. Contrôler ensuite le schéma et les anciens parcours. Un retour applicatif seul ne restaure aucune donnée déjà synchronisée.

## Vérification de Cokot’ Chicken Bar

Après déploiement autorisé, retrouver le marchand dans l’administration. Comparer les identifiants client et abonnement avec Stripe en lecture seule. Vérifier le statut, les dates d’essai, l’échéance, la résiliation, la dernière facture et son montant payé. Dans Supervision, filtrer par marchand ou identifiant Stripe et examiner le résultat métier, les tentatives et les dates. Vérifier séparément les livraisons dans Stripe. Une facture à zéro ne prouve aucun encaissement. Si les données locales divergent, demander la validation du propriétaire avant d’utiliser la resynchronisation administrative. Elle ne modifie pas l’abonnement Stripe. Aucun paiement, prolongement d’essai ou rejeu de production n’est nécessaire pour ce contrôle.

## Vérifications réalisées

- `npm run test:stripe-billing -w @okado/web-app` a réussi avec 21 tests. Les tests couvrent les références anciennes et développées, les signatures, les doublons, les événements désordonnés, les conflits de révision, les erreurs temporaires, les associations, les essais concurrents, les états de paiement et de suspension, la résiliation, la supervision et les options Checkout.
- Le test SQL sur PostgreSQL embarqué vérifie les droits privés, les baux, l’ordre des inversions et l’unicité des commissions. Les tests applicatifs utilisent des réponses Stripe et stockage simulées.
- `npm run test:resend-webhook` et `npm run test:support-incidents` dans l’espace web ont réussi avec 12 et 15 tests respectivement. Brevo conserve son parcours existant. Aucun historique de webhook Brevo indisponible n’est présenté comme un compteur nul.
- `npm run test:metrics -w @okado/web-app` et le test `admin-trial.test.mjs` ont réussi avec 23 et 4 tests.
- `npx tsc --noEmit -p apps/web-app/tsconfig.json`, `npm run lint -w @okado/web-app` et `npm run build -w @okado/web-app` ont réussi. Le lint signale quatre avertissements préexistants hors facturation.
- Le contrôle manuel `apps/web-app/scripts/test-stripe-checkout-sandbox.mjs` refuse les clés et tarifs live. Il a créé puis expiré les sessions de test et supprimé son client synthétique. Le calcul fiscal a échoué en mode test, comme indiqué plus haut. Aucun paiement réel ni abonnement existant n’a été modifié.


## Fichiers concernés

Les chemins suivants constituent le périmètre applicatif et documentaire du candidat.

- `.github/workflows/quality.yml`
- `apps/web-app/.env.example`
- `apps/web-app/package.json`
- `apps/web-app/scripts/test-stripe-checkout-sandbox.mjs`
- `apps/web-app/src/app/(merchant)/account/page.tsx`
- `apps/web-app/src/app/(merchant)/support/page.tsx`
- `apps/web-app/src/app/api/admin/merchants/[merchantId]/billing-sync/route.ts`
- `apps/web-app/src/app/api/admin/merchants/[merchantId]/trial-extension/route.ts`
- `apps/web-app/src/app/api/internal/stripe-billing/route.ts`
- `apps/web-app/src/app/api/stripe/checkout-session/route.ts`
- `apps/web-app/src/app/api/stripe/portal-session/route.ts`
- `apps/web-app/src/app/api/webhooks/stripe/route.ts`
- `apps/web-app/src/components/merchant/admin-billing-sync-button.tsx`
- `apps/web-app/src/components/merchant/admin-dashboard.tsx`
- `apps/web-app/src/components/merchant/admin-trial-extension-button.tsx`
- `apps/web-app/src/components/merchant/billing-subscription-card.tsx`
- `apps/web-app/src/components/merchant/stripe-monitoring-panel.tsx`
- `apps/web-app/src/lib/admin-repository.ts`
- `apps/web-app/src/lib/affiliate-repository.ts`
- `apps/web-app/src/lib/billing.ts`
- `apps/web-app/src/lib/merchant-account-repository.ts`
- `apps/web-app/src/lib/merchant-user-billing.ts`
- `apps/web-app/src/lib/stripe-billing-target.test.mjs`
- `apps/web-app/src/lib/stripe-billing-sql.test.mjs`
- `apps/web-app/src/lib/stripe-billing.test.mjs`
- `apps/web-app/src/lib/stripe-billing.ts`
- `apps/web-app/src/lib/stripe-checkout.ts`
- `apps/web-app/src/lib/stripe-events.ts`
- `apps/web-app/src/lib/stripe-monitoring.ts`
- `apps/web-app/src/lib/stripe-reconciliation.test.mjs`
- `apps/web-app/src/lib/stripe-trial.test.mjs`
- `apps/web-app/src/lib/stripe-webhook.test.mjs`
- `apps/web-app/src/lib/support-monitoring.test.mjs`
- `apps/web-app/src/lib/types.ts`
- `apps/web-app/vercel.json`
- `docs/ARCHITECTURE.md`
- `docs/STRIPE_BILLING_AUDIT.md`
- `docs/STRIPE_BILLING_IMPLEMENTATION.md`
- `supabase/migrations/20261215090000_stripe_billing_reliability.sql`
- `supabase/rollback/20261215090000_stripe_billing_reliability.sql`
