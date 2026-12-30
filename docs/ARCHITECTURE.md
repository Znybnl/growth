# Architecture — Okado

## Fondations des scopes clients — #1022

La migration additive `20261219170000_customer_scope_foundation_1022.sql` introduit les scopes et leurs associations historisées aux établissements, sans créer de mapping ni contact. Les FK composites imposent le même workspace et une contrainte d'exclusion interdit les périodes d'association qui se chevauchent pour un établissement. Les tables sont privées et ne constituent pas une autorisation applicative : aucun adaptateur de production ni accès CRM n'est ajouté. Prérequis, contrôles RLS/grants et retour arrière : [livraison des scopes](releases/customer-scopes-1022.md).

## Permissions marchandes — #1019

La session relit les adhésions et sites associés, vérifie le statut, le rôle et la cohérence du workspace, et ne crée aucun droit propriétaire par défaut. Le sélecteur peut présenter les sites associés de plusieurs workspaces ; les données et opérations restent limitées au workspace sélectionné. Les fonctions privées de notifications de gains exigent également une association explicite, y compris pour owner/admin. La migration est additive et ne réécrit pas les données. [Diagnostic, préflight et retour arrière](releases/issue-1019-merchant-permissions.md).

## Formulaire de contact marchand — #813

La page authentifiée `/contact` envoie objet et message à une route serveur.
Après vérification de la session, de l'origine et d'une limite par utilisateur
dans le mécanisme Supabase existant, cette route transmet un e-mail texte via
Resend à `contact@okado.app`. L'expéditeur utilise la configuration serveur
Okado ; `Reply-To` est l'adresse du compte authentifié. La requête porte un
identifiant d'envoi réutilisé lors d'une reprise pour éviter les doublons chez
le fournisseur. Aucun historique de demandes ni contenu de message n'est
enregistré dans la base de l'application.

## Mesures opérationnelles — #710

Le fournisseur OpenTelemetry installé au démarrage observe les spans HTTP
racines de Next.js. Aucun span brut ni événement de trace n’est exporté : un
processeur produit un enregistrement fermé et nettoyé, via le pipeline de logs
existant. Les étapes Auth/données utilisent la même sortie avec un nom fixe.
Le contexte HTTP interne évite de compter les pré-rendus de build et tâches
hors requête comme des visites. Les API métier, permissions, réponses et corps
de webhook ne sont pas modifiés. L’export est géré après réponse ou attaché au
cycle de la fonction, avec file et délais bornés. Les comptages restent des
requêtes observées côté serveur, pas des utilisateurs ; le CDN et les actions
locales au navigateur ne sont pas couverts. Voir [configuration et limites](OBSERVABILITY.md).

Ce document décrit l'architecture utile à la maintenance du produit. Il privilégie une compréhension simple plutôt qu'une description exhaustive du code.

### Dégradé du fond de jeu — #992

Les campagnes conservent leurs colonnes de fond historiques (`background_mode`, `background_color`, `background_image_url`) pour rester compatibles avec le schéma et les lecteurs existants. Un dégradé utilisateur (deux couleurs et une direction validées) est enregistré dans `campaign_local_settings.backgroundGradient` ; la lecture ne l'active que si le mode historique vaut `color`. Les éditeurs, aperçus et pages publiques utilisent un rendu CSS linéaire partagé, sans fichier image généré ni migration. Les valeurs sont normalisées côté serveur avant persistance.

## Vue d'ensemble

```text
okado.app / www.okado.app  →  site marketing
app.okado.app              →  SaaS marchand et parcours publics de jeu
                                  ↓
                         Supabase (auth, données, fichiers)
                                  ↓
                    Resend (e-mails) · Stripe (paiement)
                                  ↓
                              Vercel (déploiement)
```

## Applications et domaines

| Élément | Rôle | Déploiement |
|---|---|---|
| `apps/landing-page` | Site marketing public | `okado.app` et `www.okado.app` |
| `apps/web-app` | SaaS marchand, pages de jeu, retrait et API | `app.okado.app` |
| Supabase | Authentification, base de données, stockage | Service géré externe |
| Vercel | Hébergement et déploiement des deux applications | Production |

## Environnements

- **Local** : développement et vérification avant livraison.
- **Production** : environnement accessible aux marchands et joueurs.
- Il n'y a pas de préproduction séparée. La prévisualisation d'un jeu est un parcours produit de test, isolé des données de production ; elle ne remplace pas une préproduction technique.

## Authentification et récupération du mot de passe

La connexion marchand utilise Supabase Auth et les cookies de session SSR existants.
La récupération est traitée par des routes serveur dédiées sous /api/auth/recovery.
Le lien e-mail Supabase transporte TokenHash dans le fragment du navigateur ;
le fragment est retiré de l'historique avant toute requête. Le nouveau mot de passe
n'est accepté qu'après vérification Supabase du jeton de récupération ou avec la
session de récupération vérifiée qui en résulte. L'adresse e-mail est hachée dans
la clé du rate limiter existant. Le jeton et le mot de passe ne sont pas transmis
aux analytics ; la page de définition du nouveau mot de passe en est exclue. Seule
la demande initiale peut émettre un événement générique après consentement.

Le modèle HTML livré dans apps/web-app/emails/password-recovery.html doit être
copié dans le modèle Recovery de Supabase et les redirections exactes doivent être
autorisées dans Auth. Cette opération de tableau de bord n'est pas automatisée par
le dépôt. Aucun environnement de préproduction n'est défini ; toute configuration
de production et tout envoi de validation restent soumis à l'autorisation du propriétaire.

## Données et accès

### Coût de lot non renseigné — #609 phase5

Le champ numérique historique reste compatible avec les RPC et les KPI existants.
L’indication facultative `prizeSettings[id].estimatedUnitCostKnown=false` utilise
le JSON `campaign_local_settings` déjà sauvegardé atomiquement avec les lots.
Lecture de configuration, éditeurs wizard/classique, copies et bibliothèque
propagent ce marqueur. Son absence ne transforme jamais un ancien zéro en inconnu.
Le nouveau budget utilise cette distinction, sans migration ni réécriture
historique des coûts/statistiques ; la valeur numérique0 reste le support
technique d’un nouveau coût non renseigné, pas une estimation complète annoncée.

### Indicateurs communs — #498

La RPC privée get_campaign_metric_counts fournit les agrégats communs à overview/summary.
get_merchant_metric_details apporte opt-ins et attentes par lot sans charger les contacts ;
get_platform_operational_metrics agrège Pilotage en base. La vue privée security_invoker
campaign_effective_redemptions lit la date effective et la preuve historique admissible,
sans réécrire de lead. Un trigger renseigne/annule redeemed_at dans la même mutation
que le statut, y compris pour l'ancien chemin marchand. Les retraits caisse/forcés restent
transactionnels, via leurs RPC privées avec contrôles inchangés ; le chemin forcé direct
à plusieurs requêtes est retiré. Le total des retraits conserve les lignes dont la date
est inconnue, tandis que les répartitions ne les inventent pas. Les RPC/vues sont service_role
uniquement ; les handlers conservent l'authentification, le périmètre établissement et le PIN.

record_marketing_click conserve un identifiant stable d'action et de clic ; sa clé unique
par jeu/événement rend une reprise idempotente. Le endpoint public valide action/type et
ne permet ni association arbitraire à un contact ni événement game_played. Les anciens
clients sans métadonnées restent compatibles, avec clic non attribué. Les lectures de
liste/repli utilisent une pagination ordonnée avec total exact, pas la longueur d'une page.
Contrat, limites, migration et retour arrière : [livraison #498](releases/consistent-metrics-498.md).

### Comptage des participations — #496

Complément #638 : le clic existant reçoit une capacité HMAC courte, qui permet à la route de préparation de rattacher l’événement enregistré à la session exacte. La RPC privée `create_draw_session_with_marketing` enveloppe la transaction de tirage existante ; le contexte est figé sur les événements métier, puis lu par la vue privée `campaign_participation_marketing` sans modifier les compteurs canoniques. Le réglage de campagne référence une acceptation versionnée dans `google_click_warning_acceptances`, validée par trigger. [Migration, contrôles et rollback](releases/2026-10-23-google-click-638.md).

Complément [#981](https://github.com/Znybnl/growth/issues/981). Le cookie de comptage de la campagne transporte un UUID signé, HttpOnly et valable six heures. L’UUID est copié dans les métadonnées des événements et dans la session de jeu. La validation appelle une RPC réservée à service_role qui crée la fiche et l’événement dans la même transaction, une seule fois par campagne et visite. Une fiche en attente est visible parmi les contacts et exclue des participations. La finalisation reprend la fiche et la preuve du formulaire. Le cycle de conservation et l’effacement restent ceux de la table des contacts. Les indicateurs lisent la vue privée de clics comptabilisés qui dédoublonne les clics Google par campagne, bouton et visite. Le journal garde chaque clic et sa preuve de jeu.

La migration corrective #981 utilise aussi le `sessionId` conservé sur les anciens clics Google pour recalculer leur total par campagne et bouton. Les ouvertures récentes sont dédoublonnées par `visitId`. Les anciennes ouvertures ont déjà été limitées par le cookie de six heures. L’export fourni ne donne pas de moyen d’identifier plusieurs ouvertures historiques enregistrées depuis des navigateurs ou appareils différents.

Appliquer la migration avant le code. En cas de retour arrière applicatif, conserver le schéma étendu, les fiches et les événements. L’ancienne application reste compatible avec les signatures historiques et reprend son parcours de collecte lors de la finalisation. Vérifier la migration avec les tests PostgreSQL isolés, puis contrôler la cible autorisée conformément au runbook avant tout déploiement.

La vue privée `campaign_participations` (security_invoker, SELECT service_role uniquement) dédoublonne les événements `game_played` et les contacts historiques finalisés par identité de session, puis de lead quand le lien manque. La date retenue est la première preuve de jeu, pas la date ultérieure du formulaire. Il n'y a ni nouvelle collecte de données personnelles ni réécriture historique. Les archives et durées de conservation existantes sont inchangées.

La roue enregistre déjà l'événement côté serveur dans sa transaction de préparation. Le ticket appelle `/api/public/draw/played` au premier grattage avec une capacité HMAC courte délivrée seulement pour une vraie session. La RPC privée verrouille la session et enregistre l'événement au plus une fois, sans gain, stock, contact ou e-mail. Une capacité de preview est d'un autre type et ne peut pas être réutilisée. L'API d'événements arbitraires refuse toujours `game_played`.

Les RPC overview et summary gardent leurs signatures : `games_count` devient le comptage commun de participations, `leads_count` reste le nombre de contacts. Les jours des graphiques sont explicitement UTC, avec bornes calendaires et agrégation en base (pas de plafond REST à 1 000 lignes). Migration, limites réseau/historique et rollback : [livraison #496](releases/participation-metrics-496.md).

- Le marchand est responsable de traitement pour les données de ses contacts. Okado est sous-traitant technique pour la plateforme.
- Les données d'un établissement ne doivent jamais être accessibles par un autre marchand sans autorisation explicite.
- Seul Pierre-Henri BRUNELLE détient les accès aux sauvegardes Supabase/Vercel et aux secrets de production.
- Les secrets restent exclusivement dans les variables d'environnement ; ils ne sont jamais inscrits dans le dépôt, les Issues, les PR ou les logs.

## Frontières fonctionnelles à préserver

- Les parcours publics (jeu, QR de retrait, prévisualisation) ne donnent pas accès à l'espace marchand.
- Un QR de diffusion, un QR de retrait et un QR de prévisualisation ont des usages distincts.
- La prévisualisation est explicitement identifiée et n'affecte ni stock ni indicateurs de production.
- Le retrait exige le PIN marchand ; un retrait forcé exige en plus un motif journalisé.

## Déploiement et retour arrière

- Les changements sont vérifiés localement puis publiés depuis `main` après validation explicite du propriétaire.
- Vercel déploie la production. En cas de régression, le rollback Vercel vers le dernier déploiement sain est prioritaire ; le correctif est analysé ensuite.
- Toute migration Supabase doit suivre les règles de `AGENTS.md` et posséder un plan de retour arrière.

## Notifications de gains (Issues #473, #484 et #928)

### Contrainte d'exploitation approuvée

Décision du propriétaire du 6 octobre 2026 : les notifications doivent réutiliser l'envoi d'e-mails existant (Resend et sa configuration serveur), sans imposer un forfait Vercel supérieur ni un nouveau fournisseur. Aucun changement d'abonnement ou service payant supplémentaire sans accord explicite préalable. Cette contrainte s'applique aux choix de planification comme aux envois ; ne pas confondre le fournisseur d'e-mails avec le mécanisme qui déclenche une synthèse.

Le prénom et le nom sont lus dans le lead lors de la préparation et copiés uniquement dans le job/payload privé ; les événements et logs restent non nominatifs. Les snapshots préparés demeurent stables pendant les reprises et suivent l’expurgation existante. Les anciens snapshots sans nom restent lisibles. Le lien de préférences contrôle la session et l’accès au site, sélectionne cet établissement via le cookie existant, puis ouvre Mon compte sans modifier les options.

Le trigger d’insertion sur les **leads réels** enregistre un événement durable par utilisateur/site/canal activé et autorisé. La préférence source est globale par utilisateur ; l’outbox et chaque e-mail restent spécifiques au site où le gain a été remporté. La clé des événements inclut le canal afin que le même lead puisse être traité séparément pour l’immédiat et chacune des synthèses. Ajouter un canal ne recrée aucun événement historique ; désélectionner un canal supprime ses événements et annule ses jobs non transmis sur tous les sites sans toucher aux autres canaux. Aucune requête réseau dans ce trigger ; aucune modification de la table de prévisualisation. Les API de finalisation réelle appellent un worker dans `after()` (Next.js 16), sans nouvelle attente d’e-mail dans la réponse joueur. Le cron protégé récupère les interruptions et prépare les synthèses closes.

La table `merchant_gain_notification_user_preferences` est la source de vérité d’une préférence globale par utilisateur ; elle a RLS activée, sans accès anon/authenticated. L’ancienne table `merchant_gain_notification_preferences` reste une projection de compatibilité et de conservation des clés étrangères de l’outbox ; sa RPC conserve la compatibilité avec l’ancienne version de l’application. Les tables `merchant_gain_notification_events` et `merchant_gain_notification_jobs` restent cloisonnées par utilisateur/site/canal et sans accès anon/authenticated. La migration #928 fusionne l’union des canaux activés par utilisateur et projette la valeur aux établissements actuellement autorisés ; elle ne réinjecte aucun gain historique. Seules les routes serveur authentifiées utilisent la service role, avec contrôle multisite et origine des mutations ; les RPC privées revérifient les droits. Une lease transactionnelle et une clé Resend stable par job protègent les reprises. Le nom du site et le fuseau sont figés à la préparation, puis le HTML/texte/objet/expéditeur exacts avant l’envoi, pour conserver le payload même à travers les déploiements. Les parties contiennent au plus 40 gains, sans tronquer la période. Les détails, le payload et l’adresse sont effacés du job après acceptation ou annulation, et à l’effacement d’une participation concernée. Les événements sont supprimés par cascade avec le lead.

La RPC serveur `get_merchant_gain_notification_digest_context` fournit uniquement aux synthèses le nombre de retraits dont `redeemed_at` est dans la fenêtre du job (indépendamment de la date de gain) et les stocks des campagnes actives du même établissement. Elle est `SECURITY DEFINER`, restreinte à `service_role`, et ne retourne aucune donnée personnelle. Le KPI et les stocks sont inclus dans le payload e-mail immuable au même titre que les lignes de gains. La migration complémentaire est `20261007110000_gain_notification_digest_context_484.sql` ; son retrait supprime uniquement cette RPC.

Le propriétaire valide un passage quotidien le matin à horaire indicatif, sans garantie de 9 h. Le cron de synthèses est `0 8 * * *` (08:00 UTC, 09:00 en hiver / 10:00 en été en France, déclenchement indicatif). L'alerte immédiate utilise Resend après la réponse joueur, sans attendre un cron. Une route indépendante `/api/internal/gain-notifications/recovery`, à `15 3 * * *`, reprend les envois interrompus/échoués avant la fenêtre de sécurité de 23 h ; aucune purge ni tâche fréquente. La maintenance historique garde sa planification, mais ne travaille que si `MAINTENANCE_ENABLED=true`, désactivé par défaut : configurer `CRON_SECRET` pour les notifications ne doit pas activer les purges. Le seuil SQL de 9 h locale exclut la nouvelle période du matin lors de la reprise nocturne pour les sites français ; les périodes anciennes éligibles peuvent être rattrapées. Hors de France, l'éligibilité locale peut reporter une période au passage suivant. Chaque passage traite au plus 200 jobs, avec budget de 240 s et rythme de 600 ms ; une saturation est signalée, les parties non tentées restent persistées. Le dispatcher n’envoie que lorsque `VERCEL_ENV=production` et `MERCHANT_GAIN_NOTIFICATIONS_ENABLED=true`. Le drapeau est désactivé par défaut ; la migration SQL, la configuration et la validation des e-mails précèdent l’activation. Une acceptation fournisseur n’est pas une preuve de réception dans la boîte mail. Procédure et limites : [release #473](releases/issue-473-merchant-gain-notifications.md).

## À ne pas supposer

### Relances d’expiration — #304

Réglage partagé au workspace, RPC privées service_role et autorisation des membres/propriétaires côté serveur. Outbox distincte et unique par gain, leases de job/worker, payload exact persistant pour les reprises et clé Resend stable ; contrôle d’éligibilité/préférence/version avant transmission. Un cron Vercel quotidien dédié (`0 8 * * *`) appelle la route protégée avec le `CRON_SECRET` existant. Il ne partage pas le budget de la fonction des synthèses : leurs crons et dispatchers sont inchangés. La même configuration Resend et `MERCHANT_GAIN_NOTIFICATIONS_ORIGIN` sont utilisées ; aucun Vault/pg_cron/pg_net à configurer. L’éligibilité porte sur le jour civil local J−N, sans rattrapage des jours passés ni promesse de 9 h locale. Le marqueur SQL privé `reward_reminder_schedule_version` empêche le nouveau worker d’envoyer sur l’ancien schéma horaire. L’opt-in est la case du compte ; `REWARD_REMINDERS_ENABLED=false` est un arrêt serveur facultatif, pas un prérequis d’activation. Reprises courtes dans le même budget, borne 23 h préservée. Journal non nominatif, payload expurgé après acceptation/annulation/arrêt et suppression par cascade à l’effacement du gain. Le modèle initial et son suivi restent indépendants. [Configuration et rollback](releases/reward-expiry-reminders-304.md).

### Supervision administrative — #491

La RPC privée `get_support_monitoring` réalise recherche, jointures, comptages et pagination en base, avec paramètres liés et liste fixe de sources. Seul `service_role` peut l’exécuter ; page et DAL revérifient l’administrateur. Les lectures des quatre sources et du sélecteur sont parallèles ; une panne partielle reste visible et n’annule pas les autres lectures. Aucun payload de webhook, snapshot de gain ou payload d’e-mail n’est renvoyé. Les passages programmés et de reprise enregistrent désormais un résultat global non nominatif dans `business_logs`, attendu avant la réponse HTTP, sans changer la planification ou le worker. Un échec de journalisation ne transforme pas un envoi accepté en échec/reprise. Les anciens passages ne sont pas inventés ni reconstitués.

### Reprise des événements Brevo — #816

Les routes métier enregistrent et tentent l’événement après la réponse. Le ledger `brevo_event_deliveries` conserve le jalon et ses propriétés autorisées, l’utilisateur marchand associé, le statut, le compteur de tentatives, la prochaine reprise et des codes d’erreur fermés ; l’adresse est relue depuis `merchant_users` au moment d’une reprise, jamais copiée dans le ledger ou les logs. La référence utilisateur et la référence marchand suppriment les événements par cascade à l’effacement du compte correspondant.

Un cron Vercel dédié, quotidien à 03:30 UTC, appelle `/api/internal/brevo-events/retry` avec `CRON_SECRET`. Une RPC `service_role` ne réclame qu’un événement dû à la fois (`FOR UPDATE SKIP LOCKED`). Les réponses Brevo 429/5xx et les pannes de lecture du contact planifient une reprise espacée, limitée à cinq tentatives ; les erreurs permanentes, les délais réseau sans réponse et un traitement interrompu sont placés en `needs_review`, sans renvoi automatique. L’envoi conserve l’horodatage d’origine et la clé de déduplication locale. L’API Brevo ne fournit pas ici de clé d’idempotence confirmée : les retries de réponse 5xx peuvent donc exceptionnellement produire un événement dupliqué si Brevo l’a accepté avant l’erreur.

La route planifiée écrit un résumé global non nominatif dans `business_logs`. La page Supervision utilise une RPC `service_role` distincte et affiche les états d’attente, reprise et intervention, sans révéler l’e-mail, la propriété d’événement ou la clé brute. L’envoi direct initial reste indépendant du worker : aucune erreur Brevo n’est propagée aux inscriptions ou mutations Okado.

Les automatisations Brevo portent les délais et les branches conditionnelles. L’application envoie les jalons à leur transition et actualise, au même moment, des attributs de contact représentant l’état courant de l’essai, de l’abonnement, de l’onboarding, des jeux publiés/brouillons et des compteurs persistés. Brevo réévalue ces attributs après ses délais ; l’application n’a pas de cron de séquence ni de scan périodique des comptes. Les neuf attributs personnalisés ont été créés et vérifiés dans le compte Brevo le 19 novembre 2026. La synchronisation applicative reste désactivée par défaut ; effectuer d’abord le rattrapage ponctuel des contacts existants et configurer `BREVO_SEQUENCE_STATE_ATTRIBUTES_ENABLED=true` au déploiement contrôlé.

Les workflows Brevo utilisent le jalon `okado_trial_started`, les jalons de publication et les attributs d’état mis à jour par l’application. Leur contenu et leurs délais se modifient dans Brevo sans changer une planification applicative. L’application transmet les dates fixes de l’essai et l’état d’abonnement courant ; l’automation doit calculer ses délais depuis les dates et s’arrêter sur les transitions d’état pertinentes, sans s’appuyer sur un booléen d’essai qui deviendrait périmé à l’échéance. Les envois basés sur une échéance à 10 h locale doivent être validés avec le fuseau effectif utilisé par l’automation Brevo ; si l’automation n’applique que le fuseau du compte, le comportement ne répond pas à une exigence par contact. Les événements liés à une participation client, au bilan J+5 et à la variante d’échéance avec activité restent suspendus : les sources actuelles ne distinguent pas les essais internes des clients.

- Les règles RLS, les schémas Supabase et les API font foi dans le code et les migrations ; ils doivent être inspectés avant toute modification de données ou d'autorisation.
- Une nouvelle intégration externe, un nouveau sous-traitant ou un nouveau transfert de données exige une analyse avant implémentation.

## Lectures des écrans marchands — #500

Les écrans de consultation utilisent un snapshot SQL privé sans images ni configuration complète ; les métriques canoniques #498 restent la source de calcul. La déduplication React est limitée au rendu courant et à une clé d'établissement. Les alertes navigation/Accueil partagent un fournisseur client réinitialisé au changement de compte/site et un agrégat service_role. Les profils multi-sites restent bornés à l'adhésion vérifiée, lus par lots paginés. Voir [analyse, migration et retour arrière](releases/2026-10-14-page-performance-500.md). Aucun changement de région sans confirmation de la région primaire Supabase.


## Affiliation du compte — #677

`affiliate_accounts.workspace_id` porte le programme ; un index unique partiel
impose une seule fiche canonique par workspace. Les anciennes fiches/codes restent
comme alias via `canonical_account_id`, sans réécriture des factures ou montants.
Les attributions possèdent les deux workspace_id : unicité du filleul et interdiction
d’auto-parrainage entre sites. Des triggers de compatibilité dérivent ces champs
pour les écritures de la version applicative précédente pendant le déploiement.

Le listing administratif lit les propriétaires/adhésions/workspaces et propose
les comptes sans fiche comme désactivés. L’activation, réservée à la plateforme,
crée la fiche si nécessaire. Aucune création n’est conditionnée à une visite de
Mon compte. La carte active est fournie côté serveur aux seuls rôles owner/admin,
avec le même périmètre quel que soit le site sélectionné. Les lectures sont paginées.
La RPC privée `record_affiliate_paid_invoice_677` verrouille l’attribution et
crée la commission/fixe la fenêtre dans une même transaction. Le statut canceled
n’empêche pas une nouvelle facture payée pendant la fenêtre initiale. La clé
unique de facture empêche les doubles commissions. [Livraison et rollback](releases/2026-10-28-affiliate-accounts-677.md).

## Lectures de contexte et navigation marchande — #743

Les profils sont joints aux lectures utilisateur et associations de sites existantes,
avec adhésion active et pagination des associations. Le contexte reste limité à la
requête ; aucun cache partagé de session ou de droits n’est ajouté. Les lots sont
filtrés directement par la propriété de leur campagne, en parallèle des agrégats.
Auth et calculs métier sont conservés. Voir [mesures et limites](releases/2026-11-05-merchant-page-loading-743.md).

La navigation partage les preuves de périmètre Fidélité et la lecture du pilote entre capacités dans le même rendu serveur React (#1138). Chaque capacité conserve son flag et son contrôle de rôle. Les preuves sont relues à la requête suivante et les RPC sensibles répètent leurs vérifications en base.

## Facturation Stripe

La synchronisation et la livraison sont décrites dans le [rapport Stripe Billing](STRIPE_BILLING_IMPLEMENTATION.md).


### Reprise du parcours public — #1026

Le cookie de visite signé, propre à la campagne et valable six heures, permet de reprendre un contact avant jeu encore en attente et un clic Google enregistré pour la même action. La réponse est privée et non mise en cache ; elle ne repose sur aucun identifiant de visite non signé fourni par le navigateur. Le clic est réémis sous forme de capacité courte après vérification serveur. La collecte vérifie le délai de participation par e-mail sous le verrou existant de campagne ; la vérification à la finalisation reste en place.

Pour les nouveaux contacts avant jeu, `lead_created` est enregistré à la validation du formulaire et rattaché ensuite à la session sans second événement. Les contacts créés après jeu gardent leur événement à la finalisation ; les événements historiques ne sont pas réécrits. Les participations restent comptées selon #496. La migration `20261219160000_resume_participation_1026.sql` est annulable avec son script dans `supabase/rollback/` ; les événements déjà créés restent en place lors du retour arrière. Après rollback, la finalisation ultérieure d’un contact déjà capturé peut produire un second événement de création ; identifier et rapprocher ces doublons avant toute exploitation chronologique.
