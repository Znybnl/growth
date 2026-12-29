# Données et conservation — dossier de validation #508

État au 18 octobre 2026. Ce document distingue les traitements observés, les
critères proposés et les preuves encore nécessaires. Il ne certifie ni les
contrats fournisseurs ni la conformité de l'offre dans un pays.

Le propriétaire a autorisé la préparation des corrections de consentement et
des textes contractuels. Leur publication, la signature des contrats et toute
activation de suppression en production restent des opérations distinctes.

## Traitements et conservation par finalité

| Finalité / données | Responsable et base à documenter | Durée ou critère à retenir | État et action concrète |
| --- | --- | --- | --- |
| Compte marchand : coordonnées professionnelles, accès et établissements | Okado ; contrat pour le cocontractant personne physique, intérêt légitime pour les utilisateurs de la société cliente | Relation contractuelle et assistance ; isoler ensuite les seules preuves nécessaires aux obligations et réclamations | Pas de purge générale de compte démontrée. Préparer chaque fin de contrat selon la procédure ci-dessous. |
| Factures et pièces comptables françaises | Okado ; obligation légale | 10 ans à compter de la clôture de l'exercice concerné | Concerne les pièces comptables, pas tous les profils ni les joueurs. Vérifier l'archivage comptable hors du seul portail Stripe. |
| Participation : identifiants, coordonnées si nécessaires, événements | Marchand ; base déterminée pour son jeu et information préalable | Durée nécessaire au jeu, puis conservation restreinte des seules preuves justifiées | L'ancien SQL applique 3 ans / 5 ans depuis `created_at`, sans distinction de finalité. Ce mécanisme n'est pas une politique validée pour tous les jeux. |
| Gain et retrait : dates, conditions, coordonnées, preuves | Marchand ; gestion du jeu/gain et défense des droits selon la situation | Jusqu'au traitement des gains encore valables ; conserver ensuite uniquement les preuves nécessaires aux réclamations pendant une durée justifiée | Définir le point de départ par événement pertinent et le sort des gains sans expiration avant toute évolution SQL. Ne pas les effacer par simple ancienneté. |
| Prospection du marchand auprès des joueurs | Marchand ; consentement distinct selon le parcours applicable | Fin de cet usage au retrait/opposition ; repère CNIL de 3 ans depuis la collecte ou le dernier contact venant du prospect, à adapter au contexte | Une participation n'est pas un consentement. La table `leads` ne prouve pas une synchronisation des effacements vers tous les exports/fournisseurs. |
| Relation Okado avec les utilisateurs marchands dans Brevo | Okado ; distinguer service, information professionnelle et prospection | Besoin de relation ; pour les prospects, examiner le repère CNIL de 3 ans et le dernier contact venant de la personne ; conserver séparément les oppositions nécessaires | À l'inscription, information visible sur la séquence professionnelle de démarrage et moyen d'opposition. `brevo.ts` synchronise les utilisateurs et émet les jalons marchands avec déduplication. Après création des attributs dans Brevo et activation explicite de `BREVO_SEQUENCE_STATE_ATTRIBUTES_ENABLED`, les contacts peuvent aussi recevoir les dates d'essai, l'état courant d'abonnement, l'onboarding, les jeux publiés/brouillons et les compteurs persistés agrégés au workspace. Les participations et retraits sont hors prévisualisation, mais ne distinguent pas un test interne d'une action client : suspendre les messages qui affirment qu'un client a participé. Les données événementielles excluent les joueurs, lots, PIN, paiements, texte libre et identifiants de session. Les automations et les règles d'opposition doivent être vérifiées dans Brevo avant activation. |
| Mesure PostHog cookieless d'acquisition : pages autorisées, CTA/démos et début/fin d'inscription (#862, décision propriétaire du 28 novembre) | Okado ; le propriétaire confirme que le juridique valide l’usage de la fonctionnalité PostHog cookieless ; aucune identification au compte ni profil personne | Pas de stockage navigateur ; l'identifiant cookieless du fournisseur est temporaire. Durée réelle des événements à confirmer dans le projet 212872 | Flux `cookieless_mode=always`, `person_profiles=never`, indépendant du choix de cookies. Routes/événements allowlistés, UTM courts validés et domaines référents connus uniquement ; pas d'URL complète, de coordonnées, de joueurs ou de texte libre dans les propriétés d'événement. Pour calculer l'identifiant temporaire, PostHog traite côté serveur la date du jour, l'adresse IP, l'agent utilisateur et le nom d'hôte de la requête. PostHog exige le réglage « Enable cookieless tracking » dans 212872 EU ; son état reste à vérifier avant mise en service. Les volumes sont des événements, pas des personnes uniques ni un funnel stable inter-domaines/jours. |
| Mesure PostHog identifiée avec e-mail du profil marchand (#592, accord propriétaire du 18 octobre) | Okado ; consentement préalable pour ce flux complémentaire | Choix valable 180 jours sans renouvellement à la visite ; cookie d'identification au plus 180 jours ; durée des événements/personnes à vérifier dans le projet | Projet 212872 EU confirmé. L'e-mail vient du compte authentifié et accompagne uniquement ses mises à jour de profil, jamais les joueurs ou propriétés libres. Le choix est contrôlé côté navigateur et serveur ; refus/retrait bloque ce flux. La durée du cookie ne prouve pas la durée des événements hébergés. Pas de modification de rétention du fournisseur sans preuve et analyse des données existantes. |
| Mesure Vercel Analytics | Okado ; même choix préalable que le flux PostHog identifié | Collecte après accord ; rétention du service à contrôler dans le contrat et l'offre souscrite | Composant chargé seulement après accord lorsque la mesure est configurée. Paramètres d'URL et identifiants des parcours publics sensibles exclus des URL de mesure. |
| Mesures opérationnelles serveur #710 : route fermée, méthode, statut, durée, étape et version | Okado ; finalité de fonctionnement, sécurité et stabilité autorisée par le propriétaire le 29 octobre. Nécessité contractuelle ou intérêt légitime selon la finalité, distincts du consentement de mesure d’audience | Journaux PostHog Logs : 14 jours par défaut selon documentation fournisseur ; confirmer la configuration effective avant activation. Aucun allongement payant ni délai d’événements analytics réutilisé | Aucun identifiant utilisateur/compte, IP, cookie, URL libre, corps ou trace brute dans les nouvelles mesures. Pas de profil ou de suivi intersessions ; export opérationnel séparé et arrêté par configuration serveur. Les requêtes de fond/préchargement ne sont pas des utilisateurs uniques. |
| Sécurité, limites de débit et anti-abus | Okado pour la sécurité du service ; besoins propres du marchand à qualifier | Durée limitée au besoin de protection | Le SQL opérationnel prévoit 8 jours pour les verrous quotidiens, 2 jours après échéance pour les limites de débit et l'expiration des identités joueur. Le cron de maintenance dépend de son activation : ces délais SQL ne prouvent pas une purge effectivement opérée. |
| E-mails Resend et sauvegardes | Rôle selon données de compte / jeu | Durées propres aux copies, traces, outbox et sauvegardes à confirmer | L'effacement d'une ligne en base n'efface pas à lui seul les messages fournisseur, exports, archives ou sauvegardes. Recenser les copies avant toute promesse d'effacement complet. |
| Demandes de contact des utilisateurs marchands (#813) : adresse du compte, objet et message | Okado ; assistance au compte professionnel, base à documenter selon la relation | Durée dans la boîte `contact@okado.app` et chez Resend à confirmer | Formulaire accessible après connexion seulement. Transmission par Resend, sans table de demandes dans l'application ni capture de l'objet ou du texte dans les journaux ou événements de mesure. Le texte libre peut contenir des données ajoutées par l'utilisateur ; l'interface déconseille les secrets et données de joueurs. |

La proposition historique « 3 ans actifs puis jusqu'à 5 ans » reste un plafond
opérationnel proposé pour certains enregistrements, pas une autorisation de
conserver toutes les données pendant cinq ans. Le code actuel utilise
`created_at` ; aucun dernier contact ni clôture de jeu n'est déduit artificiellement.

## Fournisseurs : preuves à réunir

Ne pas mettre de contrats signés, identifiants de compte, factures, données
personnelles ou secrets dans Git. Conserver les pièces dans l'espace privé du
propriétaire et reporter seulement leur date, version et résultat de contrôle.

| Fournisseur | Flux observé | Source officielle / vérification restante |
| --- | --- | --- |
| Supabase | Authentification, données et fichiers | [DPA](https://supabase.com/legal/customer-resources/data-processing-addendum), [localisations/transferts](https://supabase.com/legal/privacy-resources/data-residency-and-transfers-faq). Vérifier contrat applicable, région réelle, sous-traitants et cycle de sauvegarde. |
| Vercel | Hébergement, requêtes et mesure de fréquentation | [DPA](https://vercel.com/legal/dpa). Le texte public consulté le 15 octobre vise Pro/Enterprise ; les documents internes mentionnent Hobby. Vérifier l'offre et la couverture contractuelle effective avec Vercel avant d'affirmer qu'un DPA couvre ce compte. Aucun achat ou changement de forfait autorisé par ce dossier. |
| Resend | Coordonnées et contenu des e-mails de service | [DPA](https://resend.com/legal/dpa), [sous-traitants](https://resend.com/legal/subprocessors). Vérifier applicabilité, rétention du contenu/journaux, transferts et effacement. |
| Stripe | Compte professionnel, paiements et abonnement | [DPA](https://stripe.com/legal/dpa). Distinguer les traitements sous-traités des traitements propres du prestataire de paiement et confirmer la conservation comptable d'Okado. |
| Brevo | Utilisateurs marchands et attributs configurés | [Accès au DPA](https://help.brevo.com/hc/fr/articles/15403782599570-O%C3%B9-trouver-l-accord-de-traitement-des-donn%C3%A9es-DPA). Contrôler les listes et automations réelles ; aucune preuve d'opt-in n'est créée par la synchronisation. |
| PostHog | Flux d'événements cookieless sans profil, plus flux identifié/profil e-mail après accord (#592, #862) | [DPA](https://posthog.com/dpa), [confidentialité](https://posthog.com/docs/privacy), [cookieless](https://posthog.com/tutorials/cookieless-tracking). Contrôler le réglage, la rétention, les sous-traitants et demandes d'effacement du seul projet 212872. |

Un hébergement EU n'exclut pas les accès de support ou sous-traitants hors EEE.
La garantie d'un transfert doit être établie pour le flux réel : décision
d'adéquation applicable, clauses contractuelles types et mesures complémentaires
si nécessaires. Aucune garantie uniforme n'est déduite de la seule région.

Contrôle API privé du 15 octobre 2026, en lecture seule : l'identité du projet
212872 est confirmée sur `eu.posthog.com`. La réponse projet expose
`session_recording_retention_period = 30d`, mais pas la rétention des événements
produit/personnes. Cette valeur de replay n'est donc pas utilisée comme durée
de conservation des événements ; le replay du dispositif livré reste désactivé.

## Demande de droits et fin de contrat

1. Recevoir la demande à `contact@okado.app` ou via le marchand organisateur ;
   vérifier l'identité et les droits de l'interlocuteur avec le minimum de données.
2. Distinguer les traitements propres d'Okado des données joueur pour lesquelles
   le marchand donne l'instruction. Consigner finalité, périmètre et échéance de
   réponse dans un suivi privé ; prendre en compte les délais réglementaires.
3. Vérifier jeux/gains encore valables, obligations comptables et éventuel
   contentieux. Préparer la restitution demandée et limiter toute conservation
   résiduelle à son motif documenté et à un accès restreint.
4. Recenser base active, archives, fichiers, notifications/outbox, identités de
   joueur, outils de mesure, messagerie et copies exportées. Une suppression de
   `leads` seule n'est pas une preuve d'effacement de l'ensemble.
5. Soumettre le périmètre exact de suppression et la preuve de sauvegarde au
   propriétaire avant exécution. Aucun appel de purge ne fait partie de l'audit.
6. Demander l'effacement aux fournisseurs concernés, documenter les exceptions
   légales et le sort des sauvegardes ; après restauration, réappliquer les
   demandes d'effacement avant remise en service des données restaurées.
7. Vérifier le résultat et répondre à la personne/au marchand ; conserver une
   preuve minimale du traitement de la demande dans le suivi privé.

## Dossier Québec — #1095

La [notice publique](https://www.okado.app/confidentialite#canada), l’[annexe Canada](https://www.okado.app/cgv)
et le courriel public de l’établissement dans le jeu s’appliquent aux flux
canadiens concernés. Pour les renseignements des joueurs, l’établissement organise
le jeu et décide des fins. Okado agit sur ses instructions. Pour le compte, le
paiement et la sécurité de son service, Okado décide des fins. Documenter le
responsable applicable chez chaque acteur et confirmer que la boîte publiée
permet la réception, le suivi et la transmission des demandes.

| Flux à évaluer | Fournisseurs concernés | Preuves à recueillir |
| --- | --- | --- |
| Jeu, retrait et envoi du gain | Vercel, Supabase et Resend | Régions effectives, sauvegardes, accès de support, sous-traitants, contrat applicable, effacement ou restitution. |
| Compte professionnel, assistance et abonnement | Vercel, Supabase, Resend, Stripe et Brevo selon l’usage | Catégories de renseignements, pays de stockage et d’accès, finalités, règles de conservation et ententes de chaque fournisseur. |
| Mesures de visite et fonctionnement | PostHog et Vercel selon la configuration | Configuration du projet, destination des requêtes, conservation, accès de support et exclusion des pages de jeu dans les mesures de visite. |

Avant un transfert soumis à l’article 17 de la Loi québécoise sur le privé,
consigner dans l’espace privé la décision de l’acteur responsable, le résultat de
l’évaluation des facteurs relatifs à la vie privée, le régime juridique de chaque
destination, les garanties et l’entente écrite. Une région annoncée ou un contrat
public ne suffit pas à vérifier un accès de support, une sauvegarde ou le contrat
applicable au compte. Pour chaque pièce, reporter uniquement son identifiant non
sensible, sa version, sa date et son statut. Les pièces effectives et la
conclusion de l’évaluation restent à réunir avant l’ouverture des flux concernés.

Rejouer les exercices suivants avec des données fictives avant ouverture.

1. Une personne demande l’accès à ses données de jeu au courriel de l’établissement.
   Vérifier le rattachement au bon site, la transmission si la demande arrive chez
   Okado, la justification des données conservées et la réponse dans le délai
   applicable. Effectuer un exercice distinct pour une demande liée à un compte.
2. Le joueur retire son accord de prospection. Vérifier la fin de cet usage dans
   l’outil d’envoi et les éventuels exports, tout en préservant la remise d’un gain
   encore utilisable. La [PR #1087](https://github.com/Znybnl/growth/pull/1087) et
   sa migration couvrent le refus de prospection avant le jeu.
3. Simuler l’accès indu à un fichier de participants et dérouler le [runbook
   d’incident](INCIDENT_RUNBOOK.md). Conserver le résultat de l’exercice, sans
   données personnelles dans GitHub.

[CAI — Collecte](https://www.cai.gouv.qc.ca/protection-renseignements-personnels/information-entreprises-privees/collecte-renseignements-personnels_entreprises/)
· [CAI — Communication hors Québec](https://www.cai.gouv.qc.ca/protection-renseignements-personnels/information-entreprises-privees/utilisation-communication-renseignements-personnels)

## Contrôle du cycle de vie existant

- `npm run check:supabase` confirme les colonnes d'archives et le refus anonyme ;
  ce contrôle ne prouve pas l'exécution de la purge.
- [SQL de contrôle sans mutation](../supabase/verify/personal_data_lifecycle_508.sql)
  vérifie tables, RLS, droits et définition de la fonction depuis le catalogue.
  Ne jamais appeler `purge_personal_data()` pour vérifier son existence.
- Le test isolé `test:data-lifecycle` exécute le SQL historique sur données fictives
  et vérifie ses seuils actuels ; il ne valide pas la pertinence juridique de ces
  seuils pour toutes les finalités.
- `MAINTENANCE_ENABLED` reste désactivé selon la décision opérationnelle existante.
  Une activation nécessite d'abord un plan séparé portant sur les finalités,
  dates de départ, copies, gains encore valables, sauvegarde et retour arrière.

## Validation avant publication

La PR fournit les textes proposés et la recette du choix de cookies. Le
propriétaire valide les faits métier, les contrats applicables et le déploiement.
Faire relire les clauses de responsabilité, le DPA et l'offre France/Canada par
un avocat ; au Canada, la seule référence à la LPRPDE ne couvre pas nécessairement
les lois provinciales, notamment celles du Québec. Ne pas marquer #508 comme
entièrement validée tant que ces pièces restent manquantes.

## Références

- [CNIL — conservation par finalité](https://www.cnil.fr/fr/passer-laction/les-durees-de-conservation-des-donnees).
- [Service Public — conservation des pièces comptables](https://entreprendre.service-public.gouv.fr/vosdroits/F37169?lang=fr).
- [CNIL — gestion commerciale et prospects](https://www.cnil.fr/fr/questions-reponses-sur-les-referentiels-relatifs-la-gestion-des-activites-commerciales-et-des).
- [CNIL — contrats de sous-traitance](https://www.cnil.fr/fr/responsable-de-traitement-et-sous-traitant-6-bonnes-pratiques-pour-respecter-les-donnees).
- [CNIL — règles cookies](https://www.cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies).
- [PostHog — consentement Next.js](https://posthog.com/tutorials/nextjs-cookie-banner).
- [Canada — lois fédérales et provinciales](https://www.priv.gc.ca/fr/sujets-lies-a-la-protection-de-la-vie-privee/lois-sur-la-protection-des-renseignements-personnels-au-canada/02_05_d_15/).

## Exception contractuelle de bêta fermée — #712

Le propriétaire confirme le 30 octobre 2026 une autorisation contractuelle validée
avec le juridique pour les comptes SaaS de bêta fermée actuels et futurs. Replay
PostHog 212872 EU, rétention configurée vérifiée à 30 jours ; aucun joueur ni
écran de données de participant n'est enregistré. Seuls les mots de passe et le
nom, prénom et e-mail des participants sont masqués, via des marqueurs précis
`data-replay-private`. Les autres textes, champs, téléphones et URL sont visibles.
Le contenu de configuration de campagne, ses sous-titres/descriptions/lots et
les aperçus marchands explicitement balisés sont visibles afin de diagnostiquer
leur rendu.
Les illustrations vectorielles et canvas de ces aperçus sont conservés ; les médias
importés et les canvas hors aperçu restent bloqués. Cette confirmation ne remplace
pas les pièces contractuelles détenues par le propriétaire. Les choix cookies de
mesure d’audience restent distincts. Le passage en mode public désactive la capture
bêta ; aucun accord public n’est déduit d’une inscription ou d’une date.
[Activation, limites et arrêt](releases/2026-10-30-closed-beta-replay-712.md).

## Données Fidélité P1-07 à P1-13 — paramètres de recette

L'inventaire, les paramètres de recette validés, les restrictions d'accès, les limites d'effacement et la procédure préparatoire de restauration sont détaillés dans [le dossier Fidélité](loyalty-lifecycle-1066.md). Les durées de 24 heures après expiration, 30 jours pour les journaux opérationnels et 12 mois pour les traces administratives justifiées doivent être confirmées avant toute purge réelle ; aucune purge automatique n'est activée. Les questions propres aux droits acquis, aux copies fournisseur et à la preuve externe des restrictions restent ouvertes.
