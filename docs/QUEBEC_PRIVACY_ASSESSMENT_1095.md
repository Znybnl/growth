# Évaluation et preuves de confidentialité au Québec — #1095

État au 29 décembre 2026. Cette évaluation porte sur les établissements
québécois, leurs jeux configurés pour le Canada et les traitements propres
d’Okado qui leur sont liés. Elle documente les transferts identifiés et les
preuves disponibles. La conclusion de protection adéquate reste en attente.

## Traitements et risques

L’établissement décide des fins du jeu. Okado exécute ses instructions pour
la participation, l’attribution et la remise des gains. Okado décide des fins
pour ses comptes professionnels, sa facturation et la sécurité du service.
Les demandes des joueurs sont transmises à l’établissement. Okado traite les
demandes relatives à ses propres traitements.

| Flux | Renseignements et nécessité | Risque à évaluer et protections observées |
| --- | --- | --- |
| Jeu et lot | Prénom et courriel selon le parcours, identifiant de participation, choix de prospection, résultat, état et code ou lien de retrait. Ces renseignements servent à gérer le jeu et à remettre le lot. | Un accès à une liste permet de contacter les joueurs ou de détourner un lot si une information de retrait est exposée. La base restreint l’accès aux données joueur. Le consentement marketing est séparé et le règlement ne projette que le contact publié de l’établissement. Vérifier la rétention des copies et les accès de support. |
| Compte professionnel, relation et paiement | Identité professionnelle, accès, établissement, facturation et abonnement. Les données de carte sont saisies chez Stripe. Brevo reçoit les données professionnelles et les attributs ou jalons prévus pour la relation avec le marchand. | Accès au compte ou usage secondaire des coordonnées. Les paiements et la prospection ont des finalités distinctes. Confirmer quelles copies et quels accès restent nécessaires par fournisseur, ainsi que l’exclusion des listes joueurs des flux Brevo d’Okado. |
| Mesures et sécurité | Requêtes réseau, métriques techniques, événements et identifiants de campagne ou de compte selon le flux. | Corrélation des événements et accès à des journaux. Le code limite les propriétés et soumet les événements produit serveur au choix de mesure. Le tirage peut émettre un événement portant l’identifiant du jeu. Confirmer la configuration effective et les durées des événements et journaux. |

Conserver distinctement une preuve de gain encore valable, les renseignements
nécessaires à une réclamation et le choix de prospection. Le retrait de
l’accord met fin à l’usage de prospection. Les copies d’exports, d’e-mails,
d’archives et de sauvegardes demandent leur propre contrôle. Le comportement
des scripts de cycle de vie sur une base fictive ne confirme aucune durée
effective chez un prestataire.

## Transferts et ententes à vérifier

| Fournisseur | Preuve disponible | Pièce requise pour conclure |
| --- | --- | --- |
| Vercel | L’API du compte a confirmé le plan **Hobby** et la région par défaut des fonctions de la vitrine et du SaaS **iad1, États-Unis**, le 29 décembre 2026. Le DPA public vise les clients Pro et Enterprise. [Régions](https://vercel.com/docs/regions) · [DPA, articles 1 et 3](https://vercel.com/legal/dpa) | Accord couvrant effectivement les projets et les flux concernés. Recevoir aussi les garanties sur les accès de support, sous-traitants, copies, journaux et effacement. |
| Supabase | Le projet de production répond à l’API et les tests isolés couvrent la séparation des accès. Le DPA public complète l’accord de service. [DPA](https://supabase.com/legal/customer-resources/data-processing-addendum) | Relever la région primaire du projet, la localisation et la durée des sauvegardes, les pays d’accès de support et la version de l’accord qui couvre le compte. |
| Resend | Le code transmet les courriels de service, dont la remise de gain. Le DPA public est rattaché à l’accord de service. [DPA](https://resend.com/legal/dpa) · [Sous-traitants](https://resend.com/legal/subprocessors) | Retrouver l’accord accepté, vérifier les destinations liées à l’envoi, au stockage et au support, et le délai d’effacement du contenu et des traces pour l’offre active. |
| Stripe | Le flux couvre l’abonnement professionnel. Le DPA public distingue les tâches déléguées à Stripe de ses traitements propres. [DPA](https://stripe.com/legal/dpa) | Relever l’accord applicable au compte, sa version, ses rôles par traitement, les destinations, les rétentions et la façon de traiter une demande lorsque Stripe décide des fins. |
| Brevo | Le code identifie les données professionnelles et attributs de relation. Brevo indique comment récupérer son DPA. [Obtention du DPA](https://help.brevo.com/hc/fr/articles/15403782599570-O%C3%B9-trouver-l-accord-de-traitement-des-donn%C3%A9es-DPA) | Récupérer l’accord du compte, vérifier les listes et automatisations, documenter zones, support, rétentions et traitement des oppositions. La consultation du compte via le connecteur a renvoyé une erreur. |
| PostHog | La destination européenne du projet a déjà été établie dans le [registre](DATA_PROCESSING_REGISTER.md#fournisseurs--preuves-à-réunir). Le contrat type est accessible, avec un parcours de signature dans l’organisation. [DPA](https://posthog.com/dpa) | Retrouver l’accord de l’organisation effectivement en vigueur. Vérifier accès de support, pays des sous-traitants, rétention des événements produit et des journaux, et réglages de collecte actifs. |

L’article 17 demande d’apprécier la sensibilité, les finalités, les garanties et
le régime juridique de chaque destination. Pour Vercel, inscrire les États-Unis
dans l’analyse et examiner les accès du prestataire, des sous-traitants et des
autorités susceptibles de demander les données. Pour les autres fournisseurs,
compléter pays et règles applicables à partir des destinations effectives. Une
région de calcul, une adresse d’API ou un DPA public ne documente pas toutes les
copies et tous les accès. L’accord applicable doit reprendre le résultat de
l’évaluation et les mesures convenues. Pour les mandats visés par l’article
18.3, documenter aussi les mesures de confidentialité, de fin du traitement, de
signalement sans délai et le droit de vérification. [CAI — Communication hors Québec](https://www.cai.gouv.qc.ca/protection-renseignements-personnels/information-entreprises-privees/utilisation-communication-renseignements-personnels/)

**Décision en attente.** Le forfait et la région Vercel sont établis. Une entente
couvrant le forfait en place et les transferts évalués n’a pas été retrouvée.
Les accords propres aux autres comptes et plusieurs destinations restent à
vérifier. L’équipe conserve les pièces dans son dossier privé. Pour chaque pièce,
noter le fournisseur, le flux, la provenance, la date ou version, le résultat de
la vérification et un identifiant non sensible permettant de retrouver la pièce.
Une fois les preuves réunies, consigner la conclusion de chaque responsable pour
les transferts qu’il confie. [CAI — Guide de l’évaluation](https://www.cai.gouv.qc.ca/uploads/pdfs/CAI_GU_EFVP.pdf)

## Exercices sur données fictives

Exercices sur table du 29 décembre 2026. Aucun destinataire, compte, gain ou
incident réel ne fait partie des exercices.

- **Accès d’une joueuse et cloisonnement.** Une demande écrite arrive le
  29 décembre au contact Okado. La fiche de la joueuse concerne l’établissement A.
  Une autre fiche portant le même prénom se trouve chez B. Après vérification
  proportionnée de l’identité et du site, transmettre la demande et sa date à A.
  Exclure la fiche de B. Préparer une réponse sécurisée et tracer la réception,
  l’envoi et l’échéance du 28 janvier. Si la demande porte sur son propre compte
  professionnel, Okado la traite séparément. La simulation vérifie le routage
  et l’échéance. Faire aussi vérifier par les responsables la boîte publiée et
  le canal sécurisé de réponse. [CAI — Droits d’accès et de rectification](https://www.cai.gouv.qc.ca/protection-renseignements-personnels/citoyens-protection-renseignements-personnels/acces-et-protection-renseignements-personnels)
- **Retrait de la prospection et gain encore utilisable.** Transmettre le retrait
  au marchand, retirer l’adresse des audiences et exports en usage, consigner
  les exceptions et limiter les données résiduelles à la remise du gain ou aux
  preuves nécessaires. La recette automatisée couvre la participation sans
  accord et le rattachement au gain. La propagation d’un retrait aux copies
  contrôlées par le marchand doit être vérifiée par celui-ci.
- **Incident sur une liste de joueurs.** Un tiers a téléchargé un export fictif
  contenant les courriels et des liens de retrait valides. Dans l’exercice,
  bloquer l’accès, conserver la preuve minimale, aviser sans délai le contact
  de A et inscrire les faits. L’accès avéré et la possibilité d’utiliser les
  liens justifient un risque de préjudice sérieux dans ce scénario. L’acteur
  responsable prépare les avis à la CAI et aux personnes concernées, ainsi que
  les mesures de protection des gains. Si les traces excluent tout accès et
  que le risque sérieux est écarté, inscrire quand même l’incident et la
  justification de la décision. [Procédure d’incident](INCIDENT_RUNBOOK.md#incident-de-confidentialité-touchant-le-québec)
