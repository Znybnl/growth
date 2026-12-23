# P1-13 — Recette Fidélité et pilote (#1066)

État au 22 décembre 2026 : **NO GO**. Document de travail ; aucun scénario ci-dessous n'est déclaré réussi sans preuve datée. Base examinée : `c78b39a` (P1-11), P1-12 #1063 non intégré. Références : `docs/DOMAIN_RULES.md`, `docs/SECURITY_BASELINE.md`, `docs/INCIDENT_RUNBOOK.md`, `docs/audits/okado-2-p1-00/E-recette-premieres-pr.md` et décision D16.

## Constat d'architecture à compléter

`OKADO_LOYALTY_ENABLED` est un interrupteur global ; `OKADO_LOYALTY_CHECKOUT_ENABLED` commande globalement la caisse et la présentation. Le contrôle marchand `resolveLoyaltyContext` vérifie la session, le lien Auth explicite, l'appartenance, les établissements et le scope, mais ne constitue pas une liste de pilotes. L'identité et la carte utilisent un scope public et une session client distincte ; une vérification limitée à l'interface marchande laisserait donc des points d'entrée publics. **Ne pas activer les flags pour le pilote tant que l'habilitation restrictive n'est pas implémentée et vérifiée côté serveur et dans les transactions.**

La configuration `loyalty_save_1054` crée programmes et sites sélectionnés inactifs ; le dépôt `loyalty-repository.ts` expose lecture et sauvegarde, sans opération d’activation. Préparer une transition d’activation autorisée, transactionnelle et testée, avec vérification des sites et de la contrainte d’un programme actif par établissement ; cette transition reste à implémenter. Ne pas activer directement des lignes en production.

Concevoir un contrôle commun fail-closed, absent par défaut, rattaché à un workspace et à son scope autorisé, relu sur chaque requête pertinente et revérifié atomiquement lors des mutations ; couvrir configuration, activation de programme, identité et émission d'e-mail, carte, présentation QR, caisse, statistiques et désactivation pendant une session. Tester également l'indisponibilité du contrôle, les accès directs aux RPC et les opérations concurrentes avec révocation. Une simple liste dans le navigateur ou un filtrage de navigation ne suffit pas. L'implémentation et ses tests restent à faire ; ne pas en déduire qu'une suspension immédiate existe déjà.

## Jeu de données et protocole

Utiliser uniquement un environnement synthétique local isolé : deux workspaces A/B, deux établissements A1/A2, un établissement B1 ; deux scopes indépendants dans A et un dans B ; propriétaire, personnel caisse autorisé à A1 et membre suspendu ; deux identités clientes de test, dont une adresse identique à celle d'un compte marchand de test. Vérifier les associations effectives dans les fixtures : ne jamais se fier aux noms seuls. Programme A : seuil 3, récompense « boisson test », A1 seulement ; programme distinct sur A2 si nécessaire. Partir d'un registre vide ; enregistrer les résultats attendus et les références techniques non personnelles dans une preuve privée. Aucun e-mail réel en simulation.

Pour chaque ligne : enregistrer date, version/commit, environnement, préconditions, actions, résultat observé, preuve, statut et anomalie. Un test partiel ou simulé ne valide pas le service réel. Les captures ne contiennent ni e-mail, QR, code, secret ni donnée client réelle.

## Matrice de recette

Toutes les lignes : **à exécuter**. Gxx renvoie au registre existant, sans présumer la couverture des autres lots.

| ID | Action / variation | Résultat attendu |
|---|---|---|
| F01 | Créer programme A, seuil 3, choisir A1 | Configuration persistée, A2 et B exclus ; un seul programme actif par établissement |
| F02 | Activer programme dans périmètre autorisé | Activation permise uniquement après habilitation vérifiée ; hors périmètre refusé |
| F03 / G03 | Nouveau client : carte, adresse puis code | Code reçu en mode approprié ; session client distincte, aucun opt-in marketing créé |
| F04 | Scanner QR, attribuer un tampon | Progression 1/3 après actualisation ; une seule opération persistée |
| F05 | Deux autres actions admissibles | 2/3 puis seuil atteint, exactement une récompense attribuée |
| F06 | Utiliser la récompense puis actualiser | État utilisé, une seule validation ; cycle suivant démarre selon les règles du registre |
| F07 | Tableau P1-12 | Compteurs et période cohérents avec les opérations persistées ; après livraison #1063 |
| S01 | Code incorrect, expiré et tentatives répétées | Aucun accès ; expiration et limites appliquées sans fuite d'existence |
| S02 | Même adresse marchand et client | Auth marchand inchangée, sessions et droits distincts |
| S03 / G09 | QR expiré ou révoqué ; renouvellement | Ancien QR refusé ; nouveau QR utilisable si session valide |
| S04 / G07 | Personnel sans permission ou autre établissement/scope | Lecture et mutation refusées, aucune donnée ni opération croisée |
| S05 / G11 | Suspendre membre pendant session | Requête suivante refusée, y compris appel direct ; aucun effet de bord |
| S06 / G06 | Double scan, double clic et requêtes concurrentes | Une seule attribution pour une même action/idempotence ; réponse cohérente |
| S07 / G06 | Couper réseau après soumission puis réessayer avec la même clé | Retrouver l'issue de l'opération, sans second tampon ; vérifier aussi réponse ambiguë |
| S08 | Deux validations concurrentes de même récompense | Une seule utilisation persistée |
| S09 / G10 | Changer seuil et récompense après premier tampon | Cycle en cours et récompense acquise conservent leurs conditions ; nouveau cycle selon règle applicable |
| S10 / G12 | Expirer abonnement | Vérifier contrôle d'accès et conservation des droits ; ne pas considérer un refus de service comme perte des droits |
| S11 / G17 | Couper flag puis révoquer habilitation en pleine session | Nouveaux accès et mutations refusés ; vérifier transactions en vol et droits persistés |
| S12 / G18 | Deux scopes d'un workspace puis workspace B | Ni carte, opérations ni statistiques transférées sans partage explicite |
| S13 / G19 | Comparer jeux et fidélité | Aucun gain de jeu sur la carte ; aucune opération fidélité dans stocks/gains de jeu |
| S14 / G15, G29 | Effacement, purge et restauration sur copie isolée autorisée | Prouver traitement de toutes les tables et sauvegardes, absence de réapparition et préservation des droits nécessaires ; décision de conservation préalable |
| S15 | Inspecter télémétrie et erreurs | Aucun secret, code, QR, adresse ou identifiant client dans nouveaux événements/logs |
| S16 | Révoquer session cliente | Carte, QR et appels directs refusés après révocation ; autre session vérifiée séparément |
| N01 / G01 | Connexion marchand ; créer et jouer un jeu ; gain, stock, retrait et caisse existante | Résultats et stocks attendus, sans écriture fidélité |
| N02 | Statistiques jeux, Stripe et notifications existantes | Fonctionnement et facturation inchangés ; aucune notification réelle sans autorisation |
| N03 / G17 | Tous flags fidélité désactivés | Pages et API indisponibles, aucune émission ni mutation ; parcours 1.0 inchangé |

G04–G05, G13–G14, G16, G20–G29 couvrent aussi des lots hors P1-13 : ne pas les déclarer validés par cette matrice. G16 est à vérifier dans N02 ; G29 est seulement partiellement couvert par S14–S15. P1-03 reste suspendu.

## Recette services réels : autorisation distincte requise

Avant toute intervention, identifier précisément la cible et obtenir une autorisation écrite indiquant environnement, comptes de test isolés, durée, destinataire e-mail contrôlé, paramètres à modifier, responsable et retour arrière. Vérifier l'URL Supabase contre la cible documentée et l'état des variables par leur seul nom ; ne jamais afficher leurs valeurs. Supabase Auth : connexion marchand de test et liaison explicite, contrôle des rôles et suspension. Resend : domaine expéditeur et configuration, un envoi vers la seule boîte contrôlée puis code correct/expiré et limites ; examiner délivrabilité sans exposer l'adresse. Vérifier session client distincte, QR, caméra et lecteur USB, transactions et P1-12. Observer les journaux sans données sensibles. Aucun envoi, activation, écriture ou migration de production n'est autorisé par cette procédure.

Matériel : ordinateur et tablette, Android et iPhone si disponible ; caméra et lecteur USB si disponible. Relever appareil réel ou navigateur simulé, dimensions, durée de passage en caisse, lisibilité, confirmations et erreurs ; ne pas convertir une simulation en preuve matérielle. Pour toute modification d'écran, appliquer `docs/TEST_STRATEGY.md` et inspection visuelle 1280×720, 1280×600 pour écran dense et mobile.

## Guide court pour l'équipe pilote — brouillon

1. Le responsable configure le programme et sélectionne uniquement les établissements convenus. Vérifier seuil et récompense avant activation autorisée.
2. Le client ouvre sa carte, saisit son adresse et entre le code reçu. Il présente ensuite son QR à la caisse.
3. Le personnel autorisé scanne le QR, vérifie l'action et confirme un tampon. Le client actualise sa carte.
4. À la récompense, vérifier avec le client puis confirmer son utilisation une seule fois. En cas d'erreur ou de réseau incertain, ne pas multiplier les opérations : vérifier l'état et contacter le responsable.
5. En cas d'incident, interrompre les opérations et contacter le support ; ne jamais transmettre de code, QR ou données personnelles dans un ticket.

Ce guide reste à valider sur matériel et parcours réellement livrés.

## Suivi et limites proposées

Tableau de suivi privé, par période et périmètre autorisé : clients identifiés, premiers tampons, attributions, récompenses générées/utilisées, échecs d'identification, erreurs caisse, incidents de délivrabilité et retours qualitatifs. Préciser source, définition, période et disponibilité pour chaque mesure : P1-12 et logs existants restent à vérifier ; une absence de mesure n'est pas zéro. Pas de CA attribué ni de fréquentation inférée. Ne pas ajouter d'identifiant ou secret aux logs.

D16 exige des limites serveur explicites : proposer un nombre de workspaces, sites, clients, émissions et opérations par période avant activation, fondé sur les limites réellement configurables et la capacité fournisseur ; les valeurs et leur enforcement restent à définir et vérifier. Suspendre immédiatement en cas de fuite/isolation incorrecte, double attribution ou utilisation, accès révoqué encore actif, comportement non maîtrisé, ou impossibilité de suspendre ; suspendre aussi si délivrabilité ou erreurs rendent la caisse inutilisable. Reprise seulement après diagnostic, correction et nouvelle recette. Arrêt sur décision propriétaire ou incident non résolu ; conserver les droits et gérer les données selon décisions approuvées.

## Suspension / retour arrière — à démontrer

Faire cesser les opérations par les équipes, révoquer l'habilitation ciblée lorsque le mécanisme existera, puis vérifier par appels directs que identité, carte, présentation, caisse, configuration et statistiques sont fermées. Si impossible, fermer les flags globaux après autorisation appropriée ; vérifier aussi les requêtes déjà en vol. Consigner heure, portée et résultats sans données sensibles ; suivre le runbook incident. Ne pas supprimer cycles ni récompenses et ne pas restaurer une sauvegarde sans plan et accord explicites. Une modification Vercel peut nécessiter un redéploiement et n'est pas présumée instantanée : mesurer le délai réel avant GO.

## GO / NO GO

- **Constaté** : plan approuvé ; interrupteurs globaux présents ; base P1-11 disponible. L'affirmation de postcontrôles production fournie dans la demande n'est pas une vérification indépendante ici.
- **Bloquant** : habilitation ciblée non démontrée ; parcours complet et sécurité transactionnelle non exécutés ; Auth/Resend non vérifiés ; suspension non démontrée ; non-régression 1.0 non exécutée ; conservation, effacement et restauration non démontrés ; P1-12 absent de la base.
- **À vérifier** : limites D16 effectives, preuves de révocation et d'isolation, absence de données sensibles dans la télémétrie, matériel et ergonomie, suivi disponible, procédure de reprise et sauvegarde.
- **Décisions nécessaires** : durée et modalités de conservation/effacement et traitement après restauration, limites chiffrées, éventuelles questions contractuelles, choix des commerçants et date. Aucun défaut non bloquant n'est encore qualifié.
- **GO uniquement** après preuves de tous les points bloquants, approbation des décisions restantes et validation explicite du propriétaire. La recette réelle et l'activation nécessitent chacune une autorisation distincte.
