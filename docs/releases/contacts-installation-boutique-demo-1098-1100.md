# Installer Contacts et préparer la recette Boutique Démo

## État de production confirmé

L’audit en lecture seule confirme les prérequis CRM, consentements, droits, journal historique, bridge #1043 et Fidélité. La version `20261229200000` est présente et exclue du dossier d’installation. Les quinze versions listées ci-dessous sont les seules retenues. Les objets de protection de C sont absents et les contrôles de droits correspondants retournent `null`. Le lot A Retraits est déjà livré. Sa migration `20261230112000` reste en place. Elle définit le RPC de retrait, que le précontrôle exige sans le réécrire.

Boutique Démo a un établissement et un périmètre actifs à site unique, le pilote Fidélité est actif et un programme est actif. Utiliser l’établissement `merchant-f0059390` dans la recette. Vérifier la concordance avec le workspace et le scope confirmés dans la sortie d’audit. Aucun nouveau rattachement n’est requis.

## Conditions de livraison applicative

Contacts, le lecteur du témoin et le réveil de projection doivent rester désactivés pendant l’installation et la livraison inactive. Résultats conserve son périmètre indépendant. Avec le témoin absent, le lecteur hérité tolère que le RPC de vérification ne soit pas encore installé.

Le candidat appelle `delete_empty_campaign_1098` pour la suppression par les équipes marchandes et l’administration. Avant l’installation de C, cet appel échoue même pour une animation vide. Le chemin applicatif conserve ce refus sûr. Le retour à une suppression par lectures puis écritures séparées exposerait à une participation concurrente et contournerait la protection du candidat. Pour livrer le code sans cette régression, installer et contrôler le SQL après autorisation distincte, puis vérifier que le RPC est visible depuis PostgREST avant le déploiement. La fusion applicative reste conditionnée à cette résolution.

## Trois opérations dans SQL Editor

Ouvrir le projet Supabase existant et utiliser le rôle d’administration SQL habituel. Avant chaque opération, vérifier que le projet affiché est Okado, que les réglages Contacts et projection sont inactifs et qu’aucun opérateur ne modifie simultanément le catalogue. Le SQL ne peut pas vérifier les variables Vercel. Les nouvelles tables de projection restent vides et le checkpoint C démarre désarmé et suspendu.

1. Copier intégralement [01 — Contacts B1 et B2](../../supabase/install/contacts-1098-1100/01-contacts-b1-b2.sql) puis exécuter une seule fois après autorisation. Le script exige les prérequis, leur définition structurante et les protections du catalogue. Il refuse un objet connu déjà présent ou un état partiel. Il applique les treize migrations B1/B2 dans une seule transaction. Les tables privées, ACL, RLS, triggers et définitions des fonctions candidates sont contrôlés avant le commit.
2. Copier intégralement [02 — protections du chantier C](../../supabase/install/contacts-1098-1100/02-chantier-c.sql) puis exécuter après le succès de 01. Le script vérifie les lecteurs et la projection B2 installés, ainsi que l’absence du chantier C. Il applique les deux migrations C dans une seule transaction. Le contrôle final exige un journal privé et vierge, une projection inactive, le lecteur Résultats disponible et le segment des participants fermé.
3. Copier intégralement [03 — postcontrôle unique](../../supabase/install/contacts-1098-1100/03-postcontrole.sql). Le seul tableau contient `controle` et `ok`. Toutes les valeurs doivent être `true` tant que l’installation est vierge et inactive. Une erreur, `false` ou `null` impose l’arrêt avant déploiement ou activation. Actualiser le catalogue PostgREST selon la procédure existante si nécessaire, puis contrôler la disponibilité du RPC sur un identifiant fictif inexistant ou par un test de contrat, sans supprimer une animation réelle.

Les fichiers 01 et 02 remplacent uniquement les enveloppes transactionnelles des migrations officielles. Aucun index n’utilise `CONCURRENTLY`. Les verrous DDL, notamment sur `leads`, `campaign_events` et les points de contact, restent détenus jusqu’au commit de chaque lot. Poser les deux lots séparément lors d’une période de faible activité. Le délai de verrou de trois secondes et le délai d’instruction de quatre minutes font échouer la transaction plutôt que de laisser attendre indéfiniment. Un échec dans 02 ne revient pas sur 01. Après toute erreur, ne pas rejouer le lot à l’aveugle. Relancer l’audit de catalogue en lecture seule, identifier l’opération qui a échoué et arrêter si un état partiel, une permission inattendue ou une définition divergente apparaît.

Si le premier script 02 a échoué avec `42501` sur `okado.contacts_recovery_1098`, garder 01 en place. Le script 02 corrigé vérifie en tête que B1/B2 est inactif et que C est absent après l’annulation de la transaction. Le RPC pilote isole désormais ses réglages de session dans le corps de la fonction et restaure le contexte de l’appelant. Le rôle d’administration habituel suffit pour cette installation, sans privilège supplémentaire.

### Migrations officielles dans l’ordre

Les lignes 1 à 13 appartiennent à 01. Les lignes 14 et 15 appartiennent à 02. Les lignes 1 à 14 pointent vers le commit initial. La ligne 15 désigne la migration corrigée dans cette révision du dossier.

1. [20261229190000](https://github.com/Znybnl/growth/blob/d73296db8944870b60d7b05bee5bcaab31b5f247/supabase/migrations/20261229190000_contacts_history_read_1091.sql)
2. [20261229210000](https://github.com/Znybnl/growth/blob/d73296db8944870b60d7b05bee5bcaab31b5f247/supabase/migrations/20261229210000_contacts_projection_queue_1091.sql)
3. [20261229220000](https://github.com/Znybnl/growth/blob/d73296db8944870b60d7b05bee5bcaab31b5f247/supabase/migrations/20261229220000_contacts_projection_storage_1091.sql)
4. [20261229230000](https://github.com/Znybnl/growth/blob/d73296db8944870b60d7b05bee5bcaab31b5f247/supabase/migrations/20261229230000_contacts_projection_lead_ingest_1091.sql)
5. [20261229240000](https://github.com/Znybnl/growth/blob/d73296db8944870b60d7b05bee5bcaab31b5f247/supabase/migrations/20261229240000_contacts_projection_reader_1091.sql)
6. [20261229250000](https://github.com/Znybnl/growth/blob/d73296db8944870b60d7b05bee5bcaab31b5f247/supabase/migrations/20261229250000_contacts_loyalty_summary_1091.sql)
7. [20261229260000](https://github.com/Znybnl/growth/blob/d73296db8944870b60d7b05bee5bcaab31b5f247/supabase/migrations/20261229260000_contacts_projection_wake_1091.sql)
8. [20261229270000](https://github.com/Znybnl/growth/blob/d73296db8944870b60d7b05bee5bcaab31b5f247/supabase/migrations/20261229270000_contacts_projection_event_capture_1091.sql)
9. [20261229280000](https://github.com/Znybnl/growth/blob/d73296db8944870b60d7b05bee5bcaab31b5f247/supabase/migrations/20261229280000_contacts_projection_reconcile_1091.sql)
10. [20261229290000](https://github.com/Znybnl/growth/blob/d73296db8944870b60d7b05bee5bcaab31b5f247/supabase/migrations/20261229290000_contacts_projection_crm_queue_1091.sql)
11. [20261230010000](https://github.com/Znybnl/growth/blob/d73296db8944870b60d7b05bee5bcaab31b5f247/supabase/migrations/20261230010000_contacts_projection_b1_list_1091.sql)
12. [20261230110000](https://github.com/Znybnl/growth/blob/d73296db8944870b60d7b05bee5bcaab31b5f247/supabase/migrations/20261230110000_contacts_manual_editor_b2.sql)
13. [20261230111000](https://github.com/Znybnl/growth/blob/d73296db8944870b60d7b05bee5bcaab31b5f247/supabase/migrations/20261230111000_contacts_loyalty_reader_b2.sql)
14. [20261231120000](https://github.com/Znybnl/growth/blob/d73296db8944870b60d7b05bee5bcaab31b5f247/supabase/migrations/20261231120000_crm_source_recovery_1098.sql)
15. [20261231121000](../../supabase/migrations/20261231121000_contacts_source_recovery_1098.sql)

## Retour arrière protégé

Pour une installation commise et encore vierge, garder Contacts fermé et coordonner le retour applicatif si le code utilise le RPC C. Exécuter d’abord [04 — retour chantier C](../../supabase/install/contacts-1098-1100/04-retour-chantier-c.sql), puis [05 — retour Contacts B1 et B2](../../supabase/install/contacts-1098-1100/05-retour-contacts-b1-b2.sql) si le lot B doit aussi être retiré. Si seul 01 a réussi et que C est absent, commencer par 05. Chaque retour exécute les rollbacks officiels dans l’ordre inverse, en une transaction.

Le retour SQL est refusé si des preuves, une couverture, une opération d’effacement, une projection ou des écritures de l’éditeur existent. Dans ce cas, suspendre l’exposition et conserver les preuves et les données plutôt que de supprimer les objets. Relire l’[audit de catalogue initial](../../scripts/audit-contacts-recovery-1098-1100.sql) après tout retour. Les marqueurs des versions retirées doivent redevenir négatifs et les prérequis, dont le lot A, rester présents.

## Recette ciblée après autorisation

Après installation, contrôle de catalogue et déploiement inactif, demander l’ouverture ciblée au propriétaire. Lorsque cette ouverture est autorisée, utiliser `OKADO_CRM_UI_ENABLED=pilot`, `OKADO_CONTACTS_PILOT_LOCATION_ID=merchant-f0059390` et `OKADO_CONTACTS_PROJECTED_READ_ENABLED=true`. Pour la lecture Fidélité, le programme et l’habilitation existants doivent rester actifs. Utiliser `OKADO_CONTACTS_LOYALTY_SUMMARY_ENABLED=true` avec le réglage Fidélité existant. Laisser le lecteur témoin et le réveil de projection inactifs. La capture SQL reste désactivée.

| Vérification | Résultat attendu |
| --- | --- |
| Propriétaire ou administrateur explicitement relié au compte Auth, habilité sur Boutique Démo | Ajouter un contact de recette autorisé, modifier son nom, retrouver la nouvelle valeur et vérifier l’absence de l’ancienne. La création ne donne aucun consentement marketing. |
| Manager, puis caissier ou analyste sur ce périmètre | Le manager peut lire, rechercher et filtrer. Le manager ne peut créer ni modifier. Le caissier et l’analyste ne reçoivent aucun accès Contacts. |
| Recherche, sources et préférence e-mail | Les totaux et la pagination portent sur les contacts accessibles. La vue indique que ses résultats sont partiels. Une participation historique suggérée par une adresse ou un ancien lien reste fermée. |
| Carte liée explicitement au périmètre | Voir la progression du cycle, un tampon, une récompense et son éventuelle utilisation déjà enregistrés. La lecture ne crée aucune opération Fidélité. |
| Export et Résultats | Les deux exports Contacts restent fermés pendant la recette. Résultats et son export restent disponibles selon les droits habituels. |
| Compte d’un autre commerce, avec son propre périmètre valide | Aucun accès au menu Contacts, à une fiche copiée, aux filtres, au formulaire ou aux deux URL d’export. |
| Arrêt de recette | Désactiver le mode Contacts selon le circuit d’autorisation. Suspendre la recette avant toute restauration qui touche les données CRM ou Fidélité. Les participants historiques attendent la qualification du témoin indépendant. |
