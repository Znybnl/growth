# Audit Stripe Billing

## Périmètre et preuves

Audit du code local du 15 décembre 2026. Aucune opération Stripe ou Supabase de production effectuée. Les observations fournies pour Cokot’ Chicken Bar restent à confirmer dans les journaux de production. Une réponse HTTP 200 ne prouve pas le traitement métier.

## Parcours existant

- `api/stripe/checkout-session` crée ou réutilise un client, puis une session Checkout en mode abonnement avec les métadonnées du marchand. Un essai applicatif valide fournit `trial_end`.
- `api/stripe/portal-session` ouvre le portail pour le client associé à la session authentifiée.
- `api/webhooks/stripe` vérifie la signature sur le corps brut. La version des appels sortants est fixée dans `lib/stripe.ts` à `2026-06-24.dahlia`.
- `lib/merchant-account-repository.ts` synchronise le statut, les dates d’essai, la première échéance des lignes et l’indicateur de résiliation. La page Mon compte ne lance une synchronisation que dans certains cas, notamment au retour de Checkout.
- `lib/admin-repository.ts` prolonge un essai applicatif par mise à jour conditionnelle ou un essai Stripe par mise à jour de la souscription existante. La route vérifie la session, le rôle et l’origine. La trace de succès contient l’acteur et les dates.
- `lib/billing.ts` et `lib/metric-rules.ts` accordent les accès pendant un essai local valide même si le statut Stripe diffère. Un abonnement actif donne aussi accès. Ce comportement préserve les essais indépendants et est couvert par les tests existants.
- Supervision lit une RPC privée pour les événements e-mail, les notifications, les gains et les journaux. Son tableau Webhooks porte actuellement sur Resend.

## Constats confirmés dans le code

| Constat | Cause et conséquence |
| --- | --- |
| Un `invoice.paid` sans référence `parent.subscription_details.subscription` reçoit 200 sans synchronisation. | Le handler ignore silencieusement les factures sans cette structure, y compris les anciennes formes. Les références développées ne sont pas reconnues. |
| Plusieurs événements demandés sont ignorés avec 200. | `customer.subscription.created`, `trial_will_end`, `paused`, `resumed`, `invoice.payment_action_required` et `invoice.finalization_failed` n’ont pas de branche. |
| Les erreurs de traitement renvoient 400. | Un même bloc intercepte signature invalide, panne de stockage et erreur Stripe. Les erreurs internes peuvent être exposées dans la réponse. |
| Les réceptions Stripe n’apparaissent pas dans le tableau Webhooks. | La trace passe par `logSupportEvent`, dont la persistance est non attendue et conditionnée à un identifiant marchand. La RPC des webhooks ne lit que les événements Resend. |
| Aucun registre durable d’événements Stripe. | Absence de clé unique d’événement et de suivi des tentatives. Les effets annexes et les événements analytiques peuvent être répétés. Les commissions ont leur propre contrainte d’unicité par facture. |
| Associations insuffisamment contrôlées. | Checkout privilégie les métadonnées ou la référence cliente sans vérifier leur cohérence avec le client Stripe. Une erreur de lecture dans la recherche par client est assimilée à une absence. |
| Risque d’écrasement concurrent. | Les mises à jour locales ne comparent aucune version ni verrou. La plupart des événements relisent l’abonnement actuel, mais la suppression écrit directement et peut viser un état ancien. |
| Informations de paiement incomplètes. | La présence de deux identifiants est affichée comme une carte enregistrée. Aucun état de dernière facture, de paiement, de suspension de collecte ou de synchronisation n’est conservé. Le montant affiché est codé en dur. |
| Prolongations concurrentes mal protégées pour Stripe. | La date locale est comparée à Stripe avant la modification, mais deux requêtes peuvent franchir cette vérification simultanément. Aucune clé d’idempotence n’est fournie. La trace d’échec administrative est incomplète. |
| Aucune réconciliation périodique dédiée. | La configuration des tâches planifiées ne contient pas de tâche Stripe. |
| Présentation trompeuse de l’essai. | La synthèse classe `trialing` parmi les abonnements actifs et la carte affiche alors « Abonnement actif ». Le compteur utilise les jours calendaires UTC alors que la durée restante est calculée en heures dans Pilotage. |

## Compatibilité et règles

Les périodes sont déjà lues sur `subscription.items.data[]` et les dates d’essai sur l’abonnement. Stripe a déplacé les périodes sur les éléments à partir de Basil. [Documentation Stripe](https://docs.stripe.com/changelog/basil/2025-03-31/deprecate-subscription-current-period-start-and-end). Les événements peuvent utiliser la version de leur destination et leur ordre de livraison n’est pas garanti. [Événements Stripe](https://docs.stripe.com/api/events/retrieve).

Une facture marquée payée, notamment à zéro, ne prouve pas un encaissement. Le code actuel relit l’abonnement pour `invoice.paid` et ne force pas directement `active`. Les commissions excluent les montants inférieurs ou égaux à zéro. Les événements de remboursement et d’avoir servent au programme d’affiliation et doivent rester pris en charge.

La politique existante conserve l’accès jusqu’à la fin d’un essai valide. Le traitement d’une annulation ou suspension avant cette date mérite une décision métier explicite si une restriction supplémentaire est souhaitée. Aucune modification de cette politique n’est proposée ici.

## Plan proposé

1. Ajouter un registre privé avec identifiant Stripe unique, état, dates, tentatives et verrou de traitement récupérable. Stocker uniquement des références techniques et des erreurs normalisées. Prévoir une migration et son retour arrière.
2. Vérifier le mode et les associations, relire l’abonnement courant et synchroniser les champs utiles de manière conditionnelle. Distinguer erreurs de signature, erreurs temporaires et événements volontairement ignorés. Préserver les événements d’affiliation.
3. Ajouter une action de resynchronisation administrative en lecture seule côté Stripe, une reprise planifiée bornée et une réconciliation périodique utilisant les mécanismes existants. Sécuriser les demandes de prolongation et leurs traces.
4. Étendre Supervision et les fiches avec les données réellement disponibles, en distinguant réception, traitement et paiement. Ajouter des tests avec des données synthétiques, puis vérifier TypeScript, lint et build.

## Vérification du cas signalé

Dans Stripe, consulter en lecture seule l’abonnement indiqué dans la demande, son statut, `trial_end`, les factures et les tentatives de paiement. Vérifier dans Workbench les livraisons du 3 décembre et leur version. Dans Okado, comparer les identifiants, dates et statut de la fiche du marchand et vérifier les traces disponibles. L’ancien handler ne conserve pas de preuve durable par identifiant d’événement. Aucun rejeu, changement d’essai ou paiement ne doit être effectué pour ce contrôle.

## Limites

Le statut réel du marchand, la configuration effective des événements de la destination et le mode de la clé de production n’ont pas été vérifiés. Les trois factures à zéro et les réponses HTTP fournies ne permettent pas de conclure à un encaissement ou à une défaillance précise en production.

## Événements à sélectionner dans Stripe après correction

Liste proposée pour la destination `/api/webhooks/stripe` après validation et livraison du traitement correspondant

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

Les trois derniers événements alimentent l’affiliation existante. Vérifier la version de la destination et son secret de signature dans Stripe avant activation. Aucune configuration Stripe n’a été modifiée.

## Configuration et livraison envisagées

Les variables serveur existantes sont `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` et `STRIPE_PRICE_ID_MONTHLY`. Le mécanisme de tâches privées existant utilise `CRON_SECRET`. Ne publier aucune valeur de ces variables.

Après validation du correctif, appliquer la migration privée selon le [runbook de migration](MIGRATION_RELEASE_RUNBOOK.md), vérifier les droits et sauvegardes, puis faire valider les tests et le déploiement par le propriétaire. Vérifier les livraisons dans Stripe et les résultats métier dans Supervision. Préparer le retour au déploiement précédent et conserver les données du journal. Les étapes restent à réaliser.

## Vérifications de l’existant

- Tests locaux `admin-trial`, `support-monitoring`, `support-monitoring-sql` et `resend-webhook` exécutés avec le chargeur TypeScript du dépôt. 24 réussites, aucun échec.
- `npm run lint -w @okado/web-app` réussi avec quatre avertissements préexistants hors facturation.
- `npx tsc --noEmit -p apps/web-app/tsconfig.json` et `npm run build -w @okado/web-app` réussis.
- Ces contrôles portent sur l’existant. Aucun scénario Stripe de bout en bout n’a été exécuté et aucun correctif applicatif n’est livré à ce stade.
