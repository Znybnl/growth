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

Le traitement refuse désormais une assiette inconnue ou incohérente. Pour une facture payée non nulle, il utilise `total_excluding_tax`, qui inclut les réductions de facture et exclut les taxes. Il exige un total TTC cohérent avec le montant payé. Une absence de total HT, un règlement partiel ou des valeurs incohérentes produisent un événement « À vérifier » dans Supervision avec le code `affiliate_base_unavailable`. Aucun montant de remplacement n’est utilisé. La reprise automatique ne tranche pas ce cas. Examiner la facture, les paiements et la décision d’éligibilité avant toute résolution manuelle.

Le contrôle constitue une suspension de sécurité. Le taux, la durée, la fenêtre du premier paiement et l’unicité par facture restent ceux de la fonction SQL `record_affiliate_paid_invoice_677`. Les remboursements et avoirs, même partiels, annulent intégralement les commissions non payées. Les commissions déjà versées restent inchangées. Aucun historique n’est recalculé.

### Proposition soumise au propriétaire

Les règles approuvées #677 et la carte marchande portent sur les abonnements payés pendant la période d’éligibilité. La gestion administrative affiche « Montant HT ». Les documents ne définissent pas la répartition des remises et paiements entre lignes hétérogènes, ni les règlements par crédit ou hors bande. Le total HT de facture peut contenir des lignes étrangères à l’abonnement. Le contrôle actuel ne garantit pas leur exclusion.

Proposition pour les prochaines factures après validation commerciale

1. Identifier les lignes d’abonnement éligibles par produit et prix autorisés, parcourir toutes les pages Stripe et contrôler le titulaire et la devise.
2. Prendre le montant HT net des remises de ligne et de la part de remise globale attribuée à chaque ligne. Utiliser les montants Stripe et vérifier la somme avec le total HT. Exclure les autres lignes et traiter séparément proratas, crédits et avoirs selon la décision du propriétaire.
3. Vérifier les paiements réellement réglés et leur affectation à la facture. Pour un règlement complet simple de 20 € HT + 4 € de TVA, retenir 20 €. Pour une remise ramenant le HT à 10 €, retenir 10 € après règlement complet. Une facture à 0 € ne produit aucune commission. En cas de règlement partiel, crédit client, paiement hors bande ou allocation ambiguë, suspendre et afficher le motif.
4. Appliquer le taux et la durée existants à l’assiette validée, en centimes et avec l’arrondi SQL existant. Conserver l’unicité de facture et la protection contre les inversions. Ne pas modifier les commissions passées.

Décisions à valider avant activation de la sélection par ligne et de l’allocation des paiements. **Recommandation** approuver les seuls abonnements Okado éligibles et garder les cas ambigus en revue manuelle. Toute règle de prorata ou de récupération de commissions payées reste une décision séparée.

Référence technique [Stripe, objet Invoice](https://docs.stripe.com/api/invoices/object?api-version=2024-10-28.acacia) et [lignes de facture](https://docs.stripe.com/api/invoice-line-item/object?api-version=2025-06-30.basil).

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

## Recette fiscale et environnement de test

Le propriétaire a confirmé l’immatriculation française et le comportement exclusif en production, ainsi que l’affichage 20 € HT + 4 € de TVA sur la prochaine facture de Cokot’ Chicken Bar. Ces informations proviennent du propriétaire. Aucun réglage de production n’a été modifié pendant cette intervention.

La lecture de la clé de test disponible a confirmé un tarif actif de 2 000 centimes EUR par mois, un siège renseigné, Stripe Tax actif, une immatriculation FR active et un comportement exclusif par défaut. Le tarif a un comportement non spécifié et hérite du défaut. Confirmer ces paramètres dans le sandbox avant la recette. Le nom juridique et le numéro fiscal restent facultatifs.

Le projet Supabase de répétition configuré est distinct du projet de production et le rôle JWT correspond à sa référence. Son nom DNS ne se résout pas depuis ce poste. Les tests de parcours utilisent donc un stockage local synthétique. La validation de bout en bout sur un Supabase de répétition accessible reste à réaliser.

Instructions manuelles dans le sandbox Stripe

1. Dans le sélecteur de mode, choisir le sandbox de test. Vérifier dans Stripe Tax le siège et l’immatriculation française active, le code fiscal du produit et le comportement exclusif. Créer ou sélectionner un prix récurrent mensuel EUR de 20 € HT. Vérifier que le prix est bien de test.
2. Configurer un Supabase de répétition accessible avec la migration candidate, et un webhook Stripe de test vers une URL de test isolée ou Stripe CLI vers le serveur local. Renseigner les clés de test côté serveur, le prix de test et le secret de signature de cette destination. Désactiver les intégrations externes de production.
3. Démarrer l’application avec `STRIPE_CHECKOUT_TAX_ENABLED=true`. Créer deux comptes synthétiques, activer le parrainage de l’un et inscrire l’autre avec son code. Depuis Mon compte, ouvrir le vrai Checkout, saisir une adresse française et le nom juridique, laisser le numéro fiscal vide. Utiliser une carte de test Stripe.
4. Contrôler 20 € HT, 4 € de TVA, 24 € TTC après essai et 0 € dû immédiatement. Vérifier les coordonnées du client dans Stripe, le statut d’essai, ses dates et l’absence de commission sur la facture à zéro.
5. Dans ce sandbox uniquement, avancer une horloge compatible ou terminer l’essai du seul abonnement synthétique. Vérifier la facture payée, les webhooks signés et leurs statuts, la synchronisation du titulaire et du workspace, les montants et dates dans Supervision et Mon compte, puis une seule commission de 20 € HT multipliés par le taux configuré. Rejouer le même événement de test et vérifier l’absence de doublon.
6. Annuler l’abonnement synthétique et supprimer le client de test après contrôle. Vérifier les traces de test et le nettoyage du stockage isolé. Ne jamais utiliser un client, un prix ou une clé de production.

Références [Stripe Tax](https://docs.stripe.com/tax), [horloges de test](https://docs.stripe.com/billing/testing/test-clocks/simulate-subscriptions).

## Ordre de livraison en production

Toute opération de production reste soumise à l’autorisation explicite de Pierre-Henri BRUNELLE.

1. Faire valider le SHA de la PR et les contrôles CI. Identifier une sauvegarde Supabase horodatée selon `docs/BACKUP_RESTORE.md`. Relever l’heure UTC de début de la fenêtre de livraison et l’état de la destination Stripe existante.
2. Vérifier le projet Supabase cible et appliquer `supabase/migrations/20261215090000_stripe_billing_reliability.sql` selon le runbook. La migration étend le schéma et ne recalcule aucune commission. Vérifier les tables privées, RLS, refus anon/authenticated et droits service_role, fonctions et colonnes. Exécuter les contrôles Supabase et sécurité adaptés à la cible autorisée. Arrêter la livraison si un contrôle échoue.
3. Préparer sur Vercel les variables serveur `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID_MONTHLY`, `STRIPE_WEBHOOK_SECRET`, `CRON_SECRET`. Vérifier leur environnement et la destination de signature sans afficher les valeurs. Garder `STRIPE_CHECKOUT_TAX_ENABLED=false` pour la première livraison du code. Les abonnements existants ne sont pas modifiés par cette variable.
4. Après validation du propriétaire, merger et déployer le SHA validé sur Vercel. Vérifier le SHA servi et la route webhook. La tâche Vercel appelle `/api/internal/stripe-billing` à 05 h UTC avec le secret cron. Vérifier sa configuration et son premier résultat. Aucun appel manuel de production sans autorisation.
5. Faire vérifier par le propriétaire la destination `/api/webhooks/stripe`, sa version et la liste des 14 événements ci-dessus. Conserver le secret de la destination existante si elle est conservée. Activer les événements manquants après disponibilité du code. Examiner dans Stripe les livraisons de toute la fenêtre depuis l’étape 1. Pour les événements manquants ou acquittés par l’ancien code, prévoir une vérification puis un rejeu ciblé autorisé par le propriétaire. Contrôler les factures et commissions existantes avant tout rejeu. La réconciliation quotidienne actualise les abonnements et ne recrée pas automatiquement les commissions manquantes.
6. Contrôler Supervision et Mon compte en lecture, les associations et les états de traitement. Traiter les événements « À vérifier » avec leur motif. Après validation distincte, activer `STRIPE_CHECKOUT_TAX_ENABLED=true` dans Vercel et redéployer la configuration. Les réglages fiscaux et abonnements Stripe de production déjà configurés restent sous contrôle du propriétaire. Aucun paiement réel de vérification.
7. Consigner le SHA, l’heure, la sauvegarde, le déploiement et les contrôles. En cas d’incident revenir au déploiement applicatif précédent et arrêter le cron concerné. Conserver le schéma étendu si possible. Le script de rollback SQL supprime les registres et nécessite sauvegarde et autorisation explicite. Le rollback applicatif ne restaure aucune donnée déjà synchronisée.

### Retour arrière

Revenir d’abord au déploiement applicatif précédent et arrêter la tâche Stripe. Conserver le schéma étendu si possible. Pour retirer le schéma, exporter et conserver les registres d’événements, d’opérations d’essai, d’actions administratives et d’inversions d’affiliation dans un emplacement sécurisé. Le script `supabase/rollback/20261215090000_stripe_billing_reliability.sql` supprime ces données et les nouvelles colonnes. Son exécution en production nécessite une validation explicite. Contrôler ensuite le schéma et les anciens parcours. Un retour applicatif seul ne restaure aucune donnée déjà synchronisée.

## Vérification de Cokot’ Chicken Bar

Après déploiement autorisé, retrouver le marchand dans l’administration. Comparer les identifiants client et abonnement avec Stripe en lecture seule. Vérifier le statut, les dates d’essai, l’échéance, la résiliation, la dernière facture et son montant payé. Dans Supervision, filtrer par marchand ou identifiant Stripe et examiner le résultat métier, les tentatives et les dates. Vérifier séparément les livraisons dans Stripe. Une facture à zéro ne prouve aucun encaissement. Si les données locales divergent, demander la validation du propriétaire avant d’utiliser la resynchronisation administrative. Elle ne modifie pas l’abonnement Stripe. Aucun paiement, prolongement d’essai ou rejeu de production n’est nécessaire pour ce contrôle.

## Vérifications réalisées

- Le [Quality gate initial](https://github.com/Znybnl/growth/actions/runs/49626303024) a échoué sur le registre fermé de télémétrie. Les deux routes sont désormais classées dans `operational-api-routes.ts`. Les chemins dynamiques restent des modèles, sans identifiant ni query string. Les tests de couverture analytique des pages passent sans modification du registre de pages.
- `npm run test:operational-telemetry -w @okado/web-app` et `npm run test:analytics-routes -w @okado/web-app` réussissent. Les tests contrôlent aussi les chemins sensibles et les paramètres privés.
- Les tests de configuration des tâches de notification et de rappel incluent le cron Stripe dans leur liste exhaustive. Les suites `test:gain-notifications` et `test:reward-reminders` réussissent.
- `npm run test:stripe-billing -w @okado/web-app` réussit avec 26 tests. Les contrôles couvrent l’accès aux routes, les baux, les conflits, les reprises, les doublons, les refus d’association, les inversions et les montants HT. Le SQL est testé sur PostgreSQL embarqué avec rollback et rôles privés.
- `npm run test:affiliates -w @okado/web-app` vérifie les règles et la migration d’affiliation. Les fixtures ont été alignées sur les données de paiement explicites. Le retour de paiement transmet désormais la présence du moyen de paiement lorsqu’elle est connue.
- Le navigateur Playwright a exécuté le vrai endpoint Checkout et le Checkout hébergé Stripe en mode test. Le marchand français a renseigné le nom juridique et l’adresse sans numéro de TVA. Stripe a conservé les coordonnées. L’essai a produit une facture à zéro, sans commission. Après la fin anticipée de l’essai de test, la facture payée affichait 2 000 centimes HT, 400 de TVA et 2 400 TTC. Le statut est devenu actif, avec échéance renseignée. Les webhooks signés ont été reçus en HTTP 200. Un rejeu a conservé une seule commission de 800 centimes pour un taux de test de 40 %. Mon compte et Supervision ont affiché les données attendues.
- Commande du parcours manuel `node apps/web-app/scripts/stripe-checkout-rehearsal/run.mjs <fichier-env-privé-de-test>`. Le fichier fourni contient la clé et le prix Stripe de test. Utiliser un checkout Git isolé sans fichier `.env*` dans `apps/web-app`, installer Chromium Playwright et Stripe CLI. Le script refuse les clés live et les prix non conformes. Il démarre Next localement, un stockage simulé sur loopback et Stripe CLI. Les données de facturation et d’affiliation du stockage sont synthétiques. Le script annule et supprime ses seuls objets Stripe de test. Contrôler le nettoyage si le script est interrompu brutalement.
- Cette recette ne valide pas les écritures sur Supabase distant, les envois Brevo ni PostHog. Le rejeu du même événement ne répète pas les tentatives analytiques ou Brevo dans les tests automatisés. La capture produit respecte le consentement et un webhook sans consentement ne l’envoie pas. Des événements Stripe distincts restent des événements distincts. La livraison des notifications annexes après une interruption reste au mieux un effort et doit être vérifiée dans leurs registres.
- `npx tsc --noEmit -p apps/web-app/tsconfig.json`, `npm run verify:source` et `npm run lint:web` réussissent. Le lint conserve quatre avertissements préexistants. Le build et les smoke tests sont contrôlés par le Quality gate de la PR. Les autres parcours sont couverts par les jobs web, landing et navigateur de la CI.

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
