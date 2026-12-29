# Évaluation et preuves de confidentialité au Québec — #1095

État au 29 décembre 2026. Cette évaluation porte sur les établissements
québécois, leurs jeux configurés pour le Canada et les traitements propres
d’Okado qui leur sont liés. Elle documente les transferts identifiés et les
preuves disponibles. La conclusion de protection adéquate reste en attente.

## Traitements et risques

L’établissement décide des fins du jeu. La personne qui a créé l’établissement
dans Okado est le contact de confidentialité des joueurs au nom de
l’établissement. L’établissement renseigne l’adresse publique à utiliser dans
le règlement et le formulaire. Cette adresse est un canal déclaré pour le jeu.
La création d’un établissement ne stocke pas l’identité de son créateur dans sa
fiche, et le formulaire ne publie pas automatiquement l’adresse de connexion.
Okado transmet les demandes des joueurs arrivées chez lui à ce contact. Okado
traite les demandes relatives à ses propres comptes, à sa facturation et à la
sécurité du service. [Création d’un établissement](../apps/web-app/src/lib/merchant-account-repository.ts)

| Flux | Renseignements et nécessité | Risque à évaluer et protections observées |
| --- | --- | --- |
| Jeu et lot | Prénom et courriel selon le parcours, identifiant de participation, choix de prospection, résultat, état et code ou lien de retrait. Ces renseignements servent à gérer le jeu et à remettre le lot. | Un accès à une liste permet de contacter les joueurs ou de détourner un lot si une information de retrait est exposée. La base restreint l’accès aux données joueur. Le consentement marketing est séparé et le règlement ne projette que le contact publié de l’établissement. Vérifier la rétention des copies et les accès de support. |
| Compte professionnel, relation et paiement | Identité professionnelle, accès, établissement, facturation et abonnement. Les données de carte sont saisies chez Stripe. Brevo reçoit les données professionnelles et les attributs ou jalons prévus pour la relation avec le marchand. | Accès au compte ou usage secondaire des coordonnées. Les paiements et la prospection ont des finalités distinctes. Confirmer quelles copies et quels accès restent nécessaires par fournisseur, ainsi que l’exclusion des listes joueurs des flux Brevo d’Okado. |
| Mesures et sécurité | Requêtes réseau, métriques techniques, événements et identifiants de campagne ou de compte selon le flux. | Corrélation des événements et accès à des journaux. Le code limite les propriétés et soumet les événements produit serveur au choix de mesure. Le tirage peut émettre un événement portant l’identifiant du jeu. Confirmer la configuration effective et les durées des événements et journaux. |

L’accord facultatif enregistré par Okado concerne les actualités et les offres
de l’établissement. Le choix reste associé au contact dans Okado. L’établissement
utilise ses propres outils pour ses destinataires, ses envois et les retraits
d’accord. Lorsqu’il exporte ses contacts, le CSV contient l’adresse, la source,
l’état marketing et la date de création. La copie téléchargée relève de
l’établissement. L’e-mail de gain relève de la remise du lot. Les traitements
Brevo d’Okado concernent sa propre relation avec les titulaires de comptes
professionnels. [Export CSV](../apps/web-app/src/lib/contacts-export.mjs)

## Cartographie des flux entrants et sortants

| Fournisseur | Trajet et données | Localisation et conservation documentées | Limite de la preuve |
| --- | --- | --- | --- |
| Vercel | Navigateur du joueur ou du marchand → routes Okado. Les fonctions exécutent le jeu, les formulaires, la gestion du compte et les échanges avec les services ci-dessous. Le trafic comprend les métadonnées de requête et, selon la route, le contenu du formulaire. | Région par défaut des fonctions du SaaS et de la vitrine **iad1, États-Unis**, configuration vérifiée le 29 décembre 2026. [Régions](https://vercel.com/docs/regions) | La région de calcul ne renseigne pas les autres accès ou la durée des journaux. |
| Supabase | Serveur Okado → base et authentification. Pour le jeu, campagne, identifiant de visite et de participation, prénom et courriel selon le parcours, choix de prospection, résultat et retrait. Pour le compte, identité professionnelle, établissement et droits d’accès. Les supports de jeu peuvent utiliser le stockage d’objets. [Route de collecte](../apps/web-app/src/app/api/public/contact/route.ts) | Projet de production vérifié par l’API. Supabase indique que la base, Auth, le stockage et les sauvegardes résident dans la région primaire choisie. Le support et le CDN peuvent intervenir hors de cette région. [Localisation](https://supabase.com/legal/privacy-resources/data-residency-and-transfers-faq) · [Sauvegardes](https://supabase.com/docs/guides/platform/backups) | Région primaire et durée effective des sauvegardes du projet non exposées par la lecture API disponible. Les seuils SQL testés sur des données fictives ne prouvent pas la purge réelle. |
| Resend | Serveur Okado → Resend → boîte du joueur. Pour le gain, prénom et adresse du destinataire, nom du jeu et de l’établissement, lot, lien de retrait et conditions applicables. Resend sert aussi à des communications de service liées au compte. [Composition du courriel](../apps/web-app/src/lib/reward-email.ts) | Resend annonce le stockage aux **États-Unis** du contenu et des journaux. Fenêtre standard de **30 jours** pour les e-mails et les traces des offres Free, Pro et Scale. La région d’envoi du domaine peut être différente. Resend indique que son accord standard s’applique à tous les comptes. [Localisation, rétention et accord](https://resend.com/security/gdpr/) | Offre du compte, éventuelles conditions particulières et accès de support non vérifiés. |
| Stripe | Serveur Okado → Checkout Stripe, puis Stripe → webhook Okado. Le flux porte sur le marchand et l’abonnement. Checkout reçoit notamment la référence du compte et du tarif. Les coordonnées de facturation et les données de carte sont saisies chez Stripe. [Route Checkout](../apps/web-app/src/app/api/stripe/checkout-session/route.ts) | Stripe annonce le transfert des renseignements des résidents canadiens vers des centres de données aux **États-Unis**. Stripe traite certaines données sur instruction et certaines pour ses propres fins, dont la prévention de la fraude. [Politique de confidentialité, section Canada](https://stripe.com/privacy) · [Accord de traitement](https://stripe.com/legal/dpa) | Destinations complémentaires et conservation propres au compte à confirmer. Ce flux ne transporte pas la liste des joueurs. |
| Brevo | Serveur Okado → Brevo pour la gestion de ses comptes professionnels. Adresse professionnelle, nom et prénom, jalons de l’inscription, de l’abonnement et de l’activité marchande, selon les réglages. Le code de ce flux prend les contacts des comptes marchands. [Intégration Brevo](../apps/web-app/src/lib/brevo.ts) | Brevo indique des bases hébergées dans l’**Union européenne** et un hébergement principal OVH en **France et Allemagne**. [Hébergement](https://help.brevo.com/hc/en-us/articles/360001005510-Data-storage-location) | Listes, automatisations, rétention et éventuels accès de support du compte non confirmés par le connecteur. |
| PostHog | Navigation et serveur Okado → PostHog. Mesure cookieless sur pages autorisées, mesure complémentaire après accord et événements produit du jeu associés à l’identifiant du jeu. La capture serveur est soumise au choix de mesure. Le profil marchand peut inclure son courriel selon ce choix. Le prénom et le courriel des joueurs ne figurent pas dans ces événements. [Capture serveur](../apps/web-app/src/lib/product-analytics.ts) | Projet Okado **EU** confirmé. PostHog situe son hébergement Cloud EU à **Francfort, Allemagne**. [Registre du projet](DATA_PROCESSING_REGISTER.md#fournisseurs--preuves-à-réunir) · [Stockage](https://posthog.com/docs/privacy/data-storage) | La rétention des événements et journaux et les accès de support effectifs restent à confirmer. La durée du replay ne prouve pas celle des événements. |
| Établissement | Okado → établissement suivant les droits d’accès, en consultation ou CSV. Les usages et transferts ultérieurs du fichier dépendent des outils choisis par l’établissement. | Saisie du choix dans Okado et contenu du CSV vérifiables. [Route d’export](../apps/web-app/src/app/(merchant)/contacts/export/route.ts) | L’établissement maîtrise ses imports, destinataires et envois. |

Pour les renseignements communiqués hors Québec, l’évaluation examine leur
sensibilité, leurs finalités, les garanties et le droit de chaque destination.
Elle tient aussi compte des copies et des accès de support. Pour les mandats
visés par l’article 18.3, les éléments d’analyse couvrent la confidentialité,
la fin du traitement, le signalement sans délai et le droit de vérification.
[CAI — Communication hors Québec](https://www.cai.gouv.qc.ca/protection-renseignements-personnels/information-entreprises-privees/utilisation-communication-renseignements-personnels/)

**Portée des constats.** La cartographie identifie les trajets observés dans
le code, les réglages effectivement vérifiés et les déclarations des
fournisseurs. Les durées, destinations et garanties de compte encore non
confirmées figurent dans le tableau. La conclusion de protection adéquate
reste ouverte pour les transferts sans preuve suffisante. Les pièces applicables
sont conservées dans le dossier privé avec leur date, leur portée et leur version.
[CAI — Guide de l’évaluation](https://www.cai.gouv.qc.ca/uploads/pdfs/CAI_GU_EFVP.pdf)

## Exercices sur données fictives

Exercices sur table du 29 décembre 2026. Aucun destinataire, compte, gain ou
incident réel ne fait partie des exercices.

- **Accès d’une joueuse et cloisonnement.** Une demande écrite arrive le
  29 décembre au contact Okado. La fiche de la joueuse concerne l’établissement A.
  Une autre fiche portant le même prénom se trouve chez B. Après vérification
  proportionnée de l’identité et du site, transmettre la demande et sa date à la
  personne qui a créé l’établissement A, via son adresse déclarée pour le jeu.
  Exclure la fiche de B. Préparer une réponse sécurisée et tracer la réception,
  l’envoi et l’échéance du 28 janvier. Si la demande porte sur son propre compte
  professionnel, Okado la traite séparément. La simulation vérifie le routage
  et l’échéance. Faire aussi vérifier par les responsables la boîte publiée et
  le canal sécurisé de réponse. [CAI — Droits d’accès et de rectification](https://www.cai.gouv.qc.ca/protection-renseignements-personnels/citoyens-protection-renseignements-personnels/acces-et-protection-renseignements-personnels)
- **Retrait de la prospection et gain encore utilisable.** L’établissement
  prend en compte le retrait dans ses outils d’envoi et les copies utilisées.
  Okado transmet la demande si elle lui parvient. La recette automatisée couvre
  la participation sans accord et le rattachement au gain.
- **Incident sur une liste de joueurs.** Un tiers a téléchargé un export fictif
  contenant les courriels et des liens de retrait valides. Dans l’exercice,
  bloquer l’accès, conserver la preuve minimale, aviser sans délai le contact
  de A et inscrire les faits. L’accès avéré et la possibilité d’utiliser les
  liens justifient un risque de préjudice sérieux dans ce scénario. L’acteur
  responsable prépare les avis à la CAI et aux personnes concernées, ainsi que
  les mesures de protection des gains. Si les traces excluent tout accès et
  que le risque sérieux est écarté, inscrire quand même l’incident et la
  justification de la décision. [Procédure d’incident](INCIDENT_RUNBOOK.md#incident-de-confidentialité-touchant-le-québec)
