# Installation candidate du pilote historique Contacts

## Installation inactive

Exécuter le postcontrôle 03 du lot déjà installé avant toute évolution. Il vérifie les quinze migrations existantes. Conserver ces migrations et les droits des rôles système. Les quatre migrations supplémentaires s’appliquent dans cet ordre. Chaque fichier forme sa propre transaction et peut être contrôlé avant de poursuivre.

| Ordre | Migration | Condition de passage |
| ---: | --- | --- |
| 1 | [Lecteur historique du pilote](../../supabase/migrations/20261231230000_contacts_history_pilot_1091.sql) | Toutes les lignes du [précontrôle](../../scripts/precheck-contacts-history-pilot-1091.sql) et du [postcontrôle](../../scripts/check-contacts-history-pilot-1091.sql) sont vraies. |
| 2 | [Provenance pré-jeu](../../supabase/migrations/20270101010000_crm_pregame_provenance_1091.sql) | Toutes les lignes du [précontrôle](../../scripts/precheck-crm-pregame-provenance-1091.sql) et du [postcontrôle](../../scripts/check-crm-pregame-provenance-1091.sql) sont vraies. |
| 3 | [Preuves de consentement des jeux](../../supabase/migrations/20270101020000_crm_game_email_choice_1091.sql) | Les nouveaux RPC sont réservés au serveur. Les choix des jeux restent attachés à leur source et le registre est privé. |
| 4 | [Confinement de la projection](../../supabase/migrations/20270101030000_contacts_pilot_queue_1091.sql) | Toutes les lignes du [postcontrôle consolidé](../../scripts/check-contacts-commercial-candidate-1091.sql) sont vraies. |

La nouvelle collecte avec version de notice utilise les RPC du troisième fichier. Installer ce SQL avant de publier le formulaire versionné. Si l’application précède exceptionnellement ce SQL, seuls les RPC absents dans PostgREST déclenchent le repli historique. La case de jeu est alors conservée selon le contrat historique, sans preuve CRM versionnée.

Les scripts ne créent aucun scope. Le journal reste désarmé et suspendu, la capture désactivée et le pilote SQL sans établissement assigné. Aucun traitement ne démarre à l’installation. Une erreur de précontrôle, un objet partiel, un verrou indisponible ou une entrée déjà présente impose l’arrêt.

## Retour arrière

Fermer la lecture historique et le réveil pilote avant le retour, puis conserver le mode Contacts indépendant. Les retours SQL s’exécutent en ordre inverse et seulement si les préconditions de chacun sont satisfaites. Attendre la vidange vérifiée des files avant de retirer l’établissement configuré. Garder les migrations qui portent des preuves déjà enregistrées. Les retours de provenance et de consentement refusent de supprimer ces preuves. Aucun retour n’efface un acte CRM.

[Files](../../supabase/rollback/20270101030000_contacts_pilot_queue_1091.sql) · [Consentements](../../supabase/rollback/20270101020000_crm_game_email_choice_1091.sql) · [Provenance](../../supabase/rollback/20270101010000_crm_pregame_provenance_1091.sql) · [Lecteur](../../supabase/rollback/20261231230000_contacts_history_pilot_1091.sql)

## Conditions de la recette réelle

- Conserver le scope et le site existants de Boutique Démo. Vérifier les droits du propriétaire, du manager autorisé et d’un commerce tiers. Conserver les deux exports Contacts fermés et les droits historiques de Résultats.
- Qualifier un témoin indépendant en utilisant les capacités déjà disponibles. Il doit relire la tête et la borne actuelles hors de la base restaurée, enregistrer une intention sans écraser un écrivain concurrent et permettre la reprise après interruption. Éprouver successivement la perte de la tête, l’ancien justificatif, la restauration d’un snapshot antérieur à un effacement et le rejeu sous suspension. Tant que ce support opérationnel manque, fermer la source historique. [Contrat de reprise](crm-source-erasure-operations-1098-1100.md)
- Conserver les traitements d’archivage et de purge ainsi que les durées existantes. Avec le journal armé, les échéances définitives exigent toujours une intention attestée. Vérifier la capacité d’exécution opérateur sous le contrat existant sur les échéances réelles avant armement. Le raccordement automatique au témoin est reporté. Le résultat NULL doit rester archivable pour que le cycle normal puisse procéder aux transferts sans inventer de résultat.
- Lorsque le propriétaire autorise l’ouverture et que la preuve qualifiée est disponible, configurer `merchant-f0059390` comme `pilot_location` sur la capture SQL, avec la capture à l’arrêt et les files vides. Vérifier que le mode serveur est `pilot` sur ce même établissement. Activer ensuite la capture et le réveil sur le périmètre validé. Un écart entre les deux configurations refuse le travail. Attendre l’initialisation et le rapprochement avant d’autoriser le lecteur.
- Reproduire les scénarios gagnant, non gagnant, abandon, regroupement, collecte fraîche et refus intercommerce. Contrôler aussi les totaux partiels et la disparition après effacement et restauration. [Recette Contacts](../contacts-continuite-1091.md)

## Accord marketing du jeu et de Fidélité

Le registre privé expose les choix versionnés des jeux et les actes CRM comme deux types de preuve. Le formulaire de jeu conserve le oui avec l’adresse soumise et le fait source. La visite ou la session de jeu ne vérifie pas la possession de cette adresse. Le choix reste conservé et ne donne aucune autorisation marketing. La case non cochée ne crée aucun événement de refus, de retrait ou d’opposition.

D raccorde l’interface d’inscription Fidélité au registre établi. Une case absente ou décochée ne produit aucun acte. Après vérification du code déjà utilisé pour Fidélité, le serveur relit la session active du même scope et la liaison exacte `loyalty_identity_contacts_1058`. Verrouiller le contact lié et utiliser son point e-mail correspondant à l’identité vérifiée. Si ce point manque, le créer dans ce contact. Un rapprochement par adresse entre contacts est interdit. Refuser les sessions expirées ou révoquées, les identités restreintes et les liaisons ambiguës.

Le serveur appelle `record_crm_consent_1033` avec l’UUID stable de l’acte, les workspace, scope, contact et point exacts, l’action `granted`, la version réelle de la notice, la source `loyalty_card_signup`, une référence opaque à l’acte et à sa vérification, et la date serveur de l’acte. Réutiliser le même UUID et la même date lors d’un retry. Conserver l’OTP, le cookie et leur empreinte hors du registre. Vérifier l’opposition du registre avant tout usage marketing. Une opposition reste prioritaire après un nouvel accord.

## Comparaison incrémentale

La comparaison exhaustive reste dans le chemin de lecture. Son remplacement exige une révision de mutation monotone et consommée dans la transaction de projection. Prouver la capture continue des jeux, des modifications CRM, des transferts de campagne et de scope, des archives, des effacements et des restaurations. Un écart de révision, une capture coupée ou un retour arrière invalide le périmètre avant lecture. Démontrer l’équivalence du contrôle incrémental avec la comparaison exhaustive sur ces scénarios avant retrait. Les cinq secondes se mesurent de l’enregistrement serveur à la première réponse Contacts visible. [Contrat R10](../contacts-contrat-agregats-r10.md)
