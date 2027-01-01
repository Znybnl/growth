# Installation candidate du pilote historique Contacts

## Installation inactive

Exécuter le [précontrôle consolidé](../../supabase/install/contacts-pilot-1091/01-precontrole.sql) et vérifier que chaque ligne vaut true. Il compare le catalogue au lot déjà installé et refuse la présence, même partielle, du candidat. Une fois l’installation autorisée, copier l’[installation des quatre migrations](../../supabase/install/contacts-pilot-1091/02-installation.sql) en une transaction. Elle revérifie les préconditions avant le premier changement et ne démarre aucun traitement. Lancer ensuite le [postcontrôle consolidé](../../supabase/install/contacts-pilot-1091/03-postcontrole.sql). Un false, un résultat inattendu, une erreur ou un verrou indisponible impose l’arrêt. Ne rejouer aucune des quinze migrations acquises.

Le [retour SQL consolidé](../../supabase/install/contacts-pilot-1091/04-retour.sql) est réservé à un pilote fermé, désassigné et sans nouvelles preuves qui empêcheraient le retour. Le blocage d’un rollback conserve toute la transaction. En exploitation, la fermeture du pilote constitue le premier geste de retour.

Ordre des fichiers officiels repris dans l’installation

| Ordre | Migration | Condition de passage |
| ---: | --- | --- |
| 1 | [Lecteur historique du pilote](../../supabase/migrations/20261231230000_contacts_history_pilot_1091.sql) | Toutes les lignes du [précontrôle](../../scripts/precheck-contacts-history-pilot-1091.sql) et du [postcontrôle](../../scripts/check-contacts-history-pilot-1091.sql) sont vraies. |
| 2 | [Provenance pré-jeu](../../supabase/migrations/20270101010000_crm_pregame_provenance_1091.sql) | Toutes les lignes du [précontrôle](../../scripts/precheck-crm-pregame-provenance-1091.sql) et du [postcontrôle](../../scripts/check-crm-pregame-provenance-1091.sql) sont vraies. |
| 3 | [Preuves de consentement des jeux](../../supabase/migrations/20270101020000_crm_game_email_choice_1091.sql) | Les nouveaux RPC sont réservés au serveur. Les choix des jeux restent attachés à leur source et le registre est privé. |
| 4 | [Confinement de la projection](../../supabase/migrations/20270101030000_contacts_pilot_queue_1091.sql) | Toutes les lignes du [postcontrôle consolidé](../../scripts/check-contacts-commercial-candidate-1091.sql) sont vraies. |

La nouvelle collecte avec version de notice utilise les RPC du troisième fichier. Installer ce SQL avant de publier le formulaire versionné. Si l’application précède exceptionnellement ce SQL, seuls les RPC absents dans PostgREST déclenchent le repli historique. La case de jeu est alors conservée selon le contrat historique, sans preuve CRM versionnée.

Les scripts ne créent aucun scope. Le journal reste désarmé et suspendu, la capture désactivée et le pilote SQL sans établissement assigné. Aucun traitement ne démarre à l’installation. Une erreur de précontrôle, un objet partiel, un verrou indisponible ou une entrée déjà présente impose l’arrêt.

Le domaine de production sert `d350bd2` au moment de la vérification Vercel en lecture seule. La version actuelle utilise toujours les RPC de collecte et de tirage existants. Le lecteur historique et le travailleur du pilote sont additifs. La migration de provenance conserve les arguments et le résultat des RPC actuels, leur date de tirage et les échéances. La migration de consentement ajoute des colonnes et des RPC séparés sans reprendre les choix anciens. Le confinement reste inactif sans établissement SQL assigné et avec la capture à l’arrêt. Cette compatibilité a été évaluée sur le code et sur PostgreSQL synthétique. Le catalogue et les réglages de la cible doivent encore passer les précontrôles lors de la fenêtre d’installation autorisée.

## Retour arrière

Fermer la lecture historique et le réveil pilote avant le retour, puis conserver le mode Contacts indépendant. Les retours SQL s’exécutent en ordre inverse et seulement si les préconditions de chacun sont satisfaites. Une suspension de sécurité laisse en place le périmètre, les files et les preuves. Leur vidange exige un rapprochement autorisé et une preuve renouée. Si les files sont encore présentes, garder le confinement en place. Les retours de provenance et de consentement refusent de supprimer les preuves déjà enregistrées. Aucun retour n’efface un acte CRM.

[Files](../../supabase/rollback/20270101030000_contacts_pilot_queue_1091.sql) · [Consentements](../../supabase/rollback/20270101020000_crm_game_email_choice_1091.sql) · [Provenance](../../supabase/rollback/20270101010000_crm_pregame_provenance_1091.sql) · [Lecteur](../../supabase/rollback/20261231230000_contacts_history_pilot_1091.sql)

## Conditions de la recette réelle

- Conserver le scope et le site existants de Boutique Démo. Vérifier les droits du propriétaire, du manager autorisé et d’un commerce tiers. Conserver les deux exports Contacts fermés et les droits historiques de Résultats.
- Reproduire les scénarios gagnant, non gagnant, abandon, regroupement, collecte fraîche et refus intercommerce. Contrôler aussi les totaux partiels et la disparition après effacement et restauration. [Recette Contacts](../contacts-continuite-1091.md)
- Appliquer les critères de lecture et les étapes de fermeture du candidat de lecture sur les sources courantes, ci-dessous.

## Accord marketing du jeu et de Fidélité

Le registre privé expose les choix versionnés des jeux et les actes CRM comme deux types de preuve. Le formulaire de jeu conserve le oui avec l’adresse soumise et le fait source. La visite ou la session de jeu ne vérifie pas la possession de cette adresse. Le choix reste conservé et ne donne aucune autorisation marketing. La case non cochée ne crée aucun événement de refus, de retrait ou d’opposition.

D raccorde l’interface d’inscription Fidélité au registre établi. Une case absente ou décochée ne produit aucun acte. Après vérification du code déjà utilisé pour Fidélité, le serveur relit la session active du même scope et la liaison exacte `loyalty_identity_contacts_1058`. Verrouiller le contact lié et utiliser son point e-mail correspondant à l’identité vérifiée. Si ce point manque, le créer dans ce contact. Un rapprochement par adresse entre contacts est interdit. Refuser les sessions expirées ou révoquées, les identités restreintes et les liaisons ambiguës.

Le serveur appelle `record_crm_consent_1033` avec l’UUID stable de l’acte, les workspace, scope, contact et point exacts, l’action `granted`, la version réelle de la notice, la source `loyalty_card_signup`, une référence opaque à l’acte et à sa vérification, et la date serveur de l’acte. Réutiliser le même UUID et la même date lors d’un retry. Conserver l’OTP, le cookie et leur empreinte hors du registre. Vérifier l’opposition du registre avant tout usage marketing. Une opposition reste prioritaire après un nouvel accord.

Pour une prospection ultérieure, il faut un point d’adresse vérifié et relié de façon démontrable à l’acte d’origine, dans le même périmètre, pour le même responsable, la même finalité et le canal e-mail. Pour les choix des jeux, conserver la preuve déjà enregistrée. Une vérification ultérieure peut permettre de la rattacher si la personne, la source et la portée de l’accord sont établies. La seule égalité d’adresse ne suffit pas. Si la portée n’est pas démontrable, un nouvel acte explicite restera possible. Le rapprochement conserve la date de l’acte initial et ne transforme pas une vérification d’adresse en nouvel accord. Une désinscription ou un retrait applicable plus récent bloque l’usage, et une opposition explicite conserve sa priorité. Le lecteur CRM expose les préférences et la présence d’une opposition, sans fournir à lui seul une autorisation d’envoi.

## Comparaison incrémentale

La comparaison exhaustive reste dans le chemin de lecture. Son remplacement exige une révision de mutation monotone et consommée dans la transaction de projection. Prouver la capture continue des jeux, des modifications CRM, des transferts de campagne et de scope, des archives, des effacements et des restaurations. Un écart de révision, une capture coupée ou un retour arrière invalide le périmètre avant lecture. Démontrer l’équivalence du contrôle incrémental avec la comparaison exhaustive sur ces scénarios avant retrait. Les cinq secondes se mesurent de l’enregistrement serveur à la première réponse Contacts visible. [Contrat R10](../contacts-contrat-agregats-r10.md)

L’ouverture historique reste conditionnée à la [qualification du témoin et du verrou de restauration](contacts-restauration-exceptionnelle-1091.md). Armer le journal global avec la seule couverture de Boutique Démo ferme les lecteurs hérités protégés des autres commerces.

## Candidat de lecture sur les sources courantes

La recette ordinaire, sur la base courante, utilise la projection B2 avec un seul établissement SQL. Le journal C reste désarmé et suspendu. Résultats, son CSV et les traitements de conservation conservent leur chemin normal. Le candidat ne requiert aucun stockage externe. La voie de récupération avec témoin reste en place pour son éventuelle reprise dans les issues #1098, #1099 et #1100. Le lot #1020 reste reporté.

Le réglage SQL `pilot_current_sources` est à false à l’installation. Une fois l’ouverture autorisée, vérifier le workspace, le scope et l’établissement `merchant-f0059390`. Assigner le site avec la capture à l’arrêt et les files vides. Activer ensuite la capture et ce réglage ensemble sur la ligne de configuration singleton. Le lecteur serveur reste fermé si le mode Contacts n’est pas `pilot`, si le site diffère, si les droits ne permettent pas l’accès ou si la projection n’est pas prête. Les deux exports Contacts restent fermés. Le rapprochement exhaustif reste actif.

Avant toute restauration, retirer `OKADO_CONTACTS_PILOT_HISTORY_ENABLED`, arrêter le réveil et obtenir la suspension effective des lecteurs et traitements concernés avant de restaurer. Le point d’arrêt de l’application doit rester en vigueur même si la restauration réintroduit le réglage SQL. Après la restauration, tenir le lecteur fermé tant que la portée de l’incident et les effacements et oppositions postérieurs à la sauvegarde ne sont pas établis. La procédure opérateur ne peut pas retrouver un effacement perdu avec la base. Consigner ce risque dans les issues de suivi et garder la fermeture si la vérification n’est pas possible.

Pour suspendre le pilote tout en conservant les contacts indépendants, couper le flag et le réveil, puis remettre `pilot_current_sources` et la capture à false sur la configuration opérateur. Les données de la projection restent en place. Ne dégager le rattachement que si les conditions du rollback sont remplies.

## Recette personnelle locale, cinq à dix minutes

Ouvrir [Contacts sur l’application de recette](http://127.0.0.1:3163/dev/contacts-sql-1091?live=1). Le mode PostgreSQL utilise un clone par session navigateur et appelle les RPC du pilote. Le jeu en arrière-plan, les recherches et les modifications restent locaux.

1. Rechercher **Jean-Pierre**. Ouvrir Jean, vérifier les événements, puis utiliser **Retour aux contacts**. La recherche doit être conservée.
2. Ouvrir **Camille Martin** et vérifier le regroupement Jeu, Ajout manuel et Fidélité. Filtrer la liste sur Fidélité et ouvrir la carte de Louise pour voir les tampons et la récompense.
3. Rechercher **Collecte sans résultat**, puis **Alex**. La collecte affiche zéro participation. Les homonymes restent deux fiches.
4. Vérifier que l’export Contacts est indisponible et qu’une recherche de `efface@example.test` ne renvoie aucune fiche.

Pour reproduire la recette, préparer PostgreSQL dédié et vide sur la boucle locale avec une base `okado_contacts_recovery_ci`. Fournir `PGHOST=127.0.0.1`, `PGPORT`, `PGUSER=postgres`, `PGDATABASE=okado_contacts_recovery_ci`, `P103_TEST_DATA_DIRECTORY`, `OKADO_CONTACTS_CI=true` et `OKADO_CONTACTS_NATIVE_DEMO_PREPARE=true` au script `apps/web-app/scripts/contacts-source-recovery-postgres-1098-ci.mjs`. Le script installe un jeu de données exclusivement fictif dans ce cluster vide. Lancer ensuite Next en développement sur `127.0.0.1:3163`, avec `OKADO_CONTACTS_NATIVE_DEMO_PORT` et `P103_TEST_DATA_DIRECTORY`. Le mode refusera les autres clusters et les bases sans marqueur de recette.

Suivi après lancement

| Issue | Travail reporté |
| --- | --- |
| [#1098](https://github.com/Znybnl/growth/issues/1098) | Stabiliser la conservation du dernier état d’effacement hors d’une sauvegarde restaurée. Un effacement postérieur à la sauvegarde peut être perdu côté base. |
| [#1099](https://github.com/Znybnl/growth/issues/1099) | Qualifier le verrou opérateur couvrant tous les points d’accès et le rapprochement après restauration. Garder les usages concernés fermés quand la vérification est impossible. |
| [#1100](https://github.com/Znybnl/growth/issues/1100) | Vérifier les scénarios de reprise exceptionnels, notamment ancien snapshot et anciens reçus, et définir les critères prouvant la réouverture. |

## Mesures du candidat

| Faits injectés | Liste SQL | Recherche SQL | Pagination SQL |
| ---: | ---: | ---: | ---: |
| 100 000 | 390 ms | 385 ms | 259 ms |
| 300 000 | 1 454 ms | 1 521 ms | 2 071 ms |

Médianes de trois lectures RPC via PostgreSQL 17.12 local. La projection était prête avant les mesures. Le parcours navigateur, du POST de collecte à la ligne visible, a pris 2 713 ms puis 5 352 ms sur le jeu fictif interactif, serveur local en développement. Les deux mesures sont locales. Le délai serveur isolé, la fraîcheur sous charge et les chiffres Washington/Dublin restent à mesurer.

La vérification actuelle parcourt encore les faits du site. La prochaine optimisation doit attester uniquement les faits et groupes modifiés, avec une borne confirmant qu’aucune mutation ou suppression n’a été omise. Conserver la comparaison complète après initialisation, reprise sur interruption, déplacement de campagne ou divergence. Les files confinées rendent ce travail possible, mais leur absence de messages ne suffit pas à démontrer la couverture.

## Ordre de livraison après autorisation

1. Vérifier la révision réellement servie et les checks GitHub du SHA candidat. Exécuter uniquement le précontrôle consolidé en lecture seule. La production observée après #1179 sert `de14b28820c84692ee5760a9ee927e0951ecab38`. #1174 et la vérification TLS du validateur Google Wallet de #1179 sont inclus dans la branche. Aucune modification du réglage TLS n’est nécessaire pour Contacts.
2. Après autorisation SQL, exécuter le script 02 et le postcontrôle 03. Vérifier que le site SQL reste non assigné, la capture à l’arrêt et le journal désarmé et suspendu. Conserver l’application actuelle pendant cette étape. Les quinze migrations acquises restent exclues.
3. Après validation des postcontrôles et autorisation de fusion, fusionner puis vérifier le déploiement inactif, le SHA servi et les parcours hérités. Attendre la fin de la fenêtre de comparaison Washington/Dublin avant toute opération de production.
4. Après autorisation distincte, isoler l’ouverture à Boutique Démo, activer la capture puis la lecture historique une fois la projection prête. Conserver les deux exports Contacts fermés et tester une session autorisée de Boutique Démo, une session d’un autre commerce et l’accès historique de ce dernier à Résultats.
5. Pour suspendre, retirer d’abord le flag de lecture historique et le réveil, puis remettre la capture et le réglage SQL à false. Conserver les données de projection. Le script 04 est réservé au cas où ses gardes autorisent le retrait des objets sans retirer de preuve enregistrée.

### Comparaison appariée de la vérification des leads

Les 659 ms historiques viennent d’un profil Linux. Les mesures Windows incluent la même vérification exhaustive et ne permettent pas d’attribuer l’écart au changement de porte d’entrée du pilote. Un essai apparié a alterné les deux définitions dans la même base PostgreSQL, avec les mêmes données, appels et potentiels caches. À 100 000 faits, les médianes précédente / candidate sont de 404 / 374 ms pour la liste, 428 / 380 ms pour la recherche et 474 / 500 ms pour la pagination. Les réponses se sont révélées identiques sur les trois lectures.

La reformulation rend explicites les jointures de la source projetée vers le lead, la campagne et l’archive. Elle conserve les comparaisons de nom, d’adresse, de campagne, de date et l’exclusion du journal. À 300 000 faits, le nouvel essai local s’est arrêté avant les mesures faute d’espace disque. Le résultat Linux et son plan restent la référence pour attribuer 389 ms au contrôle des sources. Le tri et le calcul des indicateurs de liste et le reste de la requête restent à mesurer par étape sur le nouveau profil Linux.

Le réveil du pilote à la suite d’une collecte suit désormais le même chemin que l’application dans la recette Chromium. La maintenance garde le rapprochement complet. Une mesure de visibilité avec le chemin de maintenance surestime le coût du réveil ordinaire.

La recette Chromium répétée trois fois a passé les contrôles fonctionnels. La visibilité locale a pris 7,21 s, 5,61 s et 3,95 s sous charge de développement. Le délai de cinq secondes reste à stabiliser. Le prochain Quality Gate mesure les deux comparaisons à 300 000 faits dans la même base Linux avec profils identiques et contrôle d’égalité des réponses.

### Arbitrage après le comparatif Linux et vérification de #1144

Sur le même PostgreSQL Linux à 300 000 faits, la variante en jointures passe de 631,3 à 714,1 ms pour la liste, de 633,2 à 713,4 ms pour la pagination et de 547,9 à 634,6 ms pour la recherche. Les résultats étaient identiques. Le contrôle initial reste donc dans la migration et l’autre formulation reste réservée au benchmark. Le plan du lecteur B1 sur le même profil montre une anti-jointure par hachage à environ 290 ms, dont environ 158 ms pour construire la table de hachage. Les chiffres précédents de 659 ms et 389 ms mesuraient un autre passage Linux. Comparer les temps Windows à ces valeurs sans apparier les environnements surestime le coût du développement livré.

Vercel servait ensuite `98b5c2a06c8754117132bf116fb4fd57961a43d4` après #1144. Le test PostgreSQL isolé conserve les résultats et le refus intersite du nouveau lecteur d’e-mails avant Contacts, après installation inactive et après retour arrière. Les parcours Résultats ciblés passent sur ce main. Le gel de publication en cours couvre la fusion, le déploiement, les flags et toute modification de production.
