# Stripe Billing dans Okado — rapport de finalisation

Suivi de l’[issue #1007](https://github.com/Znybnl/growth/issues/1007) et de la [PR #1008](https://github.com/Znybnl/growth/pull/1008).

État de préparation au 16 décembre 2026. Le propriétaire confirme avoir exécuté les deux migrations Supabase et configuré Stripe Tax, le code produit, les événements webhook et la variable Vercel. Aucun changement de production n’a été réalisé par l’agent ; aucun merge, déploiement, paiement réel ou rejeu n’a eu lieu.

## Conclusion

**Mise en production bloquée au préflight.** Le Quality Gate #1601 a réussi sur le SHA autorisé `1675c325e7d031ff870f0fb00d56c075e86c4a9f`, et le Quality Gate #1602 a réussi sur la tête actuelle de la PR, `82073bca09cd7c13fe9b472b7eaa650a8dca1dac`. Toutefois, l’autorisation fixe le SHA `1675c32…` alors que la tête a avancé par un commit documentaire sur `AGENTS.md`. La condition SHA exacte n’est donc pas satisfaite. `main` n’a pas avancé depuis la base observée `146e7ed3e8fca771f01c84174d22b218556242d7`.

La branche existante a été poussée avec l’autorisation du propriétaire ; les deux SHA ont des contrôles distants verts et la prévisualisation Vercel reste sans promotion en production. La présente mise à jour documentaire constitue un nouveau commit sur la même PR ; son SHA devra passer le Quality Gate et devra être explicitement autorisé avant tout merge.

Même après un Quality Gate vert, la mise en production dépendra de contrôles du propriétaire. Des objets de schéma sont visibles via l’API Supabase de Production, mais l’historique des migrations, les permissions RLS exactes et la possibilité de restauration n’ont pas pu être confirmés en lecture seule.

## Préflight de mise en production — 16 décembre 2026

Cette vérification est un **arrêt avant merge et déploiement**, conformément aux conditions de l’autorisation. Aucun abonnement, droit marchand, commission, webhook ou configuration de Production n’a été modifié.

### Résultats confirmés

- Le SHA explicitement autorisé `1675c325e7d031ff870f0fb00d56c075e86c4a9f` a un Quality Gate vert (#1601). La tête observée avant cette mise à jour documentaire est `82073bca09cd7c13fe9b472b7eaa650a8dca1dac`, avec un Quality Gate vert (#1602). Son unique différence depuis le SHA autorisé est le fichier `AGENTS.md`. Il ne s’agit pas du SHA final demandé ; aucun merge n’est autorisé par le contrôle conditionnel actuel.
- `origin/main` et la base de fusion sont `146e7ed3e8fca771f01c84174d22b218556242d7`. Aucun changement incompatible de `main` n’a été observé.
- Vercel Production contient `STRIPE_CHECKOUT_TAX_ENABLED` avec la valeur `true`. La valeur a été contrôlée sans exposer de secrets. Le projet Vercel est lié au dépôt GitHub `Znybnl/growth` et les déploiements Production récents proviennent de `main`. Les paramètres consultables ne révèlent pas explicitement le réglage de déclenchement automatique ; il reste à confirmer dans le projet Vercel avant merge.
- Le dernier déploiement Production sain observé est `dpl_Fd7STY9cE5wkF8M4Af9X8rD4UoZN`, état `READY`, sur `main` à `146e7ed3e8fca771f01c84174d22b218556242d7`. Il constitue la cible applicative de retour arrière si nécessaire ; les migrations et registres doivent être conservés.
- En lecture seule, l’API Supabase a répondu pour les tables, colonnes et fonctions des deux migrations. Cela confirme la présence de plusieurs objets, mais pas leur inscription dans l’historique ni les droits effectifs dans les catalogues PostgreSQL.
- Le fichier `.env.local` du workspace principal fournit une URL Supabase correspondant à Production et une clé de service pour les lectures REST. Il ne contient pas d’URL PostgreSQL Production ; la CLI Supabase et `pg_dump` ne sont pas installés. La relation `supabase_migrations.schema_migrations` n’existe pas sur la cible interrogée. L’absence de cette relation ne permet pas de conclure que les migrations n’ont pas été appliquées ; le propriétaire confirme les avoir exécutées.
- Le propriétaire indique qu’une sauvegarde automatique Supabase est disponible. La date de son point de restauration et sa procédure de restauration n’ont pas pu être vérifiées faute d’accès au tableau de bord de sauvegarde ou à l’API de gestion.
- L’API Vercel n’a pas fourni les secrets Stripe déchiffrés ; aucun secret n’a été affiché. La destination et les livraisons Stripe n’ont pas pu être vérifiées indépendamment : aucun connecteur Stripe en lecture seule n’est disponible dans cette session et l’initialisation de l’outil d’interface a échoué. Les 14 événements configurés sont donc déclarés par le propriétaire, pas confirmés par cette vérification.

### Contrôles non exécutés

- `check:supabase` n’a pas été exécuté contre Production. Le script appelle `consume_public_rate_limit` avec une clé persistante temporaire et réclame puis libère un verrou de participation sur une campagne réelle ; une interruption peut laisser une écriture résiduelle. Ce n’est donc pas un contrôle sans effet en Production.
- `smoke:security` n’a pas été exécuté contre Production. Il ouvre une session avec le compte marchand configuré et envoie des requêtes POST, PATCH et DELETE ; aucun serveur ni backend isolé de test n’a été établi pour cette exécution.
- Aucun contrôle SQL des politiques RLS, rôles et privilèges sur les tables/fonctions ajoutées n’a pu être effectué sans accès PostgreSQL direct. Les requêtes REST et le document OpenAPI ne prouvent pas ces permissions.

### Cokot’ Chicken Bar — lecture seule

- L’enregistrement Okado correspond aux identifiants client et abonnement communiqués par le propriétaire. Le statut local est `trialing`; la date de fin d’essai et l’échéance enregistrée sont le 18 décembre 2026 à 21:16:34 UTC. La même échéance est présente sur l’enregistrement du titulaire de facturation.
- La fiche marchand affiche `stripe_synced_at` nul et `stripe_sync_version` égal à 0. Le workspace associé ne contient pas les identifiants client/abonnement, le statut Stripe ni l’échéance. Le moyen de paiement et les montants de facture Stripe ne sont pas présents dans la fiche locale.
- Le registre Supabase ne contient aucun événement pour l’abonnement ; aucune commission n’est enregistrée pour cet abonnement. Cela ne permet pas de vérifier les livraisons côté Stripe ni de confirmer le montant de la prochaine facture de 20 € HT + 4 € de TVA = 24 € TTC. Le propriétaire a observé ce montant dans Stripe.
- Aucune resynchronisation ou modification de droit n’a été faite. La divergence du workspace doit être comparée avec les données Stripe avant de proposer une intervention.

### Décision de livraison

Le préflight est bloqué par quatre contrôles critiques incomplets : SHA différent de celui autorisé ; historique des migrations et permissions RLS non vérifiables ; date/restauration de sauvegarde non vérifiables ; destination et livraisons Stripe non vérifiables. La cohérence du workspace de Cokot’ est également à examiner. La livraison reste non mergée et non déployée. Obtenir une autorisation actualisée qui nomme le SHA final, puis terminer les contrôles avec accès SQL/Supabase et Stripe en lecture seule avant de réévaluer le merge.

## Corrections réalisées dans le candidat local

### Reprise bornée du rapprochement quotidien

Le cron traite les établissements par ancienneté de tentative, puis par identifiant en cas d’égalité. Sur les 20 places d’une exécution, jusqu’à 4 sont utilisées pour reprendre des erreurs transitoires du premier passage, après les premières tentatives. Chaque établissement sélectionné dispose d’un seul nouvel essai. Les places libres servent à traiter les établissements suivants. Un établissement différé conserve son rang.

La reprise utilise le délai demandé par Stripe jusqu’à 5 secondes, ou un délai de 250 à 500 ms lorsqu’aucune indication exploitable n’est disponible. Elle commence dans les quatre premières minutes de l’exécution. L’empreinte de tentative quotidienne et la révision de facturation protègent une exécution concurrente ou une réponse perdue après validation de l’écriture. Une revendication dont le résultat est incertain attend le passage suivant si elle est déjà enregistrée.

Les journaux Vercel contiennent l’événement `stripe_reconcile_failure`, la phase, la catégorie d’erreur, le numéro de tentative et l’indication de reprise. Après une éventuelle livraison, comparer en lecture seule l’âge des dernières synchronisations réussies et les catégories d’erreur sur plusieurs passages du cron. Les scénarios de perte de réponse et de concurrence se vérifient avec des données synthétiques. Le retour arrière applicatif consiste à rétablir le code du cron précédent. Le rapprochement utilise le schéma et la configuration Stripe existants.

### Registres et télémétrie

Les routes /api/admin/merchants/[merchantId]/billing-sync et /api/internal/stripe-billing figurent dans le registre fermé de télémétrie. Les routes conservent leurs modèles de chemin sans identifiant de marchand, paramètre de requête ou valeur personnelle. Le registre de couverture analytique des pages reste inchangé. Le cron Stripe est conservé dans les vérifications exhaustives des tâches planifiées.

La nouvelle route /api/admin/stripe-billing/review/[eventId] figure également dans le registre fermé. Les tests de télémétrie vérifient le registre complet, les chemins sensibles et l’absence d’attributs arbitraires. La déclaration ne collecte aucun corps webhook, secret, coordonnée de facturation ou identifiant Stripe brut.

### Assiette d’affiliation

Le calcul s’effectue à partir de la facture actuelle récupérée dans Stripe, de toutes ses pages de lignes et des paiements qui lui sont affectés. Les lignes éligibles sont identifiées par identifiant de tarif Stripe, jamais par libellé. Par défaut, le seul tarif éligible est STRIPE_PRICE_ID_MONTHLY. Les tarifs récurrents supplémentaires doivent être explicitement autorisés par STRIPE_AFFILIATE_ELIGIBLE_PRICES, sous forme de tableau JSON d’identifiants price_*. Une ligne annexe reste exclue même si elle utilise le même produit Stripe.

Pour les lignes d’abonnement autorisées, le calcul retient le montant hors taxes après remises de ligne. Les taxes inclusives sont retirées. Les prestations annexes sont exclues. Toutes les lignes sont néanmoins rapprochées du total HT de la facture pour détecter les incohérences. La devise, le mode Stripe, le prix récurrent, le produit et l’abonnement sont contrôlés.

Une assiette positive n’est acceptée que si la facture est réglée intégralement par un paiement Stripe unique rapproché, dans la même devise et le même mode. Les factures d’essai à 0 € restent sans commission. Les crédits client, le paiement hors bande, les paiements partiels ou multiples, les proratas, les écarts de total, les taxes ou remises ambigües et les autres incohérences sont mis en revue. Aucun TTC n’est utilisé en remplacement d’un HT absent.

Les montants des comptes d’affiliation sont rendus par devise, sans conversion. Les champs historiques numériques restent limités à l’EUR pour éviter une somme de centimes de devises différentes. Aucune commission historique n’a été relue pour recalcul ni modifiée.

Les règles #677 restent en place, dont l’affiliation au compte marchand, le taux individuel, la fenêtre d’éligibilité de douze mois à partir du premier paiement éligible et la reprise dans la fenêtre initiale. La modification ne touche pas aux inversions après remboursements ou avoirs, y compris partiels, ni aux commissions déjà versées.

Quand l’assiette est incertaine, le registre Stripe conserve un motif explicite. La nouvelle action réservée à l’administrateur récupère l’événement depuis Stripe et ne peut remettre en file qu’un événement invoice.paid présent à l’état de revue avec un motif d’affiliation autorisé. Une fonction SQL privée bascule l’événement en reprise et écrit une trace d’audit atomiquement. Aucun montant ne peut être fourni par l’appelant. La reprise immédiate est complétée par la file persistante et sa tâche de récupération après interruption.

### Séparation des modes Stripe

Le mode de la clé Stripe est contrôlé à l’initialisation du client et avant l’écriture du registre webhook. En Vercel Production, seules les clés live sont permises. Hors Production, une clé live est refusée. Une clé de test exige un stockage Supabase sur loopback. Elle est refusée sur Vercel Preview et face à toute base distante. Les prolongations d’essai et les traitements de webhook appliquent aussi cette vérification avant leurs écritures.

Le projet Vercel Preview observé reçoit actuellement l’URL et le rôle de service de Supabase de production. Il ne constitue donc pas un environnement isolé pour un checkout de test. La garde de mode bloque l’utilisation de Stripe test avec cette base. La recette Stripe Sandbox utilise exclusivement le stockage local synthétique du script de répétition.

### Migrations

La migration déjà présente dans la PR est supabase/migrations/20261215090000_stripe_billing_reliability.sql. Cette révision ajoute supabase/migrations/20261216090000_stripe_affiliate_review.sql. Cette dernière crée un journal privé et une fonction de mise en reprise. Le rôle service_role est seul à pouvoir lire ou insérer dans le journal et exécuter la fonction. Les rôles public, anon et authenticated n’ont ni accès ni exécution. Le retour arrière de cette migration supprime la fonction et le journal après export de l’audit. Il conserve le registre des événements Stripe.

Les tests PostgreSQL embarqués vérifient les permissions, l’idempotence, le passage de revue en reprise et le comportement de la migration. Ils ne constituent pas une vérification du schéma de production.

## Isolation des tests et limites d’environnement

Le propriétaire a confirmé qu’Okado utilise une seule base Supabase de production et n’a aucun projet distant de répétition. Aucun projet supplémentaire n’a été créé. Les variables locales OKADO_REHEARSAL_SUPABASE_* trouvées dans le fichier privé .env.local ne prouvent pas l’existence d’un autre projet. Leur origine n’est pas établie. Leur hôte ne se résout pas depuis ce poste. Elles ont été considérées comme une configuration obsolète ou non vérifiable et n’ont pas été utilisées pour un checkout ni une écriture.

La référence de projet attendue pour Supabase Production correspond à la documentation du dépôt. Une requête de schéma en lecture seule n’a pas abouti. L’état de production des migrations 20261215090000 et 20261216090000, des fonctions et des politiques RLS reste inconnu. Aucune donnée ni configuration n’a été modifiée.

La stratégie de test documente un compte E2E autorisé pour les essais applicatifs. Aucun marqueur général de marchand de test n’a été trouvé pour l’affiliation, les notifications, les tâches planifiées et les agrégats commerciaux. Ce compte n’est pas autorisé pour une recette Stripe avec la base de production, et son usage ne doit pas créer de paiement ni de commission réelle.

| Cas d’isolation | Classement |
| --- | --- |
| Stripe Sandbox avec l’URL Supabase Production | Bloqué par garde technique et non utilisé. |
| Checkout Stripe Sandbox avec stockage local synthétique | Autorisé pour la répétition locale. |
| Compte E2E de Production utilisé pour un paiement Stripe réel | Bloqué sans approbation explicite. |
| Exclusion universelle des comptes de test des statistiques et communications | Absente et hors périmètre de cette PR, à traiter séparément avant d’utiliser ces comptes pour une recette financière. |

## Résultats de vérification

### Preuves déjà validées sur le SHA précédent

Le propriétaire a confirmé les résultats précédemment obtenus du parcours Checkout hébergé Stripe en mode test. Un marchand français sans numéro de TVA a fourni un nom juridique et une adresse. Stripe a conservé ses coordonnées. Après l’essai, la facture affichait 20 € HT, 4 € de TVA et 24 € TTC. La facture à 0 € ne créait aucune commission. Les webhooks signés synchronisaient l’état et les dates. Le rejeu conservait une seule commission de test. Mon compte et Supervision affichaient les informations attendues.

Cette recette utilisait le stockage local synthétique. Elle ne prouvait pas les écritures sur Supabase distant, les envois Brevo ni PostHog. Elle n’est pas une preuve d’exécution du nouveau SHA.

Le Quality Gate GitHub a réussi ses quatre jobs pour le SHA de code `bd88e8c5ec2fbc703afc445052e4e2c41be5f965` dans l’exécution [#1600](https://github.com/Znybnl/growth/actions/runs/49678427053). Le build et les smoke tests sur serveur compilé, les audits de dépendances, la télémétrie fermée et la couverture analytique ont réussi. Les parcours visuels à 1280 px, mobile, Noël, Halloween et affiliation ont également réussi. Le commit documentaire qui met à jour ce rapport déclenche un contrôle complet sur le SHA final de la PR; le résultat de ce contrôle est consigné dans la PR.

### Preuves locales sur le candidat

- Stripe Billing et SQL privé, 31 tests réussis.
- Affiliation et migration, 20 tests réussis.
- Télémétrie opérationnelle, 14 tests réussis, dont le registre fermé des routes API.
- Couverture analytique des routes, 2 tests réussis.
- Consentement analytics dans les deux applications, 14 tests réussis. Confidentialité et minimisation des événements produit, 1 test réussi.
- Notifications de gains, 41 tests réussis.
- Rappels de gains, 19 tests réussis.
- TypeScript, npx tsc --noEmit -p apps/web-app/tsconfig.json, réussi.
- Lint Web, réussi avec quatre avertissements préexistants dans les formulaires de connexion et de localisation.
- Vérification source et encodage, réussie.
- Audit des dépendances de production et de développement, réussis sans vulnérabilité signalée.
- Le premier audit distant a signalé semver 6.3.1 et 7.8.4/7.8.5, vulnérables selon l’avis npm courant. Le verrou package-lock.json est maintenant limité aux correctifs 6.3.2 et 7.8.6. Les audits production et complet, les 12 tests de politique d’audit et les comparaisons de cache npm restauré/vierge passent sans exception de vulnérabilité.
- Playwright de l’action administrative de revue, 2 tests réussis à 390 px et 1280 px. La requête est appelée une fois et aucune sortie horizontale n’est constatée. Les captures à 1280 × 720 et 1280 × 600 ont été inspectées.
- Le script Stripe d’essai de l’assiette a réussi dans le Sandbox avec un tarif récurrent remisé et une ligne annexe. Il a retenu 1 000 centimes sur un total HT de 1 500 centimes. Les objets créés étaient isolés en mode test et le script les a annulés ou archivés. Ce contrôle teste le calcul sur l’API Stripe, pas le parcours hébergé Checkout.
- Le build local a échoué avec ENOSPC pendant l’écriture du cache Webpack. Le cache partiel a été supprimé dans le worktree isolé. Le build distant et les deux smoke tests sur le serveur compilé ont ensuite réussi dans le job source du Quality Gate #1600.
- L’exécution distante [#1599](https://github.com/Znybnl/growth/actions/runs/49677585282) a échoué uniquement à l’étape d’audit de dépendances après la détection des versions de semver vulnérables. Le verrou corrigé a été audité sans exception; le Quality Gate #1600 a ensuite réussi 4 jobs sur 4 sur le SHA de code.
- Le contrôle optionnel de configuration OTLP s’est arrêté faute de sa configuration privée locale. Aucune clé PostHog personnelle n’a été fournie et aucune requête ni capture PostHog n’a été effectuée. Ce contrôle n’est pas un job du Quality Gate.

Les autres parcours Okado n’ont pas tous été rejoués localement. Les jobs visuels, analytiques, Web et landing du Quality Gate distant couvrent les régressions correspondantes. Le dernier parcours Checkout a utilisé le stockage local synthétique; aucun test n’a écrit dans Supabase Production ni appelé Brevo ou PostHog.

## Configuration et événements Stripe

Stripe Tax, l’immatriculation française et le comportement exclusif en production ont été configurés par le propriétaire. Aucun réglage Stripe de production n’a été touché. Aucun taux de TVA ni montant TTC n’est codé dans l’application.

La variable serveur STRIPE_CHECKOUT_TAX_ENABLED n’est actuellement pas présente dans l’environnement Vercel Production observé. La variable est absente aussi de Preview. La création de Checkout sans activation omet les paramètres fiscaux. Avec la valeur exacte true, la session demande l’adresse, permet la collecte facultative du numéro fiscal, recueille le nom d’entreprise via Stripe Checkout et met à jour adresse et nom du client Stripe. Le numéro de TVA n’est pas obligatoire.

### État et préparation manuelle du Sandbox Stripe

La lecture en mode test a confirmé un tarif actif de 20 EUR par mois, un siège fiscal en France, une immatriculation FR active et le comportement fiscal par défaut exclusif. Initialement, le prix avait tax_behavior non spécifié et héritait du défaut exclusif. Le produit n’avait pas de tax_code explicite et héritait du code par défaut txcd_10202000, décrit par Stripe comme un logiciel téléchargeable à usage personnel. Après confirmation du propriétaire le 16 décembre 2026, le seul produit rattaché au prix de test a reçu le code txcd_10103001, Software as a Service (SaaS) - business use. Une nouvelle lecture Stripe a confirmé le code et l’absence de changement du prix. Aucun produit ou paramètre de Production n’a été modifié.

Dans le Dashboard Stripe, basculer explicitement sur le Sandbox de test et vérifier le compte en mode test avant toute manipulation.

1. Dans Paramètres fiscaux du Sandbox, confirmer le siège français, l’immatriculation française active et le comportement par défaut exclusif.
2. Dans Catalogue de produits en mode test, ouvrir le produit associé au tarif mensuel de test et confirmer que son code est txcd_10103001. Le propriétaire a validé cette classification pour le SaaS Okado destiné exclusivement aux professionnels.
3. Sélectionner le prix de test récurrent actif à 20 EUR par mois. Son comportement reste non spécifié sur le prix et hérite du défaut exclusif du compte test. Ne pas changer le montant ni le prix utilisé pour la recette.
4. Utiliser uniquement une adresse française et un nom juridique fictifs. Laisser le numéro de TVA vide. Vérifier qu’aucun objet, tarif ou client sélectionné n’est en mode live.
5. Après confirmation du code produit et du tarif de test, depuis la racine du dépôt, lancer le script qui ouvre le véritable endpoint de l’application et le Checkout hébergé par Stripe, avec stockage local synthétique.

       node apps/web-app/scripts/stripe-checkout-rehearsal/run.mjs <fichier-env-privé-de-test>

Le fichier privé ne doit contenir que les variables Stripe de test nécessaires au script. Le script refuse une clé live et un prix non conforme. Il lance Stripe CLI, fait le Checkout hébergé, reçoit les webhooks signés, termine l’essai sur l’abonnement synthétique, contrôle les montants, Supervision, Mon compte et l’unicité de commission, puis nettoie ses objets de test. Vérifier le nettoyage si le processus est interrompu. Il n’utilise pas Supabase distant.

Le 16 décembre, le parcours complet a été exécuté sur le candidat local de cette PR avec STRIPE_CHECKOUT_TAX_ENABLED=true. Stripe a conservé le nom et l’adresse du client français, sans identifiant fiscal. La facture après fin de l’essai de test était de 2 000 centimes HT, 400 de taxe et 2 400 TTC. L’essai a généré une facture à zéro sans commission. Le statut est passé à actif avec sa date de période synchronisée. Cinq événements webhook signés ont reçu HTTP 200. La commission calculée était de 800 centimes pour un taux de test de 40 %. Le rejeu a conservé une commission unique. Mon compte et Supervision ont affiché les valeurs attendues. Le script s’est terminé sans erreur de nettoyage. La suite automatisée vérifie aussi que STRIPE_CHECKOUT_TAX_ENABLED=false omet les paramètres fiscaux et que true ajoute les paramètres requis. Ne jamais diriger le Sandbox vers Supabase Production.

Après cette configuration du code fiscal, le script d’essai de l’assiette a aussi confirmé qu’une remise de 50 % sur l’abonnement et une ligne annexe de 500 centimes produisent une assiette de 1 000 centimes, alors que le total HT de la facture est de 1 500 centimes.

Stripe précise que les codes produit pilotent la détermination des taxes et que les produits sans code individuel héritent du code par défaut. La liste canonique et les descriptions sont dans le [catalogue officiel des Product Tax Codes](https://docs.stripe.com/tax/tax-codes). La sélection du code reste une décision de classification du produit et n’est pas appliquée par cette PR.

Comme Stripe Tax est déjà correctement configuré en Production, la première version de code publiée ne doit pas démarrer avec la collecte fiscale désactivée. La séquence false puis true introduirait une fenêtre où une nouvelle session pourrait ne pas demander de taxe. La séquence recommandée est une variable Production réglée sur true avant la compilation de production du SHA validé, puis le déploiement après la migration. Les variables Preview restent sans clé live et ne servent pas à la recette Stripe.

Vérifier sur la destination webhook existante, sans la modifier pendant cette préparation, le mode live, le secret de signature associé et les événements suivants.

- checkout.session.completed
- customer.subscription.created
- customer.subscription.updated
- customer.subscription.deleted
- customer.subscription.trial_will_end
- customer.subscription.paused
- customer.subscription.resumed
- invoice.paid
- invoice.payment_failed
- invoice.payment_action_required
- invoice.finalization_failed
- charge.refunded
- refund.created
- credit_note.created

La version API du SDK attendue par le code est 2026-06-24.dahlia. Conserver la destination existante et son secret lors du déploiement. La sélection des événements ne doit être changée qu’après vérification de la liste existante et disponibilité de la route. Le portail client n’a pas été modifié. Vérifier manuellement dans Stripe ses réglages d’adresse, de nom, de moyen de paiement, d’identifiants fiscaux et de résiliation.

## Checklist de production, à exécuter après approbation explicite

### 1. Sauvegarde et cible Supabase — propriétaire

**Prérequis** — Ouvrir le projet de Production identifié dans le dossier et vérifier sa référence. Le propriétaire confirme que les migrations `20261215090000_stripe_billing_reliability.sql` et `20261216090000_stripe_affiliate_review.sql` ont déjà été exécutées. Ne pas les rejouer. Le propriétaire confirme qu’une sauvegarde automatique existe ; vérifier son horodatage et sa restaurabilité dans le tableau de bord avant livraison.

**Action** — Vérifier l’historique avec la vue de migrations du tableau de bord Supabase ou la CLI configurée sur la base de Production. La relation `supabase_migrations.schema_migrations` n’existait pas lors du contrôle de cette cible ; une erreur sur cette relation ne prouve ni l’absence ni la réussite d’une migration. Ne pas répéter cette requête ni relancer les migrations déjà déclarées exécutées. Contrôler ensuite dans les catalogues PostgreSQL les tables, colonnes, fonctions, politiques RLS et privilèges attendus par les deux fichiers versionnés. Le contrôle REST seul ne remplace pas cette vérification.

**Réussite** — Les migrations prévues sont confirmées dans l’historique, les nouvelles tables existent, public, anon et authenticated sont refusés, et service_role possède uniquement les droits attendus. L’application actuellement en production continue de fonctionner avec le schéma étendu.

**Arrêt et retour arrière** — Arrêter en cas de version inattendue, erreur SQL, permission trop large, sauvegarde non restaurable ou incompatibilité avec le code actif. Garder les ajouts de schéma en place lors d’un rollback applicatif. Ne lancer aucun rollback SQL destructif avant export et autorisation.

### 2. Vérification Vercel et préparation fiscale — propriétaire

**Prérequis** — Quality Gate distant vert pour le SHA final. Aucune promotion de Preview en Production. Le projet observé est lié au dépôt GitHub et ses déploiements Production proviennent de `main`. Vérifier dans les paramètres Vercel si le merge déclenchera le déploiement automatique avant de merger ; les outils en lecture disponibles n’exposent pas ce réglage.

**Action** — Le propriétaire a configuré `STRIPE_CHECKOUT_TAX_ENABLED=true` en Production ; cette valeur a été confirmée sans afficher les secrets. Vérifier que le déploiement construit reprend ce snapshot avant le build qui servira le code. Vérifier les noms et la portée des autres variables Stripe et du cron sans révéler leurs valeurs. Si d’autres tarifs récurrents doivent ouvrir droit à commission, renseigner `STRIPE_AFFILIATE_ELIGIBLE_PRICES` avec leurs identifiants Stripe exacts en JSON. Sinon, le prix mensuel configuré reste seul éligible.

**Réussite** — Les clés live ne sont utilisées qu’en Production, la variable fiscale vaut true dans le snapshot du prochain build Production, les variables Preview ne permettent aucun accès Stripe de test à la base Production et le cron Stripe demeure planifié à 05 h UTC.

**Arrêt et retour arrière** — Ne pas lancer le build ou le merge si le contrôle de migration Supabase a échoué, si la variable fiscale est absente du build, si Preview peut exécuter Stripe live, ou si le déclenchement de production automatique n’est pas maîtrisé. Le retrait d’une variable Vercel nécessite un nouveau build pour affecter le runtime et ne doit pas être utilisé pour basculer temporairement vers un Checkout sans taxe.

### 3. Préparation de la destination Stripe — propriétaire

**Prérequis** — Schéma contrôlé et destination existante identifiée. Le propriétaire indique que la destination webhook existante a été mise à jour à 14 événements. Cette préparation demeure une lecture seule avant la mise en service ; vérifier la liste et les livraisons sans reconfigurer la destination.

**Action** — Relever le mode live, la version de destination, le secret associé et la liste des événements. Ne rien modifier pendant cette préparation. Comparer les sélections aux 14 événements ci-dessus. Ne supprimer aucun événement d’affiliation. Prévoir d’ajouter un événement manquant seulement après mise en service de la route.

**Réussite** — Avant livraison, la destination et sa liste sont documentées sans changement. Après livraison, les nouvelles réceptions apparaissent dans le registre. Supervision distingue la réception du résultat métier et affiche les anomalies.

**Arrêt et retour arrière** — Ne pas rejouer en masse. Examiner tout événement antérieur au déploiement et le registre de commissions avant une éventuelle reprise. Une facture payée avant le changement ne doit pas produire une nouvelle commission par rejeu historique.

### 4. Mise en service et vérification — propriétaire après validation

**Prérequis** — Approbation de la PR et autorisation explicite de merge et déploiement, sauvegarde confirmée, migrations vérifiées et configuration Production prête.

**Action** — Livrer exactement le SHA validé sur main. Contrôler le SHA du déploiement, le statut Ready, la route webhook et la tâche cron. Garder la destination Stripe existante active pendant la bascule de l’alias Vercel. Stripe conserve la reprise des erreurs temporaires. Examiner ensuite les livraisons couvrant la fenêtre de bascule et les événements reçus par le code précédent. Comparer au registre et aux commissions avant tout rejeu. Une ancienne réponse 2xx ne prouve pas le traitement métier. Ne reprendre un événement ancien qu’après approbation explicite et confirmation qu’il ne créera pas une commission historique.

Après disponibilité de la route, comparer de nouveau la sélection Stripe aux 14 événements attendus. Ajouter les événements manquants si nécessaire. Vérifier que les livraisons temporaires en 5xx sont reprises une par une par Stripe et que le registre montre leur résultat métier.

Inspecter les journaux de Supervision, Mon compte et la cohérence entre titulaire de facturation, établissements et workspace en lecture seule.

**Cokot’ Chicken Bar** — Rechercher le marchand depuis l’administration en utilisant les références privées déjà communiquées au propriétaire. Comparer en lecture seule le titulaire, l’établissement, le workspace, le client et l’abonnement. Vérifier le statut, l’essai, la prochaine échéance, le moyen de paiement réellement connu, ainsi que les montants fournis par Stripe. La prochaine facture attendue précédemment observée est de 20 € HT, 4 € de TVA et 24 € TTC. Ne pas ouvrir Checkout, modifier l’abonnement, resynchroniser, prolonger l’essai, changer les droits ou déclencher un paiement sans autorisation distincte.

**Compte E2E** — Le compte documenté pour les tests applicatifs peut servir à des vérifications en lecture seule après le déploiement. Ne pas y lancer Stripe Sandbox avec Supabase Production. Aucune recette financière ou commission réelle n’est autorisée dans cette procédure.

**Réussite** — Les dates et statuts locaux reflètent Stripe, les événements sont classés avec leur résultat métier, aucune commission n’apparaît sur une facture à zéro, et les éléments de supervision ne montrent pas d’association inconnue.

**Arrêt et retour arrière** — En cas d’association incohérente, d’événement non traité, de date divergente ou de commission inattendue, suspendre toute reprise manuelle et conserver les registres. Le retour applicatif conserve le schéma étendu. Ne retirer les migrations qu’après export des journaux, absence d’événements en reprise et validation explicite.

## Risques résiduels

- Le schéma distant, les droits RLS et la restauration n’ont pas été confirmés. Cette vérification est indispensable avant production.
- La prévisualisation Vercel reçoit des variables Supabase de Production. La garde applicative bloque les opérations Stripe de test sur une base distante, mais la Preview ne constitue pas un environnement de recette complet.
- Les comptes dédiés aux tests applicatifs n’ont pas de marqueur global excluant tous leurs effets commerciaux. Ils ne doivent pas recevoir de flux Stripe financier dans la base de production.
- Une reprise de webhook historique peut créer une commission nouvelle si l’événement n’est pas déjà couvert par le registre et l’historique. Aucun rejeu d’événement de production n’est prévu. Comparer l’heure de paiement, les événements et les commissions avant toute décision.
- Les notifications Brevo utilisent leur registre persistant avec clé de déduplication et mécanisme de reprise. PostHog respecte le consentement et reste non bloquant. La capture analytique d’un webhook sans contexte de consentement est ignorée. Une interruption entre la clôture du registre Stripe et le lancement d’un effet facultatif peut laisser cet effet absent, sans doublon de commission. Ce cas ne transforme pas la réussite financière en échec.
- Une commission dans une devise autre que l’EUR est affichée séparément et n’est pas convertie. Aucun taux de conversion n’est appliqué.
- La réussite du build local est à revalider dans le Quality Gate distant, l’espace disque local ayant été insuffisant.

## Retour arrière

Le retour applicatif est prioritaire. Garder les migrations étendues afin que les journaux d’événements, les audits et les synchronisations déjà enregistrées restent disponibles. Arrêter la tâche Stripe seulement si les écritures ou associations sont incohérentes et après autorisation. Préserver la destination webhook pour que Stripe puisse reprendre les événements temporaires. Ne pas supprimer les tables ou registres automatiquement. Les scripts de rollback versionnés sont destructifs pour leurs propres données et exigent export vérifié, analyse des reprises en attente et autorisation explicite du propriétaire.
