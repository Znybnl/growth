# P1-00/D — Backlog et décisions

Référence : cahier des charges v1.3 §2.3 et §16.2. Les recherches GitHub sont ciblées, non exhaustives. Aucune issue P1-00/01/02 exacte n'a été trouvée ; cela ne prouve pas l'absence de doublons sur les 29 issues. Issues adjacentes : #981 contact provisoire, #1019 permissions, #1020 archivage, #1/#58/#508 conservation et conformité, #1007/#1008 facturation, #498 métriques, #928 notifications, #898 navigation, #891 design, #873 QR, #816 Brevo B2B. Ne pas fermer ni remplacer ces issues automatiquement.

## Dépendances à conserver

| Groupe P1 | Prérequis / passage |
|---|---|
| 00 → 01 → 02 → 03 → 04 | audit/plan validés → isolation/flags → modèle CRM sûr → bridge et réconciliation → interface |
| 05 → 06 | capacités et accès site → invitations et rôles ; protection avant exposition |
| 07, 08 → 09 → 10 → 11 → 12 → 13 | identité/registre → configuration → carte → caisse → reporting → pilote |
| 14 → 15/16 | spike Wallet → intégrations séparées avec recette réelle |
| 17 → 18 → 27 → 19 → 20 | sélection provider → brouillon → BAT → envoi → désinscription/webhooks ; aucune activation réelle avant 20 |
| 24, 25, 26, 28 | import après 02/04/05 ; shell en deux étapes ; compte après 05/06/17 ; domaine optionnel après 17/26/27 |
| 21 → 22 → 23 | démo/vitrine après pilote web ; qualification globale ; optimisation et décision commerciale |

P1-01/05 : clarifier frontière entre garde minimale et capabilities afin d'éviter une protection reportée après exposition. P1-18/26/27 : répartir contrats sender/BAT sans cycle. P1-07 et 08 : séparer spike auth / implémentation et registre / récompense. Les correctifs #1019/#1020 sont maintenance indépendante.

## D01–D22

Statut : sauf mention expresse, propositions du cahier des charges restant à valider, et non décisions déjà prises. `P` = arbitrage propriétaire ; `J` = contrôle juridique/contractuel ; `T` = mise en œuvre technique déléguable après validation. Blocage indiqué pour la première étape concernée, non pour toute la phase.

| ID | Recommandation / alternative ou conséquence | Validation / gate |
|---|---|---|
| D01 | Réutiliser workspace et établissements ; scope client distinct, isolation par défaut, partage inter-sites uniquement explicite et validé, sans mutualisation historique automatique | Validé propriétaire ; qualification juridique du responsable avant partage effectif, P1-01 |
| D02 | Un programme actif par site, multi-sites explicite ; plusieurs programmes plus complexes | P, P1-08/09 |
| D03 | Un tampon par action éligible, sans POS ; montant reporté | P, P1-08 |
| D04 | Seuil 3–20, défaut 10 et cycle sans expiration des tampons ; chiffres ajustables | P, P1-08/09 |
| D05 | Version et conditions figées à l'attribution ; pas de retrait rétroactif | P+J, P1-08 |
| D06 | Adresse vérifiée, accès sans mot de passe, marketing facultatif ; choisir mécanisme en spike | P+T, P1-07 |
| D07 | Aucune reprise historique automatique en audience ; classification sur preuve | P+J, P1-03/activation marketing |
| D08 | Preuve de consentement et maîtrise adresse dans le scope ; pas d'exception client existant en V1 | P+J, P1-02/activation |
| D09 | Personnel authentifié nominativement ; PIN partagé non autorisé pour tampon | P, P1-11 |
| D10 | Retrait de gain inchangé ; récompense fidélité séparée | P, P1-11 |
| D11 | Garder facturation et droits existants ; bêta par habilitation | P, activation pilote ; #1008 livré |
| D12 | Comparer Resend direct/Broadcasts, Brevo, SES, aucun choix anticipé | P+J/contrat, P1-17 puis activation |
| D13 | Aucun tracking individuel ; alternative anonyme seulement si démontrée | P+J, activation marketing |
| D14 | Isoler les responsables distincts et les données par défaut ; partage uniquement dans un scope commun explicitement établi et validé | Validé propriétaire ; validation juridique du périmètre avant partage effectif |
| D15 | Lecture de la carte et de l'historique après expiration de l'abonnement sous réserve d'une session valide et des règles de conservation ; nouvelles opérations bloquées ; récompenses acquises conservées sans suppression automatique et droits acquis non retirés rétroactivement | Principe fonctionnel validé par le propriétaire pour P1-10/11 ; modalités contractuelles et conservation à préciser avant activation commerciale |
| D16 | Limites serveur explicites et ajustées en pilote ; pas d'illimité | P+T, activation pilote |
| D17 | Import propriétaire CSV/XLSX, preuves explicites ; aucun achat de listes | P+J, P1-24 |
| D18 | Contacts dédié, Accueil et navigation préservant routes | P, P1-04/25 |
| D19 | BAT interne obligatoire et versionné ; toute modification invalide l'approbation | P, P1-27/envoi |
| D20 | Domaine marketing partagé authentifié, domaine propre optionnel | P+J/infra, activation envoi |
| D21 | Lots isolés, révocation scoped, suppression technique distincte et aucun impact gains | P+T/contrat, P1-17/19/20 |
| D22 | Quotas et facturation liés aux coûts ; aucun engagement sans validation | P+contrat, avant activation commerciale |

F3 minimal, sans centralisation des gains de jeux, est explicitement validé dans la révision 1.1 ; maintien du consentement pré-jeu actuel est une décision propriétaire ultérieure, sans validation juridique. Autres D ne doivent pas être marquées validées par simple présence dans la cible.

## Confrontation individuelle du backlog

Les recherches ciblées GitHub sur titres et contenu ne remplacent pas une recherche exhaustive ; « aucun doublon identifié » ne signifie pas qu'aucune issue similaire n'existe. Les liens cités sont des recouvrements ou dépendances, pas nécessairement des doublons.

| P1 | Rapprochement GitHub et recommandation |
|---|---|
| 00 | Audit actuel ; #1019/#1020 sont suivis maintenance, pas doublons. |
| 01 | #1019 recoupe guards legacy ; scope/flags nouveaux, garder distinct. |
| 02 | #1/#58/#508 recoupent cycle de vie et conformité ; modèle CRM nouveau. |
| 03 | #981/#496/#498 protègent leads et métriques ; bridge nouveau. |
| 04 | #884 Résultats/CSV existants ; Contacts unifié nouveau. |
| 05 | #1019 recoupe accès, coordonner sans attribuer toutes les capacités CRM à la correction. |
| 06 | #928 préférences personnelles et #215 facturation multisite ; invitations distinctes. |
| 07 | Auth client distincte de récupération marchande ; aucun doublon identifié dans les recherches ciblées. |
| 08 | Ledger fidélité distinct du retrait de jeu ; aucun doublon identifié. |
| 09 | #873 QR et outils PLV existants réutilisables ; wizard fidélité distinct. |
| 10 | #21 preview jeu et F3 validé ; carte client distincte. |
| 11 | #479 et retrait jeu existant ; scanner fidélité distinct. |
| 12 | #498 métriques existantes ; reporting fidélité distinct. |
| 13 | #2 E2E et #62 résilience ouverts ; pilote terrain distinct. |
| 14 | Aucun doublon Wallet identifié dans les titres recherchés ; spike seul. |
| 15 | Dépend de 14 et carte ; aucun doublon Apple identifié. |
| 16 | Dépend de 14 et carte ; aucun doublon Google Wallet identifié. |
| 17 | #816 Brevo B2B ouvert et #403 e-mail gain livré ; sélection marketing distincte. |
| 18 | #403 expéditeur gain ; templates/campagnes marketing distincts, dépend 17/24/26. |
| 19 | #816 reprise Brevo et #304 rappels : patterns uniquement ; outbox marketing distincte. |
| 20 | #58 cycle de vie ; opt-out scope et webhooks marketing distincts. |
| 21 | #939 vitrine et #21 preview : coordination, démo 2.0 distincte. |
| 22 | #2 et #62 tests/résilience ; qualification pilote distincte. |
| 23 | Aucune issue de décision commerciale correspondante identifiée ; dépend des preuves 22. |
| 24 | #1/#58/#508 droits et conservation ; import CRM distinct. |
| 25 | #898 navigation, #871 accueil, #873 QR : réutiliser ; F1/F2 nouveaux. |
| 26 | #74 compte, #928 préférences, #1008 facturation : ne pas dupliquer ces fonctions. |
| 27 | Aucun BAT marketing correspondant identifié ; dépend des contrats 18/26. |
| 28 | Aucun domaine marchand marketing correspondant identifié ; optionnel après 17/26/27. |

Recherche : titres CRM, fidélité, Wallet, équipe, invitation, import contacts, BAT, navigation et prévisualisation ; recherches de contenu consentement, multi-site, Stripe et archivage. Les 29 lignes sont analysées au regard des résultats disponibles sans affirmer une absence générale de doublons. Avant création ultérieure d'une issue, relancer une recherche ciblée actualisée.
